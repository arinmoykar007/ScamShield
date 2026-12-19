import { z } from 'zod';
import type { RequestHandler } from 'express';
import mongoose from 'mongoose';
import { AdminBootstrap, Audit, User, grants, type Account } from '../database';
import {
  loginEligible,
  limit,
  objectId,
  paging,
  parseInput,
  requireThat,
  state,
  type Routes,
} from '../core';
import { factor, password, verify } from './security';
import { invalidate, invalidateInSession } from './accounts';
const decision = z.strictObject({
  action: z.enum(['suspend', 'restore']),
  reason: z.enum(['abuse', 'security', 'review']),
  password,
  code: z.string().regex(/^\d{6}$/),
});
export function permit(permission: (typeof grants.admin)[number]): RequestHandler {
  return (req, _res, next) => {
    const { user } = state(req);
    requireThat(
      user.role === 'admin' && loginEligible(user) && grants.admin.includes(permission),
      403,
      'forbidden',
    );
    next();
  };
}
export async function provision(id: string) {
  const user = await User.findOne({
    _id: parseInput(objectId, id),
    role: 'user',
    suspended: false,
    verified: true,
  });
  requireThat(user?.totp, 403, 'ineligible');
  await mongoose.connection.transaction((session) => grantAdministrator(session, user));
}
export async function grantAdministrator(session: mongoose.ClientSession, user: Account) {
  requireThat(user.role === 'user' && !user.suspended && user.totp, 403, 'ineligible');
  const guard = { _id: 'first-admin' };
  if (user.operatorEstablished === true) {
    requireThat(
      !user.verified && !(await User.exists({ role: 'admin' }).session(session)),
      409,
      'already_initialized',
    );
    // Concurrent bootstraps and regular promotions contend on the same unique _id.
    await new AdminBootstrap({ ...guard, owner: user._id }).save({ session });
  } else {
    requireThat(user.verified, 403, 'ineligible');
    await AdminBootstrap.updateOne(
      guard,
      { $setOnInsert: { owner: user._id } },
      { upsert: true, session },
    );
  }
  await invalidateInSession(
    session,
    user,
    { role: 'admin' },
    user.operatorEstablished ? 'admin.bootstrap.cli' : 'admin.provisioned.cli',
  );
}
export function adminRoutes({ add, c }: Routes) {
  add(
    'post',
    '/admin/users/:id/status',
    'Suspend or restore a member with fresh MFA',
    decision,
    permit('users.status'),
    limit(6, 300000),
    async (req, res) => {
      const { user } = state(req);
      const input = parseInput(decision, req.body);
      const id = parseInput(objectId, req.params.id);
      requireThat(await verify(input.password, user.passwordHash), 401, 'invalid_proof');
      await factor(user, c.key, input.code);
      const member = await User.findOne({ _id: id, role: 'user' });
      requireThat(member, 404, 'not_found');
      await invalidate(
        member,
        { suspended: input.action === 'suspend' },
        'user.' + input.action + '.' + input.reason,
        user._id,
      );
      res.sendStatus(204);
    },
  );
  add(
    'get',
    '/admin/audit',
    'Security events by page',
    undefined,
    permit('audit.read'),
    async (req, res) => {
      const { page, pageSize } = parseInput(paging, req.query);
      const rows = await Audit.find()
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize);
      const total = await Audit.countDocuments();
      await Audit.create({ actor: state(req).user._id, action: 'audit.read' });
      res.json({
        items: rows.map((row) => ({
          id: row.id,
          actor: row.actor,
          target: row.target,
          action: row.action,
          date: row.createdAt.getTime(),
        })),
        page,
        pageSize,
        total,
      });
    },
  );
}

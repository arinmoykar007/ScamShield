import mongoose, { type ClientSession, type Types } from 'mongoose';
import { z } from 'zod';
import type { RequestHandler } from 'express';
import { permit } from '../auth/admin';
import { factor, password, verify } from '../auth/security';
import { Audit, type Account } from '../database';
import { objectId, limit, parseInput, requireThat, state, type Routes } from '../core';
type Permission = Parameters<typeof permit>[0];
type Context<T> = { change: T; actor: Account; id?: string; session: ClientSession };
type Outcome = { target?: Types.ObjectId; value?: object; after?: () => Promise<void> };
const throttle = limit(12, 300000, (req) => state(req).user.id);
export function action<T>(
  api: Routes,
  path: string,
  permission: Permission,
  event: string,
  schema: z.ZodType<T>,
  apply: (context: Context<T>) => Promise<Outcome>,
) {
  const body = z.strictObject({
    password,
    code: z.string().regex(/^\d{6}$/),
    reason: z.enum(['security', 'review', 'policy', 'requested', 'abuse']),
    change: schema,
  });
  api.add('post', '/admin/' + path, event, body, permit(permission), throttle, async (req, res) => {
    const actor = state(req).user;
    const id = req.params.id ? parseInput(objectId, req.params.id) : undefined;
    const input = parseInput(body, req.body);
    requireThat(await verify(input.password, actor.passwordHash), 401, 'invalid_proof');
    await factor(actor, api.c.key, input.code);
    const outcome = await mongoose.connection.transaction(async (session) => {
      const result = await apply({ change: input.change, actor, id, session });
      await new Audit({
        actor: actor._id,
        target: result.target,
        action: [
          event,
          typeof input.change === 'object' && input.change && 'action' in input.change
            ? String(input.change.action)
            : '',
          input.reason,
        ]
          .filter(Boolean)
          .join('.'),
      }).save({ session });
      return result;
    });
    await outcome.after?.();
    if (outcome.value) res.json(outcome.value);
    else res.sendStatus(204);
  });
}
export function read(api: Routes, path: string, permission: Permission, handler: RequestHandler) {
  api.add(
    'get',
    '/admin/' + path,
    permission,
    undefined,
    permit(permission),
    async (req, res, next) => {
      const target = req.params.id ? parseInput(objectId, req.params.id) : undefined;
      await Audit.create({ actor: state(req).user._id, target, action: 'read.' + path });
      return handler(req, res, next);
    },
  );
}

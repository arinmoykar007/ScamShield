import { z } from 'zod';
import type { Request, Response } from 'express';
import type { Config } from '../config';
import { Session, Audit, User, type Account } from '../database';
import {
  cookie,
  csrf,
  digest,
  limit,
  objectId,
  parseInput,
  random,
  requireThat,
  state,
  type Routes,
  type State,
} from '../core';
import { code, email, factor, hash, verify } from './security';

export const signIn = z.strictObject({
  email,
  password: z.string().min(1).max(128),
  remember: z.boolean().default(false),
});
const second = z.strictObject({ code });
function describe(c: Config, s?: State) {
  if (!s) return { stage: 'guest' };
  const { session, user, raw } = s;
  const base = { stage: session.stage, csrfToken: csrf(raw, c.key) };
  if (session.stage === 'challenge') return base;
  return {
    ...base,
    role: user.role,
    until: session.expiresAt.getTime(),
    duration: session.duration,
    id: user.id,
    email: user.email,
    verified: user.verified,
    twoFactorEnabled: !!user.totp,
  };
}
async function rotate(
  c: Config,
  req: Request,
  res: Response,
  user: Account,
  duration: number,
  challenge = false,
) {
  const old = res.locals.state as State | undefined;
  if (old)
    requireThat(
      (await Session.deleteOne({ _id: old.session._id, owner: old.user._id })).deletedCount,
      401,
      'unauthorized',
    );
  const raw = random();
  const age = challenge ? 300000 : duration;
  const device = /mobile/i.test(req.get('user-agent') ?? '') ? 'Mobile browser' : 'Browser';
  const session = await Session.create({
    hash: digest(raw),
    stage: challenge ? 'challenge' : 'active',
    owner: user._id,
    epoch: user.epoch,
    duration,
    expiresAt: new Date(Date.now() + age),
    device,
  });
  if (!challenge) await Audit.create({ actor: user._id, action: 'login' });
  res.set('Set-Cookie', cookie(c, raw, age / 1000)).json(describe(c, { user, session, raw }));
}
export function sessionRoutes({ add, c }: Routes) {
  const dummy = hash(random());
  add('get', '/auth/current', 'Current session and CSRF token', undefined, (_req, res) => {
    res.json(describe(c, res.locals.state));
  });
  add(
    'post',
    '/auth/login',
    'Authenticate and rotate session',
    signIn,
    limit(10, 900000),
    async (req, res) => {
      const input = parseInput(signIn, req.body);
      const user = await User.findOne({ email: input.email });
      const correct = await verify(input.password, user?.passwordHash ?? (await dummy));
      requireThat(
        user && correct && !user.suspended && user.verified && (user.role !== 'admin' || user.totp),
        401,
        'invalid_credentials',
      );
      await rotate(c, req, res, user, (input.remember ? 60 : 15) * 60000, !!user.totp);
    },
  );
  add(
    'post',
    '/auth/challenge',
    'Complete pending second factor',
    second,
    limit(8, 300000),
    async (req, res) => {
      const pending = res.locals.state as State | undefined;
      requireThat(pending?.session.stage === 'challenge', 401, 'unauthorized');
      const { user, session } = pending;
      await factor(user, c.key, parseInput(second, req.body).code, true);
      await rotate(c, req, res, user, session.duration);
    },
  );
  add('post', '/auth/logout', 'Revoke current session', undefined, async (_req, res) => {
    const s = res.locals.state as State | undefined;
    if (s) await Session.deleteOne({ _id: s.session._id, owner: s.user._id });
    res.set('Set-Cookie', cookie(c, '', 0)).sendStatus(204);
  });
  add('post', '/auth/extend', 'Rotate an active session', undefined, async (req, res) => {
    const { user, session } = state(req);
    await rotate(c, req, res, user, session.duration);
  });
  add('get', '/auth/sessions', 'List active devices', undefined, async (req, res) => {
    const { user, session } = state(req);
    const rows = await Session.find({
      owner: user._id,
      epoch: user.epoch,
      stage: 'active',
      expiresAt: { $gt: new Date() },
    })
      .sort({ seen: -1 })
      .limit(100);
    res.json(
      rows.map((row) => ({
        id: row.id,
        device: row.device,
        lastActive: row.seen.getTime(),
        current: row.id === session.id,
      })),
    );
  });
  add('delete', '/auth/sessions/:id', 'Revoke own device', undefined, async (req, res) => {
    const { user, session } = state(req);
    const id = parseInput(objectId, req.params.id);
    requireThat(
      (await Session.deleteOne({ _id: id, owner: user._id })).deletedCount,
      404,
      'not_found',
    );
    if (id === session.id) res.set('Set-Cookie', cookie(c, '', 0));
    await Audit.create({ actor: user._id, action: 'session.revoked' });
    res.sendStatus(204);
  });
}

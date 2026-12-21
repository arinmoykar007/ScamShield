import { rotate } from './sessions';
import { log } from '../config';
import { notify } from '../member/inbox';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Audit, Session, User, Token, type Account } from '../database';
import {
  cookie,
  Problem,
  digest,
  limit,
  parseInput,
  requireThat,
  state,
  type Routes,
} from '../core';
import {
  authenticator,
  code,
  email,
  hash,
  issue,
  newSecret,
  recoveryCodes,
  open,
  password,
  proof,
  proofHash,
  seal,
  step,
  verify,
  type Mailer,
} from './security';

const registration = z
  .strictObject({
    name: z.string().trim().min(1).max(100),
    email,
    password,
    confirmPassword: password,
    acceptedTerms: z.literal(true),
  })
  .refine((v) => v.confirmPassword === v.password, { path: ['confirmPassword'] });
const address = z.strictObject({ email });
const token = z.string().regex(/^[a-f0-9]{64}$/);
const verifyEmail = z.strictObject({ code: token, password });
const reset = z.strictObject({ proof: token, password });
const confirm = z.strictObject({ password, code: code.optional() });
const change = z.strictObject({
  currentPassword: password,
  newPassword: password,
  code: code.optional(),
});
const enable = z.strictObject({ code: z.string().regex(/^\d{6}$/) });
type Update =
  | { groqPilotEpoch: number; lastStep: number; totp?: string; recovery?: string[] }
  | { passwordHash: string; verified?: boolean }
  | { totp: string | null; lastStep: number; recovery: string[] }
  | { role: 'admin' }
  | { suspended: boolean };
export async function invalidate(
  user: Account,
  update: Update,
  action: string,
  actor = user._id,
  tokenHash?: string,
) {
  await mongoose.connection.transaction((session) =>
    invalidateInSession(session, user, update, action, actor, tokenHash),
  );
}
export async function invalidateInSession(
  session: mongoose.ClientSession,
  user: Account,
  update: Update,
  action: string,
  actor = user._id,
  tokenHash?: string,
) {
  if (tokenHash)
    requireThat(
      (
        await Token.deleteOne(
          {
            hash: tokenHash,
            owner: user._id,
            epoch: user.epoch,
            purpose: 'account',
            expiresAt: { $gt: new Date() },
          },
          { session },
        )
      ).deletedCount,
      400,
      'invalid_token',
    );
  const result = await User.updateOne(
    {
      _id: user._id,
      epoch: user.epoch,
      verified: user.verified,
      role: user.role,
      suspended: user.suspended,
    },
    { $set: update, $inc: { epoch: 1 } },
    { session, runValidators: true },
  );
  requireThat(result.modifiedCount, 409, 'stale_account');
  await Session.deleteMany({ owner: user._id }, { session });
  await Token.deleteMany({ owner: user._id }, { session });
  await new Audit({ action, actor, target: user._id }).save({ session });
  if ('verified' in update && update.verified && !user.verified)
    await new Audit({ actor, action: 'email.verified' }).save({ session });
}
export function accountRoutes({ add, c }: Routes, delivery?: Mailer) {
  add('get', '/auth/delivery', 'Email availability', undefined, (_req, res) => {
    res.json({ mode: delivery && c.resend ? 'configured' : 'unavailable' });
  });
  const throttle = limit(12, 900000);
  add(
    'post',
    '/auth/register',
    'Create a member and start a session',
    registration,
    throttle,
    async (req, res) => {
      const input = parseInput(registration, req.body);
      const passwordHash = await hash(input.password);
      const user = await User.create({ name: input.name, email: input.email, passwordHash }).catch(
        (e: unknown) => {
          if (e instanceof mongoose.mongo.MongoServerError && e.code === 11000)
            throw new Problem(409, 'registration_failed');
          throw e;
        },
      );
      await rotate(c, req, res, user, 15 * 60000);
    },
  );
  for (const purpose of ['verify', 'reset'] as const) {
    add(
      'post',
      purpose === 'verify' ? '/auth/resend' : '/auth/recover',
      'Request ' + purpose + ' email',
      address,
      throttle,
      async (req, res) => {
        requireThat(delivery && c.resend, 503, 'mail_unconfigured');
        const input = parseInput(address, req.body);
        // Finish the same response before account lookup or provider latency can reveal eligibility.
        res.status(202).json({ accepted: true });
        try {
          const user = await User.findOne({
            email: input.email,
            suspended: false,
            operatorEstablished: { $ne: true },
            ...(purpose === 'verify' ? { verified: false } : {}),
          });
          if (user) await issue(c, user, purpose, delivery);
        } catch {
          log.warn({ purpose }, 'Account email request failed');
        }
      },
    );
  }
  add(
    'post',
    '/auth/verify',
    'Confirm email and registration password',
    verifyEmail,
    throttle,
    async (req, res) => {
      requireThat(c.resend && delivery, 503, 'mail_unconfigured');
      const input = parseInput(verifyEmail, req.body);
      const record = await Token.findOne({
        hash: proofHash(c, 'verify', input.code),
        purpose: 'account',
        expiresAt: { $gt: new Date() },
      });
      const user =
        record &&
        (await User.findOne({
          _id: record.owner,
          epoch: record.epoch,
          suspended: false,
          verified: false,
        }));
      requireThat(user && (await verify(input.password, user.passwordHash)), 400, 'invalid_token');
      await mongoose.connection.transaction(async (session) => {
        requireThat(
          (
            await Token.deleteOne(
              { _id: record._id, hash: record.hash, expiresAt: { $gt: new Date() } },
              { session },
            )
          ).deletedCount,
          400,
          'invalid_token',
        );
        requireThat(
          (
            await User.updateOne(
              { _id: user._id, epoch: user.epoch, verified: false },
              { $set: { verified: true } },
              { session },
            )
          ).modifiedCount,
          400,
          'invalid_token',
        );
        await new Audit({ actor: user._id, action: 'email.verified' }).save({ session });
      });
      res.sendStatus(204);
    },
  );
  add('post', '/auth/reset', 'Consume password reset proof', reset, throttle, async (req, res) => {
    requireThat(c.resend && delivery, 503, 'mail_unconfigured');
    const input = parseInput(reset, req.body);
    const record = await Token.findOne({
      hash: proofHash(c, 'reset', input.proof),
      purpose: 'account',
      expiresAt: { $gt: new Date() },
    });
    const user =
      record &&
      (await User.findOne({
        _id: record.owner,
        epoch: record.epoch,
        suspended: false,
      }));
    requireThat(user && (user.verified || user.role === 'user'), 400, 'invalid_token');
    await invalidate(
      user,
      { passwordHash: await hash(input.password), verified: true },
      'password.reset',
      user._id,
      record.hash,
    );
    await notify(user, 'security', delivery);
    res.sendStatus(204);
  });
  add(
    'post',
    '/auth/password',
    'Change password and revoke all sessions',
    change,
    throttle,
    async (req, res) => {
      const { user } = state(req);
      const input = parseInput(change, req.body);
      await proof(user, c.key, input.currentPassword, input.code);
      await invalidate(user, { passwordHash: await hash(input.newPassword) }, 'password.changed');
      await notify(user, 'security', delivery);
      res.set('Set-Cookie', cookie(c, '', 0)).sendStatus(204);
    },
  );
  add(
    'post',
    '/auth/totp/setup',
    'Start authenticator enrollment',
    confirm,
    throttle,
    async (req, res) => {
      const { user, session } = state(req);
      requireThat(user.verified, 403, 'forbidden');
      requireThat(!user.totp, 409, 'already_enabled');
      await proof(user, c.key, parseInput(confirm, req.body).password);
      const secret = newSecret();
      session.pending = seal(secret, c.key, user.id);
      session.pendingUntil = new Date(Date.now() + 300000);
      await session.save();
      res.json({ uri: authenticator(secret, user.email).toString() });
    },
  );
  add(
    'post',
    '/auth/totp/enable',
    'Verify enrollment and display recovery codes once',
    enable,
    throttle,
    async (req, res) => {
      const { user, session } = state(req);
      requireThat(
        !user.totp && session.pending && session.pendingUntil && session.pendingUntil > new Date(),
        409,
        'setup_required',
      );
      const lastStep = step(
        user,
        open(session.pending, c.key, user.id),
        parseInput(enable, req.body).code,
      );
      const codes = recoveryCodes();
      await invalidate(
        user,
        { totp: session.pending, lastStep, recovery: codes.map(digest) },
        'totp.enabled',
      );
      await notify(user, 'security', delivery);
      res.set('Set-Cookie', cookie(c, '', 0)).json({ recoveryCodes: codes });
    },
  );
  add(
    'post',
    '/auth/totp/disable',
    'Remove second factor after reauthentication',
    confirm,
    throttle,
    async (req, res) => {
      const { user } = state(req);
      requireThat(user.role === 'user' && user.totp, 403, 'forbidden');
      const input = parseInput(confirm, req.body);
      await proof(user, c.key, input.password, input.code);
      await invalidate(user, { totp: null, lastStep: -1, recovery: [] }, 'totp.disabled');
      await notify(user, 'security', delivery);
      res.set('Set-Cookie', cookie(c, '', 0)).sendStatus(204);
    },
  );
}

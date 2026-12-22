import mongoose from 'mongoose';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';
import { Audit, Session, User } from '../database';
import {
  authenticated,
  digest,
  limit,
  parseInput,
  Problem,
  random,
  requireThat,
  state,
  type Routes,
} from '../core';
import { password, proof } from './security';

const confirm = z.strictObject({
  password,
  code: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
});
const finish = z.strictObject({ credential: z.string().min(1).max(8192) });
const claims = z.object({
  sub: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[\x21-\x7e]+$/),
  nonce: z.string().regex(/^[a-f0-9]{64}$/),
  azp: z.string().optional(),
  aud: z.string(),
});
export function googleRoutes({ add, c }: Routes) {
  const audience = c.googleClientId;
  const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'), {
    timeoutDuration: 4000,
  });
  const throttle = limit(12, 900000, (req) => state(req).user.id);
  add('get', '/auth/google', 'Google association status', undefined, authenticated, (req, res) => {
    res.json({ linked: !!state(req).user.googleSubject, enabled: !!audience });
  });
  add(
    'post',
    '/auth/google/start',
    'Confirm ownership before linking Google',
    confirm,
    authenticated,
    throttle,
    async (req, res) => {
      const { user, session } = state(req);
      requireThat(audience && !user.googleSubject, 409, 'unavailable');
      const data = parseInput(confirm, req.body);
      await proof(user, c.key, data.password, data.code);
      const nonce = random();
      const result = await Session.updateOne(
        { _id: session._id, hash: session.hash, epoch: user.epoch, stage: 'active' },
        { $set: { googleChallenge: digest(nonce), googleUntil: new Date(Date.now() + 300000) } },
      );
      requireThat(result.modifiedCount, 401, 'invalid_proof');
      res.json({ nonce, audience });
    },
  );
  add(
    'post',
    '/auth/google/link',
    'Bind verified Google identity',
    finish,
    authenticated,
    limit(15, 900000, (req) => state(req).user.id),
    async (req, res) => {
      const { user, session } = state(req);
      const { credential } = parseInput(finish, req.body);
      requireThat(
        audience &&
          !user.googleSubject &&
          session.googleChallenge &&
          session.googleUntil &&
          session.googleUntil.getTime() > Date.now(),
        403,
        'invalid_proof',
      );
      let subject: string;
      try {
        const { payload } = await jwtVerify(credential, keys, {
          algorithms: ['RS256'],
          issuer: ['accounts.google.com', 'https://accounts.google.com'],
          audience,
          requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
          maxTokenAge: 300,
        });
        const value = claims.parse(payload);
        if (
          (value.azp !== undefined && value.azp !== audience) ||
          digest(value.nonce) !== session.googleChallenge
        )
          throw Error();
        subject = digest('https://accounts.google.com/' + value.sub);
      } catch {
        throw new Problem(403, 'invalid_proof');
      }
      try {
        await mongoose.connection.transaction(async (tx) => {
          const now = new Date();
          const consumed = await Session.updateOne(
            {
              _id: session._id,
              hash: session.hash,
              owner: user._id,
              stage: 'active',
              epoch: user.epoch,
              expiresAt: { $gt: now },
              googleChallenge: session.googleChallenge,
              googleUntil: { $gt: now },
            },
            { $unset: { googleChallenge: 1, googleUntil: 1 } },
            { session: tx },
          );
          requireThat(consumed.modifiedCount, 403, 'invalid_proof');
          const linked = await User.updateOne(
            {
              _id: user._id,
              epoch: user.epoch,
              suspended: false,
              googleSubject: { $exists: false },
            },
            { $set: { googleSubject: subject }, $unset: { groqGrant: 1 } },
            { session: tx },
          );
          requireThat(linked.modifiedCount, 409, 'conflict');
          await Session.updateMany(
            { owner: user._id, googleChallenge: { $exists: true } },
            { $unset: { googleChallenge: 1, googleUntil: 1 } },
            { session: tx },
          );
          await new Audit({ actor: user._id, action: 'google.link' }).save({ session: tx });
        });
      } catch (e) {
        if (e instanceof mongoose.mongo.MongoServerError && e.code === 11000)
          throw new Problem(409, 'conflict');
        throw e;
      }
      res.sendStatus(204);
    },
  );
  // Unlink remains available after the OAuth client is disabled.
  add(
    'post',
    '/auth/google/unlink',
    'Remove Google association and dependent access',
    confirm,
    authenticated,
    throttle,
    async (req, res) => {
      const { user } = state(req);
      requireThat(user.googleSubject, 409, 'conflict');
      const data = parseInput(confirm, req.body);
      await proof(user, c.key, data.password, data.code);
      await mongoose.connection.transaction(async (tx) => {
        const removed = await User.updateOne(
          { _id: user._id, epoch: user.epoch, suspended: false, googleSubject: user.googleSubject },
          { $unset: { googleSubject: 1, groqGrant: 1 } },
          { session: tx },
        );
        requireThat(removed.modifiedCount, 409, 'conflict');
        await Session.updateMany(
          { owner: user._id },
          { $unset: { googleChallenge: 1, googleUntil: 1 } },
          { session: tx },
        );
        await new Audit({ actor: user._id, action: 'google.unlink' }).save({ session: tx });
      });
      res.sendStatus(204);
    },
  );
}

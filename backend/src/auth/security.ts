import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { TOTP, Secret } from 'otpauth';
import { z } from 'zod';
import type { Config } from '../config';
import { User, Token, type Account } from '../database';
import { digest, random, requireThat } from '../core';

export const password = z.string().min(15).max(128);
export const email = z.string().trim().max(254).toLowerCase().pipe(z.email());
export const code = z.string().regex(/^(?:\d{6}|[a-f0-9]{32})$/);
export const hash = (value: string) =>
  argon2.hash(value, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
export const verify = (value: string, encoded: string) => argon2.verify(encoded, value);
export const authenticator = (secret: string, email: string) =>
  new TOTP({
    issuer: 'ScamShield',
    label: email,
    secret,
    digits: 6,
    period: 30,
    algorithm: 'SHA1',
  });
export const recoveryCodes = () => Array.from({ length: 8 }, () => random().slice(0, 32));
export const newSecret = () => new Secret({ size: 20 }).base32;
export function seal(value: string, key: string, id: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv);
  cipher.setAAD(Buffer.from(id));
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
}
export function open(value: string, key: string, id: string) {
  const data = Buffer.from(value, 'base64');
  const cipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), data.subarray(0, 12));
  cipher.setAAD(Buffer.from(id));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString('utf8');
}
export function step(user: Account, secret: string, value: string) {
  const timestamp = Date.now();
  const delta = authenticator(secret, user.email).validate({ token: value, window: 1, timestamp });
  requireThat(delta !== null, 401, 'invalid_proof');
  return Math.floor(timestamp / 30000) + delta;
}
export async function factor(user: Account, key: string, value?: string, allowRecovery = false) {
  requireThat(user.totp && value, 401, 'invalid_proof');
  const filter = { _id: user._id, epoch: user.epoch, suspended: false };
  if (allowRecovery && value.length === 32) {
    const recovery = digest(value);
    requireThat(
      (await User.updateOne({ ...filter, recovery }, { $pull: { recovery } })).modifiedCount,
      401,
      'invalid_proof',
    );
  } else {
    const current = step(user, open(user.totp, key, user.id), value);
    requireThat(
      (
        await User.updateOne(
          { ...filter, lastStep: { $lt: current } },
          { $set: { lastStep: current } },
        )
      ).modifiedCount,
      401,
      'invalid_proof',
    );
  }
}
export async function proof(user: Account, key: string, pass: string, value?: string) {
  requireThat(await verify(pass, user.passwordHash), 401, 'invalid_proof');
  if (user.totp) await factor(user, key, value, true);
}

type Letter = { to: string; purpose: 'verify' | 'reset'; token: string; expiresAt: Date };
export type UpdateMail = { to: string; kind: 'support' | 'security' };
export interface Mailer {
  update?(message: UpdateMail): Promise<void>;
  send(letter: Letter): Promise<void>;
}
export function mailer(_production: boolean, resend?: Config['resend']): Mailer | undefined {
  if (resend) {
    const send = async (to: string, subject: string, text: string) => {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(6000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + resend.apiKey },
        body: JSON.stringify({ from: resend.from, to: [to], subject, text }),
      });
      await r.body?.cancel();
      if (!r.ok) throw Error('delivery_failed');
    };
    return {
      send: (letter) =>
        send(
          letter.to,
          letter.purpose === 'verify'
            ? 'Verify your ScamShield email'
            : 'ScamShield password recovery',
          'Your single-use code is ' +
            letter.token +
            ' . Expires ' +
            letter.expiresAt.toISOString() +
            '. Ignore if not requested.',
        ),
      update: (m) =>
        send(
          m.to,
          'ScamShield account update',
          m.kind === 'security'
            ? 'Your account security settings changed. Review your account if unexpected.'
            : 'There is an update to your support ticket. Sign in to review it.',
        ),
    };
  }
  return undefined;
}
// One indexed slot per account. Bind each fresh proof to its purpose and delivery environment.
// Pre-migration bare token digests cannot authorize either operation.
export function proofHash(c: Config, purpose: Letter['purpose'], token: string) {
  return digest(
    [
      'account-v3',
      c.production ? 'production' : 'development',
      c.resend ? 'email' : 'outbox',
      purpose,
      token,
    ].join(':'),
  );
}
export async function issue(
  c: Config,
  user: Account,
  purpose: Letter['purpose'],
  delivery: Mailer,
) {
  const token = random();
  const expiresAt = new Date(Date.now() + (purpose === 'verify' ? 86400000 : 900000));
  await Token.findOneAndUpdate(
    { owner: user._id, purpose: 'account' },
    { $set: { hash: proofHash(c, purpose, token), expiresAt, epoch: user.epoch } },
    { upsert: true, runValidators: true },
  );
  await delivery.send({ to: user.email, purpose, token, expiresAt });
}

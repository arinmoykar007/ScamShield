import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import argon2 from 'argon2';
import { TOTP, Secret } from 'otpauth';
import { z } from 'zod';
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
export interface Mailer {
  send(letter: Letter): Promise<void>;
}
export function mailer(production: boolean): Mailer | undefined {
  if (production) return undefined;
  return {
    async send(letter) {
      await mkdir('secrets/outbox', { recursive: true, mode: 0o700 });
      await writeFile('secrets/outbox/' + random() + '.json', JSON.stringify(letter), {
        flag: 'wx',
        mode: 0o600,
      });
    },
  };
}
export async function issue(user: Account, purpose: Letter['purpose'], delivery: Mailer) {
  const token = random();
  const expiresAt = new Date(Date.now() + (purpose === 'verify' ? 86400000 : 900000));
  await Token.findOneAndUpdate(
    { owner: user._id, purpose },
    { $set: { hash: digest(token), expiresAt, epoch: user.epoch } },
    { upsert: true, runValidators: true },
  );
  await delivery.send({ to: user.email, purpose, token, expiresAt });
}

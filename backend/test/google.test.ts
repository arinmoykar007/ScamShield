import { afterEach, expect, it, vi } from 'vitest';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import request from 'supertest';
import { createApp } from '../src/app';
import { groqAuthorization } from '../src/auth/eligibility';
import { authenticator, newSecret, seal } from '../src/auth/security';
import { Audit, User, Session } from '../src/database';
import { random } from '../src/core';
import { client, password } from './client';
import { config, isolated, origin } from './setup';
isolated();
const audience = '12345-test.apps.googleusercontent.com';
const base = '/api/v1/auth/google';
afterEach(() => vi.unstubAllGlobals());
async function fixture() {
  const keys = await generateKeyPair('RS256');
  const jwk = await exportJWK(keys.publicKey);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ keys: [{ ...jwk, kid: 'test', alg: 'RS256', use: 'sig' }] })),
  );
  const allowed: string[] = [];
  const app = createApp({
    ...config,
    googleClientId: audience,
    groq: {
      apiKey: random(),
      scoringUsers: allowed,
      daily: 5,
      rpm: 2,
      tpm: 8000,
      tpd: 200000,
    },
  });
  async function join() {
    const c = client();
    return c.session(
      await request(app)
        .post('/api/v1/auth/register')
        .set('Origin', origin)
        .send(c.signup)
        .expect(200),
    );
  }
  const a = await join();
  allowed.push(a.id);
  function post(s: typeof a, path: string, body: object = {}) {
    return request(app)
      .post(base + '/' + path)
      .set('Origin', origin)
      .set('Cookie', s.cookie)
      .set('X-CSRF-Token', s.csrf)
      .send(body);
  }
  const start = async (s: typeof a) =>
    (await post(s, 'start', { password }).expect(200)).body.nonce as string;
  const sub = random();
  const sign = (nonce: string, extra: Record<string, unknown> = {}, key = keys.privateKey) =>
    new SignJWT({
      nonce,
      sub,
      iss: 'accounts.google.com',
      aud: audience,
      exp: Math.floor(Date.now() / 1000) + 300,
      ...extra,
    })
      .setIssuedAt()
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .sign(key);
  return { app, a, post, start, sign, join };
}
it('requires a live session, CSRF, password and a fresh session-bound Google proof', async () => {
  const { app, a, post, start, sign } = await fixture();
  await request(app)
    .post(base + '/start')
    .set('Origin', origin)
    .send({ password })
    .expect(401);
  await request(app)
    .post(base + '/start')
    .set('Origin', origin)
    .set('Cookie', a.cookie)
    .send({ password })
    .expect(403);
  await post(a, 'start', { password: random() }).expect(401);
  const old = await start(a);
  const nonce = await start(a);
  for (const extra of [
    { exp: 1 },
    { aud: 'other' },
    { iss: 'wrong' },
    { azp: 'other' },
    { nonce: old },
    { sub: '' },
  ]) {
    await post(a, 'link', { credential: await sign(nonce, extra) }).expect(403);
  }
  await post(a, 'link', {
    credential: await sign(nonce, {}, (await generateKeyPair('RS256')).privateKey),
  }).expect(403);
  await Session.updateMany({ owner: a.id }, { $set: { googleUntil: new Date(0) } });
  await post(a, 'link', { credential: await sign(nonce) }).expect(403);
  expect((await User.findById(a.id))?.googleSubject).toBeUndefined();
});
it('serializes linking, rejects duplicate subjects, preserves roles and revokes dependent eligibility', async () => {
  const { app, a, post, start, sign, join } = await fixture();
  const b = await join();
  const credential = await sign(await start(a));
  const pair = await Promise.all([
    post(a, 'link', { credential }),
    post(a, 'link', { credential }),
  ]);
  expect(pair.map((r) => r.status).sort()).toEqual([204, 403]);
  await post(b, 'link', {
    credential: await sign(await start(b), { iss: 'https://accounts.google.com' }),
  }).expect(409);
  await request(app).get(base).set('Cookie', a.cookie).expect(200, { enabled: true, linked: true });
  const member = await User.findById(a.id).orFail();
  expect(member).toMatchObject({ role: 'user', verified: false });
  expect(groqAuthorization(member)).toBe(false);
  await request(app)
    .get('/api/v1/scans/ai-eligibility')
    .set('Cookie', a.cookie)
    .expect(200, { eligible: false });
  const now = Date.now(),
    binding = member.googleSubject!;
  const validUntil = now + 31 * 86400000;
  const assurance = {
    binding,
    adultConfirmed: true,
    country: 'IN',
    policy: 'test',
    validUntil,
  } as const;
  const grant = {
    binding,
    epoch: member.epoch,
    policy: 'test',
    country: 'IN',
    issuedAt: new Date(now),
    expiresAt: new Date(now + 60000),
    proofUntil: new Date(validUntil),
  };
  await User.updateOne({ _id: a.id }, { $set: { groqGrant: grant } });
  const granted = await User.findById(a.id).orFail();
  expect(groqAuthorization(granted)).toBe(false);
  expect(groqAuthorization(granted, assurance, now)).toBe(true);
  expect(groqAuthorization(granted, assurance, now + 60000)).toBe(false);
  expect(groqAuthorization(granted, { ...assurance, validUntil: now }, now)).toBe(false);
  granted.groqGrant!.expiresAt = new Date(validUntil);
  expect(groqAuthorization(granted, assurance, now)).toBe(false);
  await post(a, 'unlink', { password: random() }).expect(401);
  await post(a, 'unlink', { password }).expect(204);
  await post(a, 'link', { credential }).expect(403);
  const revoked = await User.findById(a.id).orFail();
  expect(revoked.groqGrant).toBeUndefined();
  expect(groqAuthorization(revoked, assurance)).toBe(false);
  expect(revoked.verified).toBe(false);
  expect(
    await Audit.countDocuments({ actor: a.id, action: { $in: ['google.link', 'google.unlink'] } }),
  ).toBe(2);
});
it('requires a fresh authenticator code for each Google change on MFA accounts', async () => {
  const { a, post, sign } = await fixture();
  const secret = newSecret();
  await User.updateOne({ _id: a.id }, { $set: { totp: seal(secret, config.key, a.id) } });
  await post(a, 'start', { password }).expect(401);
  const code = authenticator(secret, 'example.invalid').generate();
  const { body } = await post(a, 'start', { password, code }).expect(200);
  await post(a, 'link', { credential: await sign(body.nonce) }).expect(204);
  await post(a, 'unlink', { password, code }).expect(401);
  expect((await User.findById(a.id))?.googleSubject).toBeTruthy();
});

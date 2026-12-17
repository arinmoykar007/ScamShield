import { it, expect } from 'vitest';
import request from 'supertest';
import { TOTP } from 'otpauth';
import { config, isolated, origin } from './setup';
import { client, password } from './client';
import { createApp } from '../src/app';
import { Session, Token, User, Audit } from '../src/database';
import { provision } from '../src/auth/admin';
import { digest } from '../src/core';
isolated();
it('rejects mass assignment, weak input and unverified login', async () => {
  const c = client();
  await c.post('auth/register', { ...c.signup, role: 'admin' }).expect(422);
  await c.post('auth/register', { ...c.signup, password: 'short' }).expect(422);
  await c.post('auth/register', c.signup).expect(202);
  const first = await c.post('auth/login', { email: c.email, password }).expect(401);
  const second = await c
    .post('auth/login', { email: 'unknown@example.invalid', password })
    .expect(401);
  expect(first.body.code).toBe(second.body.code);
  expect(first.text).not.toContain(password);
  await c.post('auth/register', c.signup).expect(202);
  expect(c.letters).toHaveLength(1);
  const stored = await User.findOne({ email: c.email });
  expect(stored?.passwordHash).toMatch(/^\$argon2id/);
  expect((await Token.findOne({ owner: stored?._id }))?.hash).toBe(digest(c.letters[0]));
});
it('consumes verification proofs once and rejects expiry before TTL cleanup', async () => {
  const c = client();
  await c.register();
  await c.post('auth/verify', { code: c.letters[0], password }).expect(400);
  await c.post('auth/recover', { email: c.email }).expect(202);
  await Token.updateOne({ hash: digest(c.letters[1]) }, { expiresAt: new Date(0) });
  await c.post('auth/reset', { proof: c.letters[1], password }).expect(400);
});
it('rotates hashed session identifiers, requires origin and CSRF and logs out', async () => {
  const c = client();
  await c.register();
  const a = await c.login();
  const raw = a.cookie.split('=')[1];
  expect((await Session.findOne({ owner: a.id }))?.hash).toBe(digest(raw));
  expect((await a.get('auth/current')).text).not.toContain(raw);
  await c.post('auth/logout', {}, a.cookie).expect(403);
  await request(c.app)
    .post('/api/v1/auth/logout')
    .set('Cookie', a.cookie)
    .set('X-CSRF-Token', a.csrf)
    .expect(403);
  const b = c.session(await a.post('auth/extend').expect(200));
  expect(b.cookie).not.toBe(a.cookie);
  await a.get('auth/sessions').expect(401);
  await b.post('auth/logout').expect(204);
  await b.get('auth/sessions').expect(401);
});
it('invalidates a prior cookie on login and rejects stale CSRF tokens', async () => {
  const c = client();
  await c.register();
  const a = await c.login();
  const b = c.session(await a.post('auth/login', { email: c.email, password }).expect(200));
  await a.get('auth/sessions').expect(401);
  await c.post('auth/logout', {}, b.cookie, a.csrf).expect(403);
  await b.get('auth/sessions').expect(200);
});
it('limits session revocation to the owner and honors expiry', async () => {
  const c = client(),
    d = client();
  await c.register();
  await d.register();
  const a = await c.login(),
    b = await d.login();
  const id = (await a.get('auth/sessions')).body[0].id;
  await b.revoke(id).expect(404);
  await a.revoke(id).expect(204);
  await a.get('auth/sessions').expect(401);
  await Session.updateOne({ owner: b.id }, { expiresAt: new Date(0) });
  await b.get('auth/sessions').expect(401);
});
it('reset revokes all sessions and tokens and password changes require reauthentication', async () => {
  const c = client();
  await c.register();
  const a = await c.login(),
    b = await c.login();
  const changed = password + '2';
  await c.post('auth/recover', { email: c.email }).expect(202);
  const input = { password: changed, proof: c.letters[1] };
  await c.post('auth/reset', input).expect(204);
  await c.post('auth/reset', input).expect(400);
  await a.get('auth/sessions').expect(401);
  await b.get('auth/sessions').expect(401);
  await c.post('auth/login', { email: c.email, password }).expect(401);
  const s = await c.login(changed);
  await s.post('auth/password', { currentPassword: password, newPassword: changed }).expect(401);
  await s.post('auth/password', { currentPassword: changed, newPassword: password }).expect(204);
  await s.get('auth/sessions').expect(401);
});
async function enroll() {
  const c = client();
  await c.register();
  const a = await c.login();
  const uri = (await a.post('auth/totp/setup', { password }).expect(200)).body.uri;
  const secret = new URL(uri).searchParams.get('secret')!;
  const generator = new TOTP({ secret });
  const code = generator.generate();
  const codes = (await a.post('auth/totp/enable', { code }).expect(200)).body.recoveryCodes;
  return { c, a, secret, generator, code, codes };
}
it('encrypts TOTP, hashes one-use recovery codes and prevents factor replay', async () => {
  const { c, a, secret, code, codes } = await enroll();
  const u = await User.findById(a.id);
  expect(u?.totp).not.toContain(secret);
  expect(u?.recovery[0]).toBe(digest(codes[0]));
  await a.get('auth/sessions').expect(401);
  const p = await c.login();
  expect(p.stage).toBe('challenge');
  await p.get('auth/sessions').expect(401);
  await p.post('auth/challenge', { code }).expect(401);
  const s = c.session(await p.post('auth/challenge', { code: codes[0] }).expect(200));
  await p.post('auth/challenge', { code: codes[1] }).expect(401);
  await s.get('auth/sessions').expect(200);
  const q = await c.login();
  await q.post('auth/challenge', { code: codes[0] }).expect(401);
  await s.post('auth/totp/disable', { password, code: codes[1] }).expect(204);
});
it('requires MFA provisioning, admin permission and fresh proof, audits and revokes on suspension', async () => {
  const member = client();
  await member.register();
  const m = await member.login();
  await expect(provision(m.id)).rejects.toThrow();
  await m.get('admin/audit').expect(403);
  const { c, a, generator, codes } = await enroll();
  await provision(a.id);
  const p = await c.login();
  const admin = c.session(await p.post('auth/challenge', { code: codes[0] }).expect(200));
  const url = 'admin/users/' + m.id + '/status';
  const input = {
    action: 'suspend',
    reason: 'security',
    password,
    code: generator.generate({ timestamp: Date.now() + 30000 }),
  };
  await m.post(url, input).expect(403);
  await admin.post(url, { ...input, password: password + 'wrong' }).expect(401);
  await admin.post(url, input).expect(204);
  await m.get('auth/sessions').expect(401);
  await member.post('auth/login', { email: member.email, password }).expect(401);
  expect(
    await Audit.exists({ actor: a.id, target: m.id, action: 'user.suspend.security' }),
  ).toBeTruthy();
  await admin.get('admin/audit?pageSize=1').expect(200);
  await admin.get('admin/audit?pageSize=1000').expect(422);
  await admin.post('auth/totp/disable', { password, code: codes[1] }).expect(403);
});
it('fails closed without production delivery', async () => {
  await request(createApp({ ...config, production: true }))
    .post('/api/v1/auth/register')
    .set('Origin', origin)
    .send(client().signup)
    .expect(503);
});
it('limits login attempts', async () => {
  const c = client();
  for (let i = 0; i < 10; i++) await c.post('auth/login', {}).expect(422);
  await c.post('auth/login', {}).expect(429);
});

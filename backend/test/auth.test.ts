import { it, expect, vi } from 'vitest';
import request from 'supertest';
import { TOTP } from 'otpauth';
import { config, isolated, origin } from './setup';
import { recoverOwner } from '../owner-recovery';
import { client, password, mailConfig } from './client';
import { createApp } from '../src/app';
import { Session, Token, User, Audit } from '../src/database';
import { provision } from '../src/auth/admin';
import { proofHash } from '../src/auth/security';
import { random, digest } from '../src/core';
isolated();
it('registers and rotates a real unverified member session with no delivery', async () => {
  const c = client(),
    app = createApp(config);
  const post = (path: string, body: object) =>
    request(app)
      .post('/api/v1/auth/' + path)
      .set('Origin', origin)
      .send(body);
  for (const invalid of [
    { role: 'admin' },
    { password: 'short', confirmPassword: 'short' },
    { confirmPassword: random() },
    { acceptedTerms: false },
  ])
    await post('register', { ...c.signup, ...invalid }).expect(422);
  const first = await post('register', c.signup).expect(200);
  expect(first.body).toMatchObject({ stage: 'active', verified: false, role: 'user' });
  const s = c.session(first);
  await request(app).get('/api/v1/auth/current').set('Cookie', s.cookie).expect(200, first.body);
  await s.get('admin/overview').expect(403);
  await s.post('auth/totp/setup', { password }).expect(403);
  await expect(provision(s.id)).rejects.toThrow();
  expect(await Token.countDocuments({ owner: s.id })).toBe(0);
  const duplicate = await post('register', { ...c.signup, email: c.email.toUpperCase() }).expect(
    409,
  );
  expect(duplicate.headers['set-cookie']).toBeUndefined();
  await s.post('auth/logout').expect(204);
  const credentials = { email: c.email, password };
  const bad = await post('login', { ...credentials, password: random() }).expect(401);
  const absent = await post('login', { ...credentials, email: 'unknown@example.invalid' }).expect(
    401,
  );
  expect(bad.body.code).toBe(absent.body.code);
  const again = await post('login', credentials).expect(200);
  expect(again.body.id).toBe(s.id);
  expect(again.body.verified).toBe(false);
  await User.updateOne({ _id: s.id }, { suspended: true });
  await post('login', credentials).expect(401);
  await User.updateOne({ _id: s.id }, { suspended: false, role: 'admin', totp: random() });
  await post('login', credentials).expect(401);
  await c.session(again).get('admin/overview').expect(401);
});
it('only permits local operator recovery for an eligible matching member and revokes sessions', async () => {
  const c = client(),
    s = c.session(await c.post('auth/register', c.signup).expect(200)),
    next = random();
  try {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(recoverOwner(s.id, c.email, next)).rejects.toThrow();
    vi.stubEnv('NODE_ENV', 'development');
    await expect(recoverOwner(s.id, 'other@example.invalid', next)).rejects.toThrow();
    await expect(recoverOwner(s.id, c.email, 'short')).rejects.toThrow();
    await recoverOwner(s.id, c.email, next);
    await s.get('auth/sessions').expect(401);
    await c.post('auth/login', { email: c.email, password }).expect(401);
    expect((await c.login(next)).id).toBe(s.id);
    expect((await User.findById(s.id))?.verified).toBe(false);
    await User.updateOne({ _id: s.id }, { verified: true });
    await expect(recoverOwner(s.id, c.email, next)).rejects.toThrow();
  } finally {
    vi.unstubAllEnvs();
  }
});
it('supersedes old recovery codes and requires genuine delivery for optional verification', async () => {
  const c = client();
  await c.post('auth/register', c.signup).expect(200);
  expect(c.letters).toHaveLength(0);
  await c.post('auth/recover', { email: c.email }).expect(202);
  await vi.waitFor(() => expect(c.letters).toHaveLength(1));
  await c.post('auth/resend', { email: c.email }).expect(202);
  await vi.waitFor(() => expect(c.letters).toHaveLength(2));
  await c.post('auth/reset', { proof: c.letters[0], password }).expect(400);
  await c.post('auth/verify', { code: c.letters[1], password }).expect(204);
});
it('verifies an unverified member only on single-use email recovery, even with concurrent redemption', async () => {
  const c = client(),
    letters: string[] = [],
    next = random();
  const originSecret = random();
  const app = createApp(
    {
      ...config,
      production: true,
      originSecret,
      resend: { apiKey: random(), from: 'test@example.invalid' },
    },
    {
      async send(letter) {
        letters.push(letter.token);
      },
    },
  );
  const post = (path: string, body: object) =>
    request(app)
      .post('/api/v1/auth/' + path)
      .set('x-origin-secret', originSecret)
      .set('X-Forwarded-For', '192.0.2.5')
      .set('Origin', origin)
      .send(body);
  await post('register', c.signup).expect(200);
  await post('recover', { email: c.email }).expect(202);
  await vi.waitFor(() => expect(letters).toHaveLength(1));
  await post('recover', { email: c.email }).expect(202, { accepted: true });
  await vi.waitFor(() => expect(letters).toHaveLength(2));
  await post('reset', { proof: letters[0], password: next }).expect(400);
  expect((await User.findOne({ email: c.email }))?.verified).toBe(false);
  const reset = () => post('reset', { proof: letters[1], password: next });
  const results = await Promise.all([reset(), reset()]);
  expect(results.map((r) => r.status).sort()).toEqual([204, 400]);
  const user = await User.findOne({ email: c.email });
  expect(user?.verified).toBe(true);
  expect(user?.passwordHash).toMatch(/^\$argon2id/);
  expect(await Audit.countDocuments({ actor: user?._id, action: 'email.verified' })).toBe(1);
  await post('login', { email: c.email, password }).expect(401);
  await post('login', { email: c.email, password: next }).expect(200);
});
it('consumes verification proofs once and rejects expiry before TTL cleanup', async () => {
  const c = client();
  await c.register();
  await c.post('auth/verify', { code: c.letters[0], password }).expect(400);
  await c.post('auth/recover', { email: c.email }).expect(202);
  await vi.waitFor(() => expect(c.letters).toHaveLength(2));
  await Token.updateOne(
    { hash: proofHash(mailConfig, 'reset', c.letters[1]) },
    { expiresAt: new Date(0) },
  );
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
  await vi.waitFor(() => expect(c.letters).toHaveLength(2));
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
it('keeps MFA mandatory after password recovery', async () => {
  const { c } = await enroll();
  await c.post('auth/recover', { email: c.email }).expect(202);
  await vi.waitFor(() => expect(c.letters).toHaveLength(2));
  const next = random();
  await c.post('auth/reset', { proof: c.letters[1], password: next }).expect(204);
  expect((await c.login(next)).stage).toBe('challenge');
});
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
it.each([false, true])(
  'registers without email and rejects public recovery without a sender (production %s)',
  async (production) => {
    const c = client(),
      originSecret = random(),
      headers = production
        ? { 'x-origin-secret': originSecret, 'X-Forwarded-For': '192.0.2.2' }
        : {},
      app = createApp({ ...config, production, originSecret });
    const post = (path: string, body: object) =>
      request(app)
        .post('/api/v1/auth/' + path)
        .set(headers)
        .set('Origin', origin)
        .send(body);
    await request(app)
      .get('/api/v1/auth/delivery')
      .set(headers)
      .expect(200, { mode: 'unavailable' });
    const r = await post('register', c.signup).expect(200);
    expect(r.body.verified).toBe(false);
    if (production)
      expect(r.headers['set-cookie'][0]).toMatch(/^__Host-ss=.*HttpOnly; Secure; SameSite=Strict/);
    for (const path of ['recover', 'resend', 'reset', 'verify'])
      await post(path, { email: c.email }).expect(503);
    await post('login', { email: c.email, password }).expect(200);
  },
);
it('limits login attempts', async () => {
  const c = client();
  for (let i = 0; i < 10; i++) await c.post('auth/login', {}).expect(422);
  await c.post('auth/login', {}).expect(429);
});

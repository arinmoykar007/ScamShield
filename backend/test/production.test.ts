import { startupDiagnostic } from '../src/startup';
import request from 'supertest';
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isolated } from './setup';
import { configuration } from '../src/config';
import { random } from '../src/core';
import { createApp } from '../src/app';
import { GeminiUsage } from '../src/database';

isolated('scamshield_production');
const origin = 'https://frontend.example.invalid';
const env = {
  NODE_ENV: 'production',
  ORIGINS: origin,
  ORIGIN_SECRET: random(),
  SECURITY_KEY: random(),
  MONGODB_URI:
    'mongodb+srv://fixture:' +
    random() +
    '@fixture.mongodb.net/scamshield_production?retryWrites=true&w=majority',
  PORT: '10000',
};
const config = configuration(env);
const app = createApp(config);
const proxy = { 'X-Origin-Secret': env.ORIGIN_SECRET, 'X-Forwarded-For': '192.0.2.1, 192.0.2.124' };
const api = '/api/v1/';
it('rejects incomplete ingress, TLS and sender settings without disclosing configuration', () => {
  expect(GeminiUsage.db.name).toBe('scamshield_production');
  expect(config.port).toBe(10000);
  expect(config.ocrEnabled).toBe(false);
  expect(configuration({ ...env, OCR_ENABLED: 'true' }).ocrEnabled).toBe(true);
  for (const patch of [
    { MONGODB_URI: env.MONGODB_URI.replace('_production', '') },
    { NODE_ENV: 'development' },
    { ORIGIN_SECRET: undefined },
    { ORIGIN_SECRET: env.SECURITY_KEY },
    { ORIGINS: 'https://*.invalid' },
    { ORIGINS: origin + ',' + origin },
    { ORIGINS: 'https://localhost' },
    { ORIGINS: 'http://frontend.example.invalid' },
    { RENDER: 'true', NODE_ENV: undefined },
    { NODE_TLS_REJECT_UNAUTHORIZED: '0' },
    { RESEND_ENABLED: 'true', RESEND_FROM: 'onboarding@resend.dev', RESEND_API_KEY: random() },
    ...[
      'tls=false',
      'ssl=f%61lse',
      'tls%49nsecure=true',
      'tlsAllowInvalidHostnames=true',
      'tlsCAFile=private',
    ].map((option) => ({ MONGODB_URI: env.MONGODB_URI + '&' + option })),
  ])
    expect(() => configuration({ ...env, ...patch })).toThrow('Invalid backend configuration');
});
it('reports only safe configuration labels for rejected Render settings', () => {
  for (const patch of [
    { NODE_ENV: 'development' },
    { PORT: '65536' },
    { SECURITY_KEY: 'private-value' },
    { ORIGIN_SECRET: env.SECURITY_KEY },
    { ORIGIN_SECRET: undefined },
    { ORIGINS: origin + '/' },
    { MONGODB_URI: env.MONGODB_URI.replace('_production', '') },
    { MONGODB_URI: env.MONGODB_URI + '&tls=false' },
    { OCR_ENABLED: 'yes' },
    { NODE_TLS_REJECT_UNAUTHORIZED: '0' },
  ]) {
    try {
      configuration({ ...env, RENDER: 'true', ...patch });
    } catch (error) {
      const reason = startupDiagnostic(error);
      expect(reason).toContain(Object.keys(patch)[0]);
      expect(reason).not.toMatch(/private-value|fixture|mongodb.net|[a-f0-9]{64}/i);
      continue;
    }
    throw Error('Expected configuration rejection');
  }
});
it('keeps the API function before static files and SPA fallback with no secret values', () => {
  const v = JSON.parse(readFileSync(resolve('../frontend/vercel.json'), 'utf8'));
  expect(v.buildCommand).toContain('--mode live');
  const [apiRoute, headers, assets, spa] = v.routes;
  expect(apiRoute.dest).toBe('/api/proxy');
  const route = new RegExp('^' + apiRoute.src + '$');
  expect('/api/v1/auth/current').toMatch(route);
  expect('/api/v1').toMatch(route);
  expect('/api/v12').not.toMatch(route);
  expect('/login').not.toMatch(route);
  expect('/member/history').not.toMatch(route);
  expect(JSON.stringify(v)).not.toMatch(/ORIGIN_SECRET|BACKEND_URL|onrender/);
  expect(v.functions['api/proxy.ts'].maxDuration).toBe(90);
  expect(headers.headers['Content-Security-Policy']).toContain("frame-ancestors 'none'");
  expect(assets.handle).toBe('filesystem');
  expect(spa.dest).toBe('/index.html');
});
it('keeps probes independent and rejects direct, untrusted or malformed proxy requests', async () => {
  await request(app)
    .get(api + 'health')
    .expect(200, { live: true });
  await request(app)
    .get(api + 'ready')
    .expect(200, { ready: true });
  expect(await GeminiUsage.collection.indexes()).toContainEqual(
    expect.objectContaining({ expireAfterSeconds: 0 }),
  );
  for (const h of [
    {},
    { ...proxy, 'X-Origin-Secret': random() },
    { ...proxy, 'X-Forwarded-For': 'invalid' },
    { 'X-Origin-Secret': env.ORIGIN_SECRET },
  ]) {
    const denied = await request(app)
      .get(api + 'auth/current')
      .set(h)
      .expect(403);
    expect(denied.text).not.toContain(env.ORIGIN_SECRET);
  }
  await request(app)
    .get(api + 'auth/current')
    .set(proxy)
    .set('Origin', 'https://untrusted.invalid')
    .expect(403);
  await request(app)
    .post(api + 'auth/login')
    .set(proxy)
    .send({})
    .expect(403);
});
it('uses the authenticated visitor for login throttling across changing downstream hops', async () => {
  const attempt = (ip: string) =>
    request(app)
      .post(api + 'auth/login')
      .set(proxy)
      .set('X-Forwarded-For', ip)
      .set('Origin', origin)
      .send({});
  for (let i = 0; i < 10; i++) await attempt('192.0.2.11, 192.0.2.' + (i + 50)).expect(422);
  await attempt('192.0.2.11, 192.0.2.90').expect(429);
  await attempt('192.0.2.12, 192.0.2.90').expect(422);
  await request(app)
    .get(api + 'health')
    .expect(200);
});
it('round trips a production cookie, enforces CSRF and revokes the session', async () => {
  const password = random(),
    email = random() + '@example.invalid';
  const signup = await request(app)
    .post(api + 'auth/register')
    .set(proxy)
    .set('Origin', origin)
    .send({
      name: 'Synthetic member',
      email,
      password,
      confirmPassword: password,
      acceptedTerms: true,
    })
    .expect(200);
  const header = signup.headers['set-cookie'][0];
  expect(header).toMatch(/^__Host-ss=.*Path=\/; HttpOnly; Secure; SameSite=Strict/);
  expect(header).not.toMatch(/Domain=/i);
  expect(signup.headers['cache-control']).toBe('no-store');
  expect(signup.headers['access-control-allow-origin']).toBe(origin);
  const browser = { ...proxy, Origin: origin, Cookie: header.split(';')[0] };
  const current = () =>
    request(app)
      .get(api + 'auth/current')
      .set(browser);
  expect((await current()).body.id).toBe(signup.body.id);
  const logout = () =>
    request(app)
      .post(api + 'auth/logout')
      .set(browser);
  await logout().send({}).expect(403);
  await logout().set('X-CSRF-Token', signup.body.csrfToken).send({}).expect(204);
  expect((await current()).body.stage).toBe('guest');
});

it('preserves manual scans, history, privacy and authorization through the production boundary', async () => {
  const password = random();
  const signup = await request(app)
    .post(api + 'auth/register')
    .set(proxy)
    .set('Origin', origin)
    .send({
      name: 'Synthetic member',
      email: random() + '@example.invalid',
      password,
      confirmPassword: password,
      acceptedTerms: true,
    })
    .expect(200);
  const headers = {
    ...proxy,
    Origin: origin,
    Cookie: signup.headers['set-cookie'][0].split(';')[0],
    'X-CSRF-Token': signup.body.csrfToken,
  };
  await request(app)
    .get(api + 'admin/users')
    .set(headers)
    .expect(403);
  await request(app)
    .get(api + 'history')
    .set(proxy)
    .expect(401);
  await request(app)
    .post(api + 'scans/ocr')
    .set(headers)
    .field('language', 'en')
    .field('consent', 'true')
    .expect(200, { status: 'unavailable', reason: 'disabled' });
  await request(app)
    .patch(api + 'account/preferences')
    .set(headers)
    .send({ history: true, retention: '30 days' })
    .expect(200);
  for (const [input, score] of [
    [{ kind: 'Message', text: 'Stand-up moved to noon today.' }, 0],
    [{ kind: 'Message', text: 'Verify your profile at https://members.example/profile' }, 32],
    [{ kind: 'URL', text: 'https://bank-login.example/verify' }, 68],
    [{ kind: 'Screenshot', reviewed: true, text: 'Forward your OTP now for your refund.' }, 93],
    [
      {
        kind: 'Email',
        sender: 'desk@notices.example',
        subject: 'Notice',
        text: 'Send your password immediately at https://bank-login.example/password',
      },
      100,
    ],
  ] as const) {
    const { body } = await request(app)
      .post(api + 'scans')
      .set(headers)
      .send({ language: 'en', input, aiConsent: true })
      .expect(200);
    expect(body.score).toBe(score);
    expect(body.method).toBe('rules');
    expect(body.plan.length).toBeGreaterThan(0);
    if (score) expect(body.evidence.length).toBeGreaterThan(0);
  }
  const history = await request(app)
    .get(api + 'history')
    .set(headers)
    .expect(200);
  expect(history.body.total).toBe(5);
  expect(history.text).not.toContain('members.example');
  expect(history.body.items.map((r: { severity: string }) => r.severity)).toEqual(
    expect.arrayContaining(['Low', 'Moderate', 'High', 'Critical']),
  );
});

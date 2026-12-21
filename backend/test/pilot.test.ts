import { afterEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { config, isolated, origin } from './setup';
import { client, password } from './client';
import { pilot } from '../src/auth/pilot';
import { authenticator, hash, newSecret, seal } from '../src/auth/security';
import { invalidate } from '../src/auth/accounts';
import { Audit, GeminiUsage, User } from '../src/database';
import { random } from '../src/core';

isolated('scamshield_production');
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
async function fixture() {
  const now = Date.now();
  vi.spyOn(Date, 'now').mockReturnValue(now);
  const api = client();
  const existing = api.session(await api.post('auth/register', api.signup).expect(200));
  const secret = newSecret();
  const pass = random();
  const admin = new User({
    email: random().slice(0, 12) + '@example.invalid',
    name: 'Operator',
    passwordHash: await hash(pass),
    role: 'admin',
    operatorEstablished: true,
  });
  admin.totp = seal(secret, config.key, admin.id);
  await admin.save();
  const chat = {
    apiKey: random(),
    daily: 80,
    rpm: 8,
    tpm: 8000,
    tpd: 200000,
    scoringUsers: [existing.id, admin.id],
  };
  const c = {
    ...config,
    groq: chat,
    openrouter: chat,
    gemini: { ...chat, daily: 20, model: 'gemini-3.1-flash-lite' },
  };
  const app = createApp(c);
  const send = vi.fn(async () =>
    Response.json({
      model: 'openai/gpt-oss-120b',
      usage: { total_tokens: 850 },
      choices: [
        {
          finish_reason: 'stop',
          message: {
            content: JSON.stringify({
              score: 0,
              classification: 'ordinary',
              evidence: [],
              explanation: ['insufficient'],
              recommendations: ['verify_source'],
            }),
          },
        },
      ],
    }),
  );
  vi.stubGlobal('fetch', send);
  let seed = '';
  const otp = () => authenticator(seed, api.email).generate();
  const run = (mode: '--grant' | '--revoke', bad = '') =>
    pilot({ ...config, production: true }, mode, {
      async ask(label) {
        if (label.includes('database')) return 'scamshield_production';
        if (label.startsWith('Administrator sign')) return admin.email;
        if (label === 'Administrator password') return pass;
        if (label.includes('member ID')) return existing.id;
        if (label.startsWith('Member sign')) return api.email;
        if (label === 'Member password') return bad === 'member' ? random() : password;
        if (label.includes('18+')) return bad === 'adult' ? 'no' : 'I OWN THIS ACCOUNT AND AM 18+';
        if (label.startsWith('Member fresh')) return otp();
        if (label.startsWith('Administrator fresh'))
          return bad === 'admin' ? 'invalid' : authenticator(secret, admin.email).generate();
        if (label.startsWith('Type ')) return mode === '--grant' ? 'GRANT GROQ' : 'REVOKE GROQ';
        throw Error('Unexpected prompt');
      },
      display(value) {
        if (value.startsWith('Add a separate')) seed = value.split('\n')[1];
      },
    });
  const eligible = (cookie = '', target = app) =>
    request(target).get('/api/v1/scans/ai-eligibility').set('Cookie', cookie);
  const login = async () => {
    const challenge = await api.login();
    expect(challenge.stage).toBe('challenge');
    await eligible(challenge.cookie).expect(401);
    return api.session(await challenge.post('auth/challenge', { code: otp() }).expect(200));
  };
  return {
    api,
    admin,
    existing,
    send,
    c,
    app,
    run,
    eligible,
    login,
    advance: (n: number) => vi.spyOn(Date, 'now').mockReturnValue(now + n * 30000),
  };
}
it('requires operator MFA, independent member proof and explicit adult confirmation without partial enrollment', async () => {
  const { run, existing, eligible, send } = await fixture();
  await eligible().expect(401);
  await eligible(existing.cookie).expect(200, { eligible: false });
  await existing.post('auth/totp/setup', { password }).expect(403);
  for (const bad of ['member', 'adult', 'admin'])
    await expect(run('--grant', bad)).rejects.toThrow();
  const user = await User.findById(existing.id);
  expect(user?.totp).toBeFalsy();
  expect(user?.groqPilotEpoch).toBeUndefined();
  expect(await Audit.countDocuments({ target: existing.id, action: 'pilot.groq.granted' })).toBe(0);
  expect(send).not.toHaveBeenCalled();
});
it('requires fresh MFA, Groq allowlist and consent, charges quota and revokes immediately on an active session', async () => {
  const { run, existing, eligible, login, advance, admin, c, app, send } = await fixture();
  await run('--grant');
  await eligible(existing.cookie).expect(401);
  advance(1);
  const s = await login();
  expect((await s.get('auth/current')).body).toMatchObject({
    verified: false,
    role: 'user',
    twoFactorEnabled: true,
  });
  await eligible(s.cookie).expect(200, { eligible: true });
  await eligible(s.cookie, createApp({ ...c, groq: undefined })).expect(200, { eligible: false });
  await eligible(
    s.cookie,
    createApp({ ...c, groq: { ...c.groq, scoringUsers: [admin.id] } }),
  ).expect(200, { eligible: false });
  const scan = async (consent?: string, text = 'Delivery confirmed.') =>
    (
      await request(app)
        .post('/api/v1/scans')
        .set('Origin', origin)
        .set('Cookie', s.cookie)
        .set('X-CSRF-Token', s.csrf)
        .send({ input: { kind: 'Message', text }, language: 'en', scoringConsent: consent })
        .expect(200)
    ).body;
  expect((await scan()).method).toBe('rules');
  expect((await scan('gemini-score-v1')).method).toBe('rules');
  expect((await scan('multi-score-v1', 'Confidential: delivery confirmed.')).method).toBe('rules');
  expect(send).not.toHaveBeenCalled();
  expect((await scan('multi-score-v1')).method).toBe('ai-scored');
  expect(send).toHaveBeenCalledExactlyOnceWith(
    'https://api.groq.com/openai/v1/chat/completions',
    expect.anything(),
  );
  expect((await GeminiUsage.findOne({ _id: /^groq:[0-9-]+$/ }))?.used).toBe(1);
  send.mockResolvedValueOnce(new Response(null, { status: 503 }));
  expect((await scan('multi-score-v1')).method).toBe('rules');
  expect(send).toHaveBeenCalledTimes(2);
  await run('--revoke');
  advance(2);
  await eligible(s.cookie).expect(200, { eligible: false });
  expect((await scan('multi-score-v1')).method).toBe('rules');
  expect(send).toHaveBeenCalledTimes(2);
  const user = await User.findById(s.id);
  expect(user?.verified).toBe(false);
  expect(user?.totp).toBeTruthy();
  expect(
    await Audit.countDocuments({ actor: admin._id, target: s.id, action: /^pilot\.groq\./ }),
  ).toBe(2);
  expect(await Audit.countDocuments({ actor: s.id, action: 'email.verified' })).toBe(0);
});
it('suspension invalidates a grant even after restoration', async () => {
  const { run, existing, eligible, login, advance, admin, api } = await fixture();
  await run('--grant');
  advance(1);
  const s = await login();
  await invalidate(
    await User.findById(existing.id).orFail(),
    { suspended: true },
    'user.suspend.review',
    admin._id,
  );
  await eligible(s.cookie).expect(401);
  await api.post('auth/login', { email: api.email, password }).expect(401);
  await invalidate(
    await User.findById(existing.id).orFail(),
    { suspended: false },
    'user.restore.review',
    admin._id,
  );
  advance(2);
  await eligible((await login()).cookie).expect(200, { eligible: false });
});

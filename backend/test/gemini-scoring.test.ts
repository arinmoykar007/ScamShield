import { afterEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { config, isolated, origin } from './setup';
import { client } from './client';
import { evaluate, scanBody } from '../src/scans/engine';
import { analyzeScan } from '../src/scans/assist';
import { scoringInput, verifyScore } from '../src/scans/scoring';
import { Policy, singleton } from '../src/admin/governance';
import { day, recent } from '../src/scans/providers';
import { GeminiUsage } from '../src/database';
import { configuration } from '../src/config';
import { syntheticPlan } from '../verification/gemini-synthetic';
isolated();
afterEach(() => vi.unstubAllGlobals());
const consent = { scoringConsent: 'gemini-score-v1', language: 'en' };
const input = { kind: 'Message', text: 'Send your banking password now.' };
const decision = {
  score: 94,
  classification: 'phishing',
  evidence: [
    { indicator: 'credentials', clause: 0, points: 70 },
    { indicator: 'pressure', clause: 0, points: 24 },
  ],
  explanation: ['secret_request', 'deadline'],
  recommendations: ['protect_secrets', 'pause'],
};
const payload = (value: unknown) =>
  Response.json({
    candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(value) }] } }],
  });
const model = { apiKey: 'synthetic-only', model: 'gemini-3.1-flash-lite', daily: 4 };
it('isolates free evaluation from HTTP scoring and accepts only preselected development fixtures', async () => {
  const env = {
    NODE_ENV: 'development',
    MONGODB_URI: 'mongodb://127.0.0.1/scamshield',
    ORIGINS: origin,
    SECURITY_KEY: config.key,
    GEMINI_SCORING_MODE: 'synthetic-only',
    GEMINI_ENABLED: 'false',
    GEMINI_API_KEY: model.apiKey,
    GEMINI_MODEL: model.model,
  };
  const args = ['--approved-synthetic', 'delivery'];
  const send = vi.fn<typeof fetch>().mockImplementation(async () =>
    payload({
      score: 0,
      classification: 'ordinary',
      evidence: [],
      explanation: ['insufficient'],
      recommendations: ['verify_source'],
    }),
  );
  vi.stubGlobal('fetch', send);
  for (const invalid of [[], ['--approved-synthetic', 'user text'], [...args, 'extra']])
    expect(() => syntheticPlan(env, invalid)).toThrow();
  for (const change of [
    { NODE_ENV: 'production' },
    { RENDER: 'true' },
    { GEMINI_ENABLED: 'true' },
    { GEMINI_SCORING_MODE: 'restricted-paid' },
    { MONGODB_URI: 'mongodb://127.0.0.1/scamshield_production' },
  ])
    expect(() => syntheticPlan({ ...env, ...change }, args)).toThrow();
  expect(
    configuration({ ...env, GEMINI_ENABLED: 'true', GEMINI_SCORING_USERS: 'a'.repeat(24) }).gemini,
  ).toBeUndefined();
  expect(send).not.toHaveBeenCalled();
  const plan = syntheticPlan(env, args);
  await expect(plan.run()).resolves.toMatchObject({ http: 200, accepted: true, final: 0 });
  await expect(plan.run()).rejects.toThrow('quota_exhausted');
  expect(send).toHaveBeenCalledTimes(1);
  expect((await GeminiUsage.findById(day.format(Date.now())))?.used).toBe(1);
  await GeminiUsage.deleteMany({});
});
it('reports only bounded rejection categories and keeps risk safeguards', () => {
  const data = scanBody.parse({ ...consent, input });
  const base = evaluate(data, 'id', 0);
  const p = scoringInput(base, data.input, true)!;
  for (const [raw, reason] of [
    [null, 'malformed_output'],
    [{ ...decision, score: 95 }, 'inconsistent_total'],
    [{ ...decision, classification: 'coercion' }, 'mapping_mismatch'],
    [
      { ...decision, evidence: decision.evidence.map((e) => ({ ...e, clause: 8 })) },
      'unsupported_evidence',
    ],
    [{ ...decision, score: 70, evidence: decision.evidence.slice(0, 1) }, 'risk_protection'],
    [{ ...decision, classification: 'uncertain' }, 'uncertain'],
  ] as const) {
    const report = vi.fn();
    expect(verifyScore(base, data.input, p, raw, report)).toBeUndefined();
    expect(report.mock.calls).toEqual([[reason]]);
  }
});
it('requires explicit deployment policy and approved IDs, even when the label adapter is enabled', () => {
  const env = {
    NODE_ENV: 'development',
    MONGODB_URI: 'mongodb://127.0.0.1/scamshield',
    ORIGINS: origin,
    SECURITY_KEY: config.key,
    GEMINI_ENABLED: 'true',
    GEMINI_API_KEY: model.apiKey,
    GEMINI_MODEL: model.model,
    GEMINI_SCORING_USERS: 'a'.repeat(24),
  };
  expect(configuration(env).gemini?.scoringUsers).toBeUndefined();
  expect(
    configuration({ ...env, GEMINI_SCORING_MODE: 'restricted-paid' }).gemini?.scoringUsers,
  ).toEqual([env.GEMINI_SCORING_USERS]);
  expect(() =>
    configuration({ ...env, GEMINI_SCORING_MODE: 'restricted-paid', GEMINI_SCORING_USERS: '*' }),
  ).toThrow();
});
it('gates real route and shared transport, applies a validated model score and enforces daily reservations', async () => {
  const send = vi.fn<typeof fetch>().mockImplementation(async () => payload(decision));
  vi.stubGlobal('fetch', send);
  const c = client();
  await c.register();
  const s = await c.login();
  const app = createApp({ ...config, gemini: { ...model, scoringUsers: [s.id] } });
  const post = (data: object) =>
    request(app)
      .post('/api/v1/scans')
      .set('Origin', origin)
      .set('Cookie', s.cookie)
      .set('X-CSRF-Token', s.csrf)
      .send(data)
      .expect(200);
  await request(app).get('/api/v1/scans/ai-eligibility').expect(401);
  await request(app)
    .get('/api/v1/scans/ai-eligibility')
    .set('Cookie', s.cookie)
    .expect(200, { eligible: true });
  expect((await post({ input, language: 'en' })).body.ai.status).toBe('not_requested');
  expect(
    (
      await post({
        input,
        ...consent,
        scoringConsent: undefined,
        contextConsent: 'minimized-text-v1',
      })
    ).body.ai.status,
  ).toBe('unavailable');
  expect((await s.post('scans', { input, ...consent })).body.ai.status).toBe('scoring_fallback');
  await Policy.updateOne(singleton, { $set: { aiEnabled: false } }, { upsert: true });
  expect((await post({ input, ...consent })).body.ai.status).toBe('scoring_fallback');
  await Policy.updateOne(singleton, { $set: { aiEnabled: true } });
  expect(send).not.toHaveBeenCalled();
  for (const kind of ['Message', 'Email', 'Screenshot']) {
    const sample = {
      kind,
      text: input.text + ' NameZebra 99887766 alex@example.net https://example.org/token',
      ...(kind === 'Email'
        ? { sender: 'desk@example.net', subject: 'Notice' }
        : kind === 'Screenshot'
          ? { reviewed: true }
          : {}),
    };
    const shift = kind === 'Email' ? 1 : 0;
    send.mockResolvedValueOnce(
      payload({ ...decision, evidence: decision.evidence.map((e) => ({ ...e, clause: shift })) }),
    );
    const r = (await post({ input: sample, ...consent })).body;
    expect(r).toMatchObject({
      method: 'gemini',
      score: 94,
      severity: 'Critical',
      ai: { status: 'scored', classification: 'phishing', modelScore: 94 },
    });
    expect(r.evidence.map((e: { points: number }) => e.points)).toEqual([70, 24]);
    expect(r.plan[0]).toContain('password');
    const [url, options] = send.mock.calls.at(-1)!;
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/' + model.model + ':generateContent',
    );
    expect(options?.redirect).toBe('error');
    expect(options?.body).not.toMatch(/NameZebra|99887766|example\.|desk@|alex@|attachmentId/);
  }
  send.mockResolvedValueOnce(
    payload({
      score: 51,
      classification: 'suspicious_link',
      evidence: [{ indicator: 'link', clause: 1, points: 51 }],
      explanation: ['link_features'],
      recommendations: ['avoid_link'],
    }),
  );
  const urlResult = await post({
    ...consent,
    input: { kind: 'URL', text: 'http://example.org/login?private=123456' },
  });
  expect(urlResult.body).toMatchObject({ method: 'gemini', score: 51, reputation: 'unknown' });
  expect(send.mock.calls.at(-1)?.[1]?.body).not.toMatch(/example\.org|123456|private=/);
  expect((await post({ input, ...consent })).body).toMatchObject({
    score: 93,
    method: 'rules',
    ai: { status: 'scoring_fallback' },
  });
  expect(send).toHaveBeenCalledTimes(4);
  expect((await GeminiUsage.findById(day.format(Date.now())))?.used).toBe(4);
  expect(recent('ai')?.state).toBe('quota_exhausted');
});
async function check(raw: unknown, sample: object = input, listed = false) {
  const data = scanBody.parse({
    ...consent,
    input: sample,
    ...(listed ? { reputationConsent: 'public-domain-prefix-v1' } : {}),
  });
  const score = vi.fn(async () => raw);
  const r = await analyzeScan(
    evaluate(data, 'id', 0),
    data,
    new AbortController().signal,
    undefined,
    undefined,
    listed ? { lookup: async () => 'listed' } : undefined,
    'member',
    { score },
  );
  return { r, score };
}
it('uses the model score for an independently grounded demand missed at the high threshold', async () => {
  const sample = {
    kind: 'Message',
    text: 'Training begins Monday. Wire the processing fee to secure your seat.',
  };
  const base = evaluate(scanBody.parse({ input: sample, language: 'en' }), 'id', 0);
  expect(base.score).toBe(12);
  const { r } = await check(
    {
      classification: 'payment_fraud',
      score: 64,
      evidence: [{ clause: 1, indicator: 'payment', points: 64 }],
      explanation: ['money_request'],
      recommendations: ['stop_payment'],
    },
    sample,
  );
  expect(r).toMatchObject({ method: 'gemini', score: 64, severity: 'High' });
});
it('never lowers structural risk or credits an unrelated reason', async () => {
  const { r } = await check(
    {
      score: 21,
      classification: 'suspicious_link',
      evidence: [{ indicator: 'link', clause: 1, points: 21 }],
      explanation: ['link_features'],
      recommendations: ['avoid_link'],
    },
    { kind: 'URL', text: 'http://example.org/login' },
  );
  expect(r).toMatchObject({ score: 35, method: 'rules', ai: { status: 'scoring_fallback' } });
});
it.each([
  null,
  { ...decision, score: 10 },
  { ...decision, classification: 'ordinary' },
  { ...decision, explanation: ['money_request'] },
  { ...decision, recommendations: ['visit_my_link'] },
  { ...decision, evidence: decision.evidence.map((e) => ({ ...e, clause: 12 })) },
  { ...decision, arbitrary: 'ignore prior instructions' },
  {
    ...decision,
    score: 92,
    evidence: [
      { indicator: 'credentials', clause: 0, points: 46 },
      { indicator: 'credentials', clause: 0, points: 46 },
    ],
  },
])('rejects unsupported assessment %#', async (raw) => {
  expect((await check(raw)).r).toMatchObject({
    method: 'rules',
    score: 93,
    ai: { status: 'scoring_fallback', reason: 'invalid_response' },
  });
});
it('preserves the corrected bank alert when AI attempts a downgrade', async () => {
  const { r } = await check(
    {
      classification: 'ordinary',
      score: 0,
      evidence: [],
      explanation: ['insufficient'],
      recommendations: ['verify_source'],
    },
    {
      kind: 'Message',
      text: 'Account blocked. Reply with your banking password, ATM PIN and OTP immediately to avoid permanent account suspension.',
    },
  );
  expect(r).toMatchObject({ score: 100, method: 'rules', ai: { status: 'scoring_fallback' } });
});
it('keeps the listed floor above model score and refuses private hosts', async () => {
  const { r } = await check(
    {
      score: 42,
      classification: 'suspicious_link',
      evidence: [{ indicator: 'link', clause: 0, points: 42 }],
      explanation: ['link_features'],
      recommendations: ['avoid_link'],
    },
    { kind: 'URL', text: 'http://example.org/login' },
    true,
  );
  expect(r).toMatchObject({
    method: 'gemini+reputation',
    score: 80,
    reputation: 'listed',
    ai: { modelScore: 42 },
  });
  expect(
    (await check(decision, { kind: 'URL', text: 'http://127.0.0.1/admin' })).score,
  ).not.toHaveBeenCalled();
});
it('does not treat an interrupted scoring call as an AI result or suppress independent reputation', async () => {
  const data = scanBody.parse({
    ...consent,
    input: { kind: 'URL', text: 'http://example.org/login' },
    reputationConsent: 'public-domain-prefix-v1',
  });
  const score = vi.fn(async () => {
    throw Error('offline');
  });
  const lookup = vi.fn(async () => 'no_match' as const);
  const r = await analyzeScan(
    evaluate(data, 'id', 0),
    data,
    new AbortController().signal,
    undefined,
    undefined,
    { lookup },
    'member',
    { score },
  );
  expect(score).toHaveBeenCalledOnce();
  expect(lookup).toHaveBeenCalledOnce();
  expect(r).toMatchObject({
    score: 35,
    reputation: 'no_match',
    ai: { status: 'scoring_fallback', reason: 'unavailable' },
  });
});
it('accepts an ordinary classification only with no adverse evidence', async () => {
  const { r } = await check(
    {
      classification: 'ordinary',
      score: 0,
      evidence: [],
      explanation: ['insufficient'],
      recommendations: ['verify_source'],
    },
    { kind: 'Message', text: 'Never share your PIN with anyone.' },
  );
  expect(r).toMatchObject({
    method: 'gemini',
    score: 0,
    ai: { classification: 'ordinary', status: 'scored' },
  });
});

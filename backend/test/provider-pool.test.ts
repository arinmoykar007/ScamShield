import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { isolated, config } from './setup';
import { configuration, type Config } from '../src/config';
import { GeminiUsage } from '../src/database';
import { ProviderPool } from '../src/scans/pool';
import { models, resetDelay } from '../src/scans/chat';
import { analyzeScan, gemini } from '../src/scans/assist';
import { evaluate, scanBody } from '../src/scans/engine';
import { day, recent } from '../src/scans/providers';

isolated();
const id = 'a'.repeat(24);
const shared = {
  apiKey: 'fixture-local-only',
  scoringUsers: [id],
  daily: 4,
  rpm: 8,
  tpm: 8000,
  tpd: 200000,
};
const setup: Config = {
  ...config,
  gemini: { ...shared, model: 'gemini-3.1-flash-lite' },
  groq: shared,
  openrouter: shared,
};
const verdict = {
  score: 64,
  classification: 'payment_fraud',
  evidence: [{ clause: 0, indicator: 'payment', points: 64 }],
  explanation: ['money_request'],
  recommendations: ['stop_payment'],
};
const doc = {
  input: { kind: 'Message', text: 'Wire the processing fee to secure your seat.' },
  language: 'en',
  scoringConsent: 'multi-score-v1',
};
const calls: string[] = [];
let now = Date.now();
beforeEach(async () => {
  await GeminiUsage.deleteMany({});
  calls.length = 0;
  now = Date.now();
  vi.spyOn(Date, 'now').mockImplementation(() => now);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function response(name: string, value: unknown = verdict) {
  return Response.json(
    name === 'gemini'
      ? {
          candidates: [
            { finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(value) }] } },
          ],
        }
      : {
          provider: name === 'groq' ? 'Groq' : 'Decart',
          model: name === 'groq' ? models.groq : models.openrouter,
          usage: { total_tokens: 850, cost: 0 },
          choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(value) } }],
        },
  );
}
function fixture(send: (name: string) => Response | Promise<Response>, c: Config = setup) {
  vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    const host = new URL(url).hostname;
    const name =
      host === 'api.groq.com' ? 'groq' : host === 'openrouter.ai' ? 'openrouter' : 'gemini';
    calls.push(name);
    if (name === 'openrouter')
      expect(JSON.parse(String(options.body))).toMatchObject({
        model: 'z-ai/glm-5.3:free',
        provider: {
          only: ['decart/fp4'],
          zdr: true,
          data_collection: 'deny',
          allow_fallbacks: false,
          require_parameters: true,
          max_price: { prompt: 0, completion: 0, request: 0 },
        },
      });
    return send(name);
  });
  const p = new ProviderPool(c),
    g = c.gemini ? gemini(c.gemini) : undefined;
  async function scan(sample: object = doc, user = id, verified = true) {
    const data = scanBody.parse(sample);
    return analyzeScan(
      evaluate(data, 'test', 0),
      data,
      new AbortController().signal,
      undefined,
      undefined,
      undefined,
      user,
      p.forUser(user, verified, g, data.scoringConsent === 'gemini-score-v1'),
    );
  }
  return { scan, p };
}
it('preserves first success and per-user eligibility and does not expand legacy consent', async () => {
  const { scan } = fixture(response);
  expect((await scan()).score).toBe(64);
  for (const pattern of [
    'Confidential: wire the processing fee',
    'Your OTP is 123456. Wire money now.',
    'PIN: private-value',
    'Send to person@example.net',
  ]) {
    expect((await scan({ ...doc, input: { kind: 'Message', text: pattern } })).method).toBe(
      'rules',
    );
  }
  await scan(doc, id, false);
  await scan(doc, 'other');
  await scan({ ...doc, scoringConsent: undefined });
  expect(calls).toEqual(['gemini']);
  const second = fixture(response, { ...setup, gemini: undefined });
  await second.scan({ ...doc, scoringConsent: 'gemini-score-v1' });
  await second.scan();
  expect(calls).toEqual(['gemini', 'groq']);
});
it('fails over on invalid evidence then 503, tries a pinned free endpoint once and charges one user scan', async () => {
  const { scan, p } = fixture((n) =>
    n === 'gemini'
      ? response(n, { ...verdict, score: 99 })
      : n === 'groq'
        ? new Response(null, { status: 503 })
        : response(n),
  );
  const r = await scan();
  expect(r).toMatchObject({ score: 64, method: 'ai-scored', ai: { status: 'scored' } });
  expect((await p.health(true, true))[0].error).toBe('inconsistent_total');
  expect((await p.health(true, true))[0].status).toBe('connected_response_rejected_cooldown');
  expect(recent('scoring')?.state).toBe('assessment_accepted');
  expect(JSON.stringify(r)).not.toMatch(/gemini|groq|openrouter/i);
  expect(calls).toEqual(['gemini', 'groq', 'openrouter']);
  expect((await GeminiUsage.findOne({ _id: /^scan:/ }))?.used).toBe(1);
});
it.each(['invalid', 'rate', 'timeout'])(
  'distinguishes %s from final rule fallback without another request',
  async (reason) => {
    const { scan, p } = fixture(
      (n) => {
        if (reason === 'rate')
          return new Response(null, { status: 429, headers: { 'Retry-After': '60' } });
        if (reason === 'timeout') throw new DOMException('timeout', 'TimeoutError');
        return response(n, { ...verdict, evidence: [{ ...verdict.evidence[0], clause: 91 }] });
      },
      { ...setup, gemini: undefined, openrouter: undefined },
    );
    expect((await scan()).method).toBe('rules');
    expect(recent('scoring')?.state).toBe('rules_fallback');
    expect((await p.health(true, true))[1]).toMatchObject({
      status:
        reason === 'invalid'
          ? 'connected_response_rejected_cooldown'
          : reason === 'rate'
            ? 'rate_limited_cooldown'
            : 'cooldown',
      error:
        reason === 'invalid'
          ? 'unsupported_evidence'
          : reason === 'rate'
            ? 'quota_exhausted'
            : 'timeout',
      lastSuccess: null,
    });
    expect(calls).toEqual(['groq']);
  },
);
it('returns the rules when all fail and preserves U31 evidence', async () => {
  const { scan } = fixture(async () => {
    throw Error('do not render');
  });
  const r = await scan({
    ...doc,
    input: {
      kind: 'Screenshot',
      reviewed: true,
      text: 'Your account will be blocked. Reply with your banking password, ATM PIN and OTP immediately to avoid permanent account suspension.',
    },
  });
  expect(r).toMatchObject({ score: 100, method: 'rules', ai: { status: 'scoring_fallback' } });
  expect(calls).toEqual(['gemini', 'groq', 'openrouter']);
  expect(JSON.stringify(r)).not.toContain('do not render');
});
it('restores preferred provider on Retry-After expiry with one recovery probe during concurrency', async () => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let first = true;
  const { scan, p } = fixture((n) => {
    if (n !== 'gemini') return response(n);
    if (first) {
      first = false;
      return new Response(null, { status: 429, headers: { 'Retry-After': '75' } });
    }
    return pending.then(() => response(n));
  });
  await scan();
  now += 74000;
  await scan();
  expect(calls).toEqual(['gemini', 'groq', 'groq']);
  now += 2000;
  const probe = scan();
  await vi.waitFor(() => expect(calls.at(-1)).toBe('gemini'));
  const other = await scan();
  release();
  expect((await probe).score).toBe(64);
  expect(other.score).toBe(64);
  await scan();
  expect(calls).toEqual(['gemini', 'groq', 'groq', 'gemini', 'groq', 'gemini']);
  expect((await p.health(true, true))[0]).toMatchObject({
    status: 'operational',
    recovered: now,
    cooldown: 0,
  });
});
it('restores Groq after minute capacity returns without retrying completed requests', async () => {
  const { scan } = fixture(response, { ...setup, gemini: undefined, groq: { ...shared, rpm: 1 } });
  await scan();
  await scan();
  now += 61000;
  await scan();
  expect(calls).toEqual(['groq', 'openrouter', 'groq']);
});
it('restores each secondary provider after an outage without background retries', async () => {
  const { scan, p } = fixture(
    (n) => (calls.length <= 2 ? new Response(null, { status: 502 }) : response(n)),
    { ...setup, gemini: undefined },
  );
  expect((await scan()).method).toBe('rules');
  expect((await scan()).method).toBe('rules');
  expect(calls).toEqual(['groq', 'openrouter']);
  now += 61000;
  expect((await scan()).method).toBe('ai-scored');
  expect(calls).toEqual(['groq', 'openrouter', 'groq']);
  expect((await p.health(true, true))[1]).toMatchObject({ recovered: now, status: 'operational' });
});
it('does not exceed a chat daily cap under concurrent scans and resets without a restart', async () => {
  const { scan, p } = fixture(response, {
    ...setup,
    gemini: undefined,
    groq: { ...shared, daily: 1 },
  });
  await Promise.all([scan(), scan()]);
  await scan();
  expect(calls.filter((n) => n === 'groq')).toHaveLength(1);
  expect((await p.health(true, true))[1]).toMatchObject({
    used: 1,
    tokens: 850,
    status: 'quota_exhausted',
  });
  now += 86400000;
  await scan();
  expect(calls.at(-1)).toBe('groq');
});
it('rejects nonzero OpenRouter cost and automatically recovers to the same pinned endpoint', async () => {
  const { scan } = fixture(
    (n) =>
      calls.length === 1
        ? Response.json({ model: models.openrouter, provider: 'Decart', usage: { cost: 1 } })
        : response(n),
    { ...setup, gemini: undefined, groq: undefined },
  );
  expect((await scan()).method).toBe('rules');
  now += 61000;
  expect((await scan()).method).toBe('ai-scored');
  expect(calls).toEqual(['openrouter', 'openrouter']);
});
it('uses daily reset and rejects exhausted user quota atomically', async () => {
  const { scan, p } = fixture(response, { ...setup, gemini: { ...setup.gemini!, daily: 1 } });
  await scan();
  await scan();
  now += 86400000;
  await scan();
  expect(calls).toEqual(['gemini', 'groq', 'gemini']);
  const match = { _id: new RegExp('^scan:' + day.format(now)) };
  await GeminiUsage.updateOne(match, { $set: { used: 29 } });
  const attempts = await Promise.allSettled([p.reserveScan(id), p.reserveScan(id)]);
  expect(attempts.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
  expect((await scan()).method).toBe('rules');
  expect(calls).toHaveLength(3);
});
it('recovers after timeout and skips inputs above configured token caps', async () => {
  const { scan } = fixture(
    (n) => {
      if (n === 'gemini') throw new DOMException('timeout', 'TimeoutError');
      return response(n);
    },
    { ...setup, groq: { ...shared, tpm: 500 } },
  );
  expect((await scan()).score).toBe(64);
  expect(calls).toEqual(['gemini', 'openrouter']);
});
it('applies configured priorities and honors reset formats', async () => {
  const { scan } = fixture(response, { ...setup, providerOrder: ['groq', 'gemini', 'openrouter'] });
  await scan();
  expect(calls).toEqual(['groq']);
  expect(
    resetDelay(
      new Headers({ 'x-ratelimit-remaining-tokens': '0', 'x-ratelimit-reset-tokens': '1m2.5s' }),
    ),
  ).toBe(62500);
  expect(resetDelay(new Headers({ 'x-ratelimit-reset': String(now + 40000) }))).toBe(40000);
  expect(() =>
    configuration({
      NODE_ENV: 'development',
      MONGODB_URI: 'mongodb://127.0.0.1/scamshield',
      ORIGINS: 'http://localhost:5173',
      SECURITY_KEY: config.key,
      AI_PROVIDER_ORDER: 'groq,groq,openrouter',
    }),
  ).toThrow();
});

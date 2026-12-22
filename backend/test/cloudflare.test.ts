import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { config, isolated, origin } from './setup';
import { configuration, cloudflareModel, providerNames, type Config } from '../src/config';
import { GeminiUsage } from '../src/database';
import { ProviderPool } from '../src/scans/pool';
import { chat, models, neurons, reserveNeurons } from '../src/scans/chat';
import { syntheticCase } from '../src/scans/cloudflare';
import { verifyScore } from '../src/scans/scoring';

isolated();
const env = {
  NODE_ENV: 'development',
  SECURITY_KEY: config.key,
  ORIGINS: origin,
  MONGODB_URI: 'mongodb://127.0.0.1/scamshield',
  CLOUDFLARE_AI_ENABLED: 'true',
  CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
  CLOUDFLARE_AI_API_TOKEN: 'synthetic-test-only',
};
const c = configuration(env);
const cf = c.cloudflare!;
const ordinary = {
  score: 0,
  classification: 'ordinary',
  evidence: [],
  explanation: ['insufficient'],
  recommendations: ['verify_source'],
};
const usage = { prompt_tokens: 1055, completion_tokens: 171, total_tokens: 1226 };
function response(value: unknown = ordinary, details: object = {}) {
  return Response.json({
    model: cloudflareModel,
    choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(value) } }],
    usage,
    ...details,
  });
}
const send = vi.fn<typeof fetch>();
let now = Date.UTC(2026, 11, 22, 12);
beforeEach(async () => {
  await GeminiUsage.deleteMany({});
  now = Date.UTC(2026, 11, 22, 12);
  vi.spyOn(Date, 'now').mockImplementation(() => now);
  send.mockReset().mockImplementation(async () => response());
  vi.stubGlobal('fetch', send);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('pins the default order, permits explicit orders and prevents production activation', () => {
  expect(c.providerOrder).toEqual(['groq', 'gemini', 'cloudflare', 'openrouter']);
  expect(
    configuration({ ...env, AI_PROVIDER_ORDER: 'openrouter,cloudflare,gemini,groq' }).providerOrder,
  ).toEqual(['openrouter', 'cloudflare', 'gemini', 'groq']);
  expect(
    configuration({ ...env, AI_PROVIDER_ORDER: 'gemini,groq,openrouter' }).providerOrder,
  ).toEqual(['gemini', 'groq', 'openrouter', 'cloudflare']);
  for (const bad of [
    { NODE_ENV: 'production' },
    { RENDER: 'true' },
    { CLOUDFLARE_ACCOUNT_ID: 'bad/path' },
    { CLOUDFLARE_AI_API_TOKEN: '' },
    { CLOUDFLARE_AI_DAILY_LIMIT: '41' },
    { CLOUDFLARE_AI_RPM: '3' },
    { CLOUDFLARE_AI_DAILY_NEURONS: '8001' },
    { CLOUDFLARE_AI_MODEL: '@cf/openai/gpt-oss-20b' },
  ]) {
    expect(() => configuration({ ...env, ...bad })).toThrow();
  }
  expect(configuration({ ...env, CLOUDFLARE_AI_ENABLED: 'false' }).cloudflare).toBeUndefined();
});
it('excludes web accounts, pilots and arbitrary documents, including in development', async () => {
  const pool = new ProviderPool(c);
  for (const verified of [true, false])
    expect(pool.forUser('owner', verified, undefined, false, true)).toBeUndefined();
  await expect(
    new ProviderPool({ ...c, production: true }).synthetic('delivery'),
  ).rejects.toThrow();
  await expect(
    chat(
      'cloudflare',
      cf.apiKey,
      { kind: 'Message', language: 'en', clauses: ['arbitrary'] },
      new AbortController().signal,
      () => {},
      cf.accountId,
    ),
  ).rejects.toThrow();
  expect(send).not.toHaveBeenCalled();
});
it('uses direct stateless JSON scoring and reconciles billed token counts as rounded neurons', async () => {
  const p = new ProviderPool(c);
  expect(await p.synthetic('delivery')).toMatchObject({
    http: 200,
    accepted: true,
    final: 0,
    estimatedNeurons: 46,
  });
  const [url, options] = send.mock.calls[0];
  expect(url).toBe(
    'https://api.cloudflare.com/client/v4/accounts/' + cf.accountId + '/ai/v1/chat/completions',
  );
  expect(options?.redirect).toBe('error');
  const body = JSON.parse(String(options?.body));
  expect(body).toMatchObject({
    model: cloudflareModel,
    stream: false,
    max_tokens: 1400,
    response_format: { type: 'json_schema', json_schema: { strict: true } },
  });
  expect(body.provider).toBeUndefined();
  expect(body.tools).toBeUndefined();
  const health = (await p.health(true, true))[2];
  expect(health).toMatchObject({
    name: 'cloudflare',
    status: 'operational',
    model: cloudflareModel,
    used: 1,
    limit: 40,
    minute: 1,
    rpm: 2,
    neurons: 46,
    neuronLimit: 8000,
    lastSuccess: now,
    syntheticOnly: true,
  });
  for (const privateValue of [cf.accountId, cf.apiKey, 'parcel'])
    expect(JSON.stringify(health)).not.toContain(privateValue);
  expect(neurons(1055, 171)).toBe(46);
});
it.each(['hindi', 'bengali'] as const)(
  'sends minimized %s clauses without raw images or credentials',
  async (name) => {
    await new ProviderPool(c).synthetic(name);
    const body = JSON.parse(String(send.mock.calls[0][1]?.body));
    const doc = syntheticCase(name).payload.document;
    expect(JSON.parse(body.messages[1].content)).toEqual({
      ...doc,
      clauses: doc.clauses.map((t, i) => [i, t]),
    });
    expect(doc.clauses.join('')).toMatch(
      name === 'hindi' ? /\p{Script=Devanagari}/u : /\p{Script=Bengali}/u,
    );
  },
);
it.each(['malformed_output', 'unsupported_evidence', 'risk_protection'])(
  'rejects %s without losing the baseline',
  async (reason) => {
    const bad =
      reason === 'malformed_output'
        ? { ...ordinary, untrusted: true }
        : reason === 'risk_protection'
          ? ordinary
          : {
              score: 65,
              classification: 'payment_fraud',
              evidence: [{ clause: 99, indicator: 'payment', points: 65 }],
              explanation: ['money_request'],
              recommendations: ['stop_payment'],
            };
    send.mockResolvedValueOnce(response(bad));
    const r = await new ProviderPool(c).synthetic(
      reason === 'risk_protection' ? 'recruitment' : 'delivery',
    );
    expect(r).toMatchObject({
      accepted: false,
      reason,
      final: reason === 'risk_protection' ? 83 : 0,
    });
  },
);
it('uses the 15-second deadline only for the isolated Cloudflare fixture', async () => {
  const timeout = vi.spyOn(AbortSignal, 'timeout');
  const p = new ProviderPool(c);
  await p.synthetic('delivery');
  expect(timeout).toHaveBeenCalledWith(15000);
  expect(timeout).not.toHaveBeenCalledWith(5000);
  expect(send.mock.calls[0][1]?.signal).toBe(timeout.mock.results[0].value);
  timeout.mockClear();
  const scorer = p['scorer']('test', ['cloudflare'], undefined);
  await scorer.score(
    syntheticCase('delivery').payload.document,
    new AbortController().signal,
    'test',
    () => true,
  );
  expect(timeout).toHaveBeenCalledWith(11000);
  expect(timeout).not.toHaveBeenCalledWith(15000);
});
it('rejects silent model substitutions, incomplete envelopes and timeouts', async () => {
  for (const reply of [
    response(ordinary, { model: 'other' }),
    response(ordinary, { choices: [] }),
    new Response('invalid'),
  ]) {
    send.mockResolvedValueOnce(reply);
    expect((await new ProviderPool(c).synthetic('delivery')).accepted).toBe(false);
  }
  send.mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'));
  expect((await new ProviderPool(c).synthetic('delivery')).reason).toBe('timeout');
});
it('retains reservations without usage, serializes competing daily reservations and resets at UTC midnight', async () => {
  const amount = reserveNeurons(syntheticCase('delivery').payload.document);
  const limited = { ...c, cloudflare: { ...cf, neurons: amount } };
  send.mockImplementation(async () => response(ordinary, { usage: undefined }));
  await Promise.all([
    new ProviderPool(limited).synthetic('delivery'),
    new ProviderPool(limited).synthetic('delivery'),
  ]);
  expect(send).toHaveBeenCalledTimes(1);
  const p = new ProviderPool(limited);
  expect((await p.health(true, true))[2]).toMatchObject({
    neurons: amount,
    used: 1,
    status: 'quota_exhausted',
  });
  await p.synthetic('delivery');
  expect(send).toHaveBeenCalledTimes(1);
  now += 12 * 3600000;
  expect((await p.synthetic('delivery')).accepted).toBe(true);
});
it('honors Retry-After, automatically recovers and limits minute traffic', async () => {
  const p = new ProviderPool(c);
  send.mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'retry-after': '90' } }));
  await p.synthetic('delivery');
  expect((await p.health(true, true))[2]).toMatchObject({
    cooldown: 90,
    status: 'rate_limited_cooldown',
  });
  now += 89000;
  await p.synthetic('delivery');
  expect(send).toHaveBeenCalledTimes(1);
  now += 2000;
  await p.synthetic('delivery');
  expect((await p.health(true, true))[2].recovered).toBe(now);
  await p.synthetic('delivery');
  await p.synthetic('delivery');
  expect(send).toHaveBeenCalledTimes(3);
});
function simulatedSettings(): Config {
  const shared = {
    daily: 40,
    rpm: 8,
    tpm: 8000,
    tpd: 200000,
    scoringUsers: ['test'],
    apiKey: 'simulated-key',
  };
  return {
    ...c,
    groq: shared,
    gemini: { ...shared, model: 'gemini-3.1-flash-lite' },
    openrouter: shared,
  };
}
it.each([
  [1000, 'cloudflare', 10500],
  [5000, 'openrouter', 2500],
  [5900, 'rules', 0],
] as const)(
  'budgets the deadline after two %i ms provider failures',
  async (delay, target, budget) => {
    let elapsed = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => elapsed);
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const p = new ProviderPool(simulatedSettings());
    const fail = async () => {
      // Includes any time spent on reservations and cleanup.
      elapsed += delay;
      throw new DOMException('timeout', 'TimeoutError');
    };
    send.mockImplementationOnce(fail).mockImplementation(async (_, options) => {
      const model = JSON.parse(String(options?.body)).model;
      elapsed += model === cloudflareModel ? 9489 : 1200;
      return response(ordinary, { model, provider: 'Decart', usage: { ...usage, cost: 0 } });
    });
    const scorer = p['scorer']('test', [...providerNames], { score: fail });
    const { payload, base, input } = syntheticCase('delivery');
    const result = scorer.score(
      payload.document,
      new AbortController().signal,
      'test',
      (v) => !!verifyScore(base, input, payload, v),
    );
    if (target === 'rules') await expect(result).rejects.toThrow();
    else await expect(result).resolves.toEqual(ordinary);
    expect(timeout.mock.calls.map(([ms]) => ms)).toEqual(
      budget ? [5000, 5000, budget] : [5000, 5000],
    );
    expect(elapsed).toBeLessThan(13000);
    const health = await p.health(true, true);
    expect(health[2].used).toBe(Number(target === 'cloudflare'));
    expect(health[3].used).toBe(Number(target === 'openrouter'));
  },
);
it('simulates four eligible providers, fallback and automatic priority restoration', async () => {
  const p = new ProviderPool(simulatedSettings());
  const calls: string[] = [];
  let ready = 'none';
  send.mockImplementation(async (_, o) => {
    const model = JSON.parse(String(o?.body)).model;
    const name =
      model === models.groq ? 'groq' : model === models.openrouter ? 'openrouter' : 'cloudflare';
    calls.push(name);
    if (name !== ready) return new Response(null, { status: 503 });
    return response(ordinary, { model, provider: 'Decart', usage: { ...usage, cost: 0 } });
  });
  // Exercise the internal chain with simulated eligibility. HTTP accounts cannot use this path.
  const scorer = p['scorer']('test', [...providerNames], {
    score: async () => {
      calls.push('gemini');
      if (ready !== 'gemini') throw Error();
      return ordinary;
    },
  });
  const { payload, base, input } = syntheticCase('delivery');
  for (const choice of ['none', 'openrouter', 'cloudflare', 'gemini', 'groq']) {
    ready = choice;
    calls.length = 0;
    // The fourth consecutive Groq 503 backs off for 80s, beyond its minute window.
    if (choice === 'groq') expect((await p.health(true, true))[0].cooldown).toBe(80);
    now += choice === 'groq' ? 81000 : 61000;
    const result = await scorer
      .score(
        payload.document,
        new AbortController().signal,
        'test',
        (v) => !!verifyScore(base, input, payload, v),
      )
      .catch(() => undefined);
    expect(calls).toEqual(
      providerNames.slice(
        0,
        choice === 'none' ? 4 : providerNames.findIndex((x) => x === choice) + 1,
      ),
    );
    expect(result).toEqual(choice === 'none' ? undefined : ordinary);
  }
});

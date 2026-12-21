import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { expect, it, vi, afterEach } from 'vitest';

import { evaluate, scanBody } from '../src/scans/engine';
import { analyzeScan } from '../src/scans/assist';
import { safeBrowsing, type Reputation } from '../src/scans/reputation';
import { recent, gate, day } from '../src/scans/providers';
import { GeminiUsage } from '../src/database';
import { recognize } from '../src/scans/ocr';
import { isolated } from './setup';
isolated();
afterEach(() => {
  vi.restoreAllMocks();
});
const signal = new AbortController().signal;
function url(text: string, provider?: Reputation, consent = true) {
  const data = scanBody.parse({
    language: 'en',
    input: { kind: 'URL', text },
    ...(consent ? { reputationConsent: 'public-domain-prefix-v1' } : {}),
  });
  return analyzeScan(
    evaluate(data, 'id', 0),
    data,
    signal,
    undefined,
    undefined,
    provider,
    'member',
  );
}
const config = { daily: 20, apiKey: 'fictional secret' };
it('sends just the prefix after separate consent, verifies the full digest and caches by prefix', async () => {
  const digest = createHash('sha256').update('example.org/').digest();
  const send = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({
      cacheDuration: '60s',
      fullHashes: [
        {
          fullHash: digest.toString('base64'),
          fullHashDetails: [{ threatType: 'SOCIAL_ENGINEERING' }],
        },
      ],
    }),
  );
  const adapter = safeBrowsing(config);
  for (const host of [
    '127.0.0.1',
    'private.internal',
    'token.example.org',
    'localhost.test',
    '192.168.1.1',
  ])
    expect((await url('https://' + host, adapter)).reputation).toBe('unknown');
  const address = 'https://example.org/private?token=hidden#secret';
  expect((await url(address, adapter, false)).score).toBe(0);
  expect(send).not.toHaveBeenCalled();
  const result = await url(address, adapter);
  expect(result).toMatchObject({ score: 80, severity: 'Critical', reputation: 'listed' });
  expect(result.evidence.reduce((n, e) => n + e.points, 0)).toBe(80);
  const repeat = await url('http://example.org/password', adapter);
  expect(repeat.evidence.reduce((n, e) => n + e.points, 0)).toBe(repeat.score);
  expect(send).toHaveBeenCalledOnce();
  expect(send.mock.calls[0][0]).toBe(
    'https://safebrowsing.googleapis.com/v5/hashes:search?alt=json&hashPrefixes=' +
      encodeURIComponent(digest.subarray(0, 4).toString('base64')),
  );
  expect(send.mock.calls[0][1]?.redirect).toBe('error');
  expect(send.mock.calls[0][1]?.headers).toMatchObject({ Accept: 'application/json' });
  expect(recent('reputation')?.state).toBe('operational');
});
it('negative, collision and unavailable results do not lower structural scores', async () => {
  const digest = createHash('sha256').update('example.org/').digest();
  digest[15] ^= 1;
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      Response.json({
        cacheDuration: '30s',
        fullHashes: [
          { fullHash: digest.toString('base64'), fullHashDetails: [{ threatType: 'MALWARE' }] },
        ],
      }),
    )
    .mockResolvedValueOnce(Response.json({ cacheDuration: '1s' }));
  const addr = 'http://example.org/login';
  const rules = await url(addr, undefined, false);
  for (let i = 0; i < 2; i++)
    expect(await url(addr, safeBrowsing(config))).toMatchObject({
      reputation: 'no_match',
      score: rules.score,
    });
  expect(send).toHaveBeenCalledTimes(2);
  expect((await url(addr)).reputation).toBe('unavailable');
});
it.each([
  [429, 'quota_exhausted'],
  [503, 'provider_unavailable'],
] as const)('cools down on %i', async (status, state) => {
  const send = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status }));
  const provider = safeBrowsing(config);
  for (let i = 0; i < 2; i++)
    expect(await url('https://example.org/', provider)).toMatchObject({
      score: 0,
      reputation: 'unavailable',
    });
  expect(send).toHaveBeenCalledOnce();
  expect(recent('reputation')?.state).toBe(state);
});
it('reputation caches empty JSON and charges only uncached attempts against quota', async () => {
  const id = 'sb:' + day.format(Date.now());
  const used = async () => (await GeminiUsage.findById(id).lean())?.used ?? 0;
  const before = await used();
  const adapter = safeBrowsing({ ...config, daily: before + 1 });
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(
      Response.json(
        { cacheDuration: '30.500s', fullHashes: [] },
        { headers: { 'Content-Type': 'application/json; charset=UTF-8' } },
      ),
    );
  for (let i = 0; i < 2; i++)
    expect((await url('https://example.org', adapter)).reputation).toBe('no_match');
  expect((await url('https://example.com', adapter)).reputation).toBe('unavailable');
  expect(recent('reputation')?.state).toBe('quota_exhausted');
  expect(await used()).toBe(before + 1);
  expect(send).toHaveBeenCalledOnce();
});
const fullHash = createHash('sha256').update('example.org/').digest('base64');
function reply(threatType: string, attributes: string[] = [], hash = fullHash) {
  return Response.json({
    cacheDuration: '10s',
    fullHashes: [{ fullHash: hash, fullHashDetails: [{ threatType, attributes }] }],
  });
}
it.each([
  [
    'protobuf',
    new Response('{"cacheDuration":"10s"}', {
      headers: { 'Content-Type': 'application/x-protobuf' },
    }),
  ],
  ['broken JSON', new Response('{', { headers: { 'Content-Type': 'application/json' } })],
  [
    'oversized',
    new Response(' '.repeat(65536) + '{"cacheDuration":"1s"}', {
      headers: { 'Content-Type': 'application/json' },
    }),
  ],
  ['missing duration', Response.json({})],
  ['invalid duration', Response.json({ cacheDuration: '315576000001s' })],
  ['unexpected field', Response.json({ cacheDuration: '1s', fullHash: [] })],
  ['short hash', reply('MALWARE', [], Buffer.alloc(31).toString('base64'))],
  ['wrong prefix', reply('MALWARE', [], Buffer.alloc(32).toString('base64'))],
  ['bad metadata', reply('MALWARE', [''])],
  ['empty threat', reply('')],
] as const)('reputation rejects %s without clearing structural risk', async (_, response) => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
  const address = 'http://example.org/login';
  const rules = await url(address, undefined, false);
  expect(await url(address, safeBrowsing(config))).toMatchObject({
    score: rules.score,
    reputation: 'unavailable',
  });
});
it.each([reply('MALWARE', ['CANARY']), reply('FUTURE_THREAT')])(
  'reputation preserves unknown for non-enforceable details %#',
  async (response) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
    expect((await url('https://example.org', safeBrowsing(config))).reputation).toBe('unknown');
  },
);
it('enforces process and member budgets', async () => {
  const run = gate('ai', 6);
  for (let i = 0; i < 5; i++) await run('a', signal, async () => 1);
  await expect(run('a', signal, async () => 1)).rejects.toThrow('busy');
  await run('b', signal, async () => 1);
  await expect(run('c', signal, async () => 1)).rejects.toThrow('busy');
});
it.each([
  ['Please enclose your authentication information in your response.', 65],
  ['Include your password in the reply.', 65],
  ['The institute does not request bank details during recruitment.', 0],
  ['We do not need an OTP. Include your password in the reply.', 65],
  ['The message will include a password reset link.', 0],
  ['No additional payment is required.', 0],
  ['Never attach your OTP in a reply.', 0],
  ['Do not include a password in any response.', 0],
  ['कृपया attach your OTP here.', 65],
] as const)('checks credential requests and local negations %s', (text, score) => {
  expect(evaluate({ language: 'en', input: { kind: 'Message', text } }, 'id', 0).score).toBe(score);
});
it('retains a separate payment demand after a benign statement', () => {
  const check = (text: string) =>
    evaluate({ language: 'en', input: { kind: 'Message', text } }, 'id', 0);
  const demand = 'Pay a processing fee to release the prize.';
  const combined = check('No extra fee is needed. ' + demand);
  expect(combined.score).toBeGreaterThanOrEqual(60);
  expect(combined.score).toBe(check(demand).score);
});
it('keeps independently supported evidence from reviewed text and rejects contradictory categories', async () => {
  const data = scanBody.parse({
    input: {
      kind: 'Screenshot',
      reviewed: true,
      text: 'Training starts Monday. Wire the processing fee to secure your seat.',
    },
    language: 'hi',
    contextConsent: 'minimized-text-v1',
  });
  const base = evaluate(data, 'id', 0);
  const demand = { indicator: 'payment', severity: 'strong', finding: 'demand', clause: 1 };
  const review = vi.fn(async () => ({
    classification: 'suspicious',
    observations: [{ ...demand, indicator: 'earnings' }, demand, demand],
  }));
  const result = await analyzeScan(base, data, signal, undefined, { review });
  expect(result).toMatchObject({ method: 'hybrid', score: 65 });
  expect(result.evidence).toHaveLength(1);
  expect(result.evidence[0].match).toBe('Wire');
  expect((await analyzeScan(base, data, signal)).score).toBe(base.score);
});
it.each([
  'घर बैठे नौकरी के लिए पहले पंजीकरण शुल्क भेजें।',
  'আপনি লটারি জিতেছেন। পুরস্কার পেতে প্রসেসিং ফি পাঠান।',
])('isolates the supported fee observation in %s', async (text) => {
  const data = scanBody.parse({
    input: { kind: 'Message', text },
    language: 'bn',
    contextConsent: 'minimized-text-v1',
  });
  const demand = { finding: 'demand', severity: 'strong' };
  const hindi = text.startsWith('घर');
  const result = await analyzeScan(evaluate(data, 'id', 0), data, signal, undefined, {
    review: async () => ({
      classification: 'suspicious',
      observations: [
        { ...demand, indicator: hindi ? 'earnings' : 'prize', clause: 0 },
        { ...demand, indicator: 'payment', clause: hindi ? 0 : 1 },
      ],
    }),
  });
  expect(result.method).toBe('hybrid');
  expect(result.score).toBeGreaterThanOrEqual(60);
});
it('handles dense long recruitment and banking text in order without overlap', async () => {
  const lines = Array.from(
    { length: 64 },
    (_, i) => 'Reference ' + (101 + i) + ' Campus recruitment application',
  );
  lines[63] = 'Reference 164 Include your password in the reply';
  const file = await sharp({ text: { text: lines.join('\n'), font: 'Arial 32', spacing: 12 } })
    .extend({ top: 25, left: 25, right: 25, bottom: 25, background: 'white' })
    .flatten({ background: 'white' })
    .png()
    .toBuffer();
  const start = Date.now();
  const out = await recognize(file, 'en', signal);
  const refs = Array.from(out.text.matchAll(/\b1\d\d\b/g), (m) => Number(m[0]));
  process.stdout.write(
    JSON.stringify({
      lines: refs.length,
      head: out.text.slice(0, 70),
      confidence: out.confidence,
      ms: Date.now() - start,
      tail: out.text.slice(-65),
    }) + '\n',
  );
  expect(refs).toEqual(lines.map((_, i) => 101 + i));
  expect(
    evaluate(
      { language: 'en', input: { kind: 'Screenshot', text: out.text, reviewed: true } },
      'id',
      0,
    ).score,
  ).toBeGreaterThanOrEqual(60);
}, 30000);

it('rejects a mismatched bank details category while accepting a supported duplicate receipt only once', async () => {
  const check = async (text: string, clauses: number[], finding: string) => {
    const data = scanBody.parse({
      language: 'en',
      input: { kind: 'Message', text },
      contextConsent: 'minimized-text-v1',
    });
    return analyzeScan(evaluate(data, 'id', 0), data, signal, undefined, {
      review: async () => ({
        classification: 'ordinary',
        observations: clauses.map((clause) => ({
          clause,
          finding,
          severity: 'none',
          indicator: 'payment',
        })),
      }),
    });
  };
  expect(
    (await check('The institute does not request bank details during recruitment.', [0], 'negated'))
      .ai.status,
  ).toBe('invalid_response');
  expect(await check('Payment received. আপনার আবেদন জমা হয়েছে।', [0, 1], 'receipt')).toMatchObject({
    score: 0,
    method: 'hybrid',
  });
});
it('keeps an unresolved or expired lookup out of the score', async () => {
  const controller = new AbortController();
  const data = scanBody.parse({
    language: 'en',
    input: { kind: 'URL', text: 'https://example.org' },
    reputationConsent: 'public-domain-prefix-v1',
  });
  const task = analyzeScan(evaluate(data, 'id', 0), data, controller.signal, undefined, undefined, {
    lookup: () => new Promise(() => {}),
  });
  controller.abort();
  expect(await task).toMatchObject({ score: 0, reputation: 'unavailable' });
});

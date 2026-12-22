import { scoringRequest, type ScoringDocument } from './scoring';
import { failure, ProviderFailure } from './providers';
import { cloudflareModel } from '../config';
import { approvedSample } from './cloudflare';
export const models = {
  groq: 'openai/gpt-oss-120b',
  openrouter: 'z-ai/glm-5.3:free',
  cloudflare: cloudflareModel,
} as const;
type Name = keyof typeof models;
const endpoints = {
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};
const completionCap = 1400;
// Provider grammar constrains shapes. Local Zod validation also enforces ranges.
const schema: unknown = JSON.parse(
  JSON.stringify(scoringRequest.schema, (k, v: unknown) =>
    ['$schema', 'minimum', 'maximum', 'minItems', 'maxItems'].includes(k) ? undefined : v,
  ),
);
function body(name: Name, doc: ScoringDocument) {
  return JSON.stringify({
    model: models[name],
    stream: false,
    temperature: 0,
    messages: [
      { role: 'system', content: scoringRequest.systemInstruction.parts[0].text },
      {
        role: 'user',
        content: JSON.stringify({
          ...doc,
          // Keep every explicit citation index, including withheld clauses.
          clauses: doc.clauses.map((text, index) => [index, text]),
        }),
      },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'assessment', strict: true, schema },
    },
    ...(name === 'groq'
      ? { max_completion_tokens: completionCap, reasoning_effort: 'low', include_reasoning: false }
      : name === 'cloudflare'
        ? { max_tokens: completionCap }
        : {
            max_tokens: completionCap,
            provider: {
              only: ['decart/fp4'],
              allow_fallbacks: false,
              require_parameters: true,
              zdr: true,
              data_collection: 'deny',
              max_price: { prompt: 0, completion: 0, request: 0 },
            },
          }),
  });
}
export function estimate(name: Name, doc: ScoringDocument) {
  return Buffer.byteLength(body(name, doc)) + completionCap + 256;
}
// GPT-OSS-120B pricing per million input/output tokens. Round each request up.
export function neurons(input: number, output: number) {
  return Math.ceil((input * 31818 + output * 68182) / 1_000_000);
}
export function reserveNeurons(doc: ScoringDocument) {
  return neurons(estimate('cloudflare', doc) - completionCap, completionCap);
}
export function resetDelay(headers: Headers, now = Date.now()) {
  const retry = headers.get('retry-after');
  const epoch = Number(headers.get('x-ratelimit-reset'));
  const delay = retry
    ? Number.isFinite(Number(retry))
      ? Number(retry) * 1000
      : Date.parse(retry) - now
    : 0;
  const windows = ['requests', 'tokens'].map((k) => {
    if (headers.get('x-ratelimit-remaining-' + k) !== '0') return 0;
    const v = headers.get('x-ratelimit-reset-' + k) ?? '';
    return [...v.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/g)].reduce(
      (sum, m) =>
        sum + Number(m[1]) * ({ ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2]] ?? 0),
      0,
    );
  });
  // A reset timestamp alone does not mean the provider has run out of quota.
  const remaining = headers.get('x-ratelimit-remaining');
  return Math.ceil(
    Math.max(
      0,
      Number.isFinite(delay) ? delay : 0,
      (!remaining || remaining === '0') && Number.isFinite(epoch)
        ? (epoch < 1e12 ? epoch * 1000 : epoch) - now
        : 0,
      ...windows,
    ),
  );
}
export type Receipt = {
  http: number;
  delay: number;
  left: number | null;
  tokensLeft: number | null;
  limit: number | null;
  tpm: number | null;
  tokens?: number;
  free?: boolean;
  sharedCapacity?: boolean;
  neurons?: number;
  inputTokens?: number;
  outputTokens?: number;
};
async function readEnvelope(body: ReadableStream<Uint8Array>, cap: number) {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > cap) throw new ProviderFailure('invalid_response');
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString());
  } finally {
    await reader.cancel().catch(() => {});
  }
}
export async function chat(
  name: Name,
  key: string,
  doc: ScoringDocument,
  signal: AbortSignal,
  observe: (r: Receipt) => void,
  accountId?: string,
) {
  if (
    name === 'cloudflare' &&
    (!accountId || !/^[a-f0-9]{32}$/i.test(accountId) || !approvedSample(doc))
  )
    throw new ProviderFailure('unavailable');
  const endpoint =
    name === 'cloudflare'
      ? `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`
      : endpoints[name];
  const r = await fetch(endpoint, {
    signal,
    redirect: 'error',
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: body(name, doc),
  });
  const n = (key: string) => {
    const value = r.headers.get('x-ratelimit-' + key);
    return value && /^\d+$/.test(value) ? Number(value) : null;
  };
  const receipt: Receipt = {
    http: r.status,
    delay: resetDelay(r.headers),
    left: n('remaining-requests'),
    tokensLeft: n('remaining-tokens'),
    limit: n('limit-requests'),
    tpm: n('limit-tokens'),
  };
  observe(receipt);
  if (!r.ok || !r.body) {
    if (name === 'openrouter' && r.status === 429 && r.body) {
      // Only retain the known limit category, never error text or provider headers.
      const envelope = await readEnvelope(r.body, 8192).catch(() => null);
      receipt.sharedCapacity =
        envelope?.error?.metadata?.limit_source === 'upstream_provider_shared_pool';
      if (receipt.sharedCapacity) receipt.delay = Math.max(receipt.delay, 60000);
    } else await r.body?.cancel();
    throw failure(r.status);
  }
  try {
    if (
      name === 'cloudflare' &&
      !/^application\/json(?:\s*;|$)/i.test(r.headers.get('content-type') ?? '')
    )
      throw Error();
    const reply = await readEnvelope(r.body, 32768);
    if (Number.isSafeInteger(reply.usage?.total_tokens) && reply.usage.total_tokens > 0)
      receipt.tokens = reply.usage.total_tokens;
    if (name === 'cloudflare') {
      if (reply.error || reply.model !== cloudflareModel) throw Error();
      const input = reply.usage?.prompt_tokens,
        output = reply.usage?.completion_tokens;
      if (
        Number.isSafeInteger(input) &&
        input > 0 &&
        Number.isSafeInteger(output) &&
        output > 0 &&
        input + output === receipt.tokens &&
        input + output <= 128000
      ) {
        receipt.inputTokens = input;
        receipt.outputTokens = output;
        receipt.neurons = neurons(input, output);
      }
    } else if (name === 'openrouter') {
      receipt.free = reply.usage?.cost === 0;
      if (
        !receipt.free ||
        reply.provider !== 'Decart' ||
        ![models.openrouter, models.openrouter.replace(':free', '')].includes(reply.model)
      )
        throw Error();
    } else if (reply.model !== models.groq) throw Error();
    const c = reply.choices[0];
    if (
      reply.choices.length !== 1 ||
      c.finish_reason !== 'stop' ||
      c.message.tool_calls?.length ||
      typeof c.message.content !== 'string'
    )
      throw Error();
    return JSON.parse(c.message.content);
  } catch {
    throw new ProviderFailure('invalid_response');
  }
}

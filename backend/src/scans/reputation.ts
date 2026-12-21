import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { Config } from '../config';
import { day, failure, gate, reserve } from './providers';

export type Verdict = 'listed' | 'no_match' | 'unknown' | 'unavailable';
export interface Reputation {
  lookup(host: string, signal: AbortSignal, user?: string): Promise<Verdict>;
}
// Only a public-looking two-label DNS root is eligible. No tenant subdomains,
// paths, query, credentials, ports, private addresses or submitted URLs leave here.
export function eligibleRoot(host: string) {
  return (
    /^[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z]{2,24}$/.test(host) &&
    !host.startsWith('xn--') &&
    !/\.(?:internal|private|invalid|local|example|home|lan|test|localhost|corp|intranet|arpa|onion|alt|localdomain)$/.test(
      host,
    )
  );
}
const enumName = z.string().regex(/^[A-Z][A-Z0-9_]*$/);
const payload = z.strictObject({
  cacheDuration: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,9})?s$/)
    .refine((value) => Number(value.slice(0, -1)) <= 315576000000),
  fullHashes: z
    .array(
      z.strictObject({
        fullHash: z.string().length(44),
        fullHashDetails: z
          .array(
            z.strictObject({ threatType: enumName, attributes: z.array(enumName).default([]) }),
          )
          .min(1),
      }),
    )
    .default([]),
});
type Reply = z.infer<typeof payload>;
async function decode(response: Response, prefix: string) {
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    throw failure(response.status);
  }
  const type = response.headers.get('content-type')?.trim() ?? '';
  if (!/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(type)) {
    await response.body.cancel();
    throw Error();
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const item = await reader.read();
    if (item.done) break;
    bytes += item.value.length;
    if (bytes > 65536) {
      await reader.cancel();
      throw Error();
    }
    chunks.push(item.value);
  }
  const json = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
  const parsed = payload.parse(JSON.parse(json));
  for (const h of parsed.fullHashes) {
    const value = Buffer.from(h.fullHash, 'base64');
    if (
      value.length !== 32 ||
      value.toString('base64') !== h.fullHash ||
      value.subarray(0, 4).toString('base64') !== prefix
    )
      throw Error();
  }
  return parsed;
}
export function safeBrowsing(config: NonNullable<Config['safeBrowsing']>): Reputation {
  const run = gate('reputation', 15);
  const cache = new Map<string, { until: number; reply: Reply }>();
  return {
    async lookup(host, signal, user = 'anonymous') {
      if (!eligibleRoot(host)) return 'unknown';
      const hash = createHash('sha256')
        .update(host + '/')
        .digest();
      const prefix = hash.subarray(0, 4).toString('base64');
      const cached = cache.get(prefix);
      const reply =
        cached && cached.until > Date.now()
          ? cached.reply
          : await run(user, signal, async () => {
              await reserve('sb:' + day.format(Date.now()), config.daily);
              signal.throwIfAborted();
              const response = await fetch(
                'https://safebrowsing.googleapis.com/v5/hashes:search?alt=json&hashPrefixes=' +
                  encodeURIComponent(prefix),
                {
                  headers: { 'x-goog-api-key': config.apiKey, Accept: 'application/json' },
                  signal,
                  redirect: 'error',
                },
              );
              const data = await decode(response, prefix);
              const until = Date.now() + Number(data.cacheDuration.slice(0, -1)) * 1000;
              for (const [key, entry] of cache) if (entry.until <= Date.now()) cache.delete(key);
              if (cache.size < 500) cache.set(prefix, { until, reply: data });
              return data;
            });
      const matches = reply.fullHashes.filter((h) => h.fullHash === hash.toString('base64'));
      if (!matches.length) return 'no_match';
      return matches.some((h) =>
        h.fullHashDetails.some(
          (d) =>
            !d.attributes.length &&
            ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE'].includes(d.threatType),
        ),
      )
        ? 'listed'
        : 'unknown';
    },
  };
}

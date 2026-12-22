import { createHmac } from 'node:crypto';
import { providerNames, type Config } from '../config';
import { GeminiUsage } from '../database';
import { chat, estimate, type Receipt } from './chat';
import { day, ProviderFailure, record, reserve } from './providers';
import type { Scorer, Rejection } from './scoring';

type Name = (typeof providerNames)[number];
type Slot = {
  active: number;
  until: number;
  failures: number;
  probing: boolean;
  lastSuccess?: number;
  recovered?: number;
  error?: string;
  outcome?: 'connected_response_rejected' | 'rate_limited';
  latency?: number;
  quotaDay?: string;
  minuteLimited?: boolean;
  window: { at: number; tokens: number }[];
};
function slot(): Slot {
  return { active: 0, until: 0, failures: 0, probing: false, window: [] };
}
function dayId(name: Name, now: number) {
  return name === 'gemini'
    ? day.format(now)
    : name + ':' + new Date(now).toISOString().slice(0, 10);
}
function limits(c: Config, name: Name) {
  if (name === 'gemini') return { daily: c.gemini?.daily ?? 20, rpm: 10, tpm: 250000, tpd: 0 };
  return c[name];
}
const userId = (key: string, user: string) =>
  'scan:' + day.format(Date.now()) + ':' + createHmac('sha256', key).update(user).digest('hex');
// One transaction per chat attempt. Reserve a conservative token allowance
// before network I/O. Failures without usage retain the full reservation.
async function reserveChat(id: string, daily: number, tpd: number, tokens: number) {
  try {
    await GeminiUsage.db.transaction(
      async (session) => {
        for (const [key, amount, max] of [
          [id, 1, daily],
          [id + ':tokens', tokens, tpd],
        ] as const) {
          const result = await GeminiUsage.updateOne(
            { _id: key, used: { $lte: max - amount } },
            {
              $inc: { used: amount },
              $setOnInsert: { expiresAt: new Date(Date.now() + 172800000) },
            },
            { session, upsert: true, maxTimeMS: 1200 },
          );
          if (!result.modifiedCount && !result.upsertedCount)
            throw new ProviderFailure('quota_exhausted');
        }
      },
      { writeConcern: { w: 'majority' }, maxCommitTimeMS: 1500 },
    );
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw new ProviderFailure('quota_exhausted');
    throw e;
  }
}
async function bounded<T>(signal: AbortSignal, work: () => Promise<T>) {
  signal.throwIfAborted();
  let abort = () => {};
  const timeout = new Promise<never>((_, reject) => {
    abort = () => reject(new ProviderFailure('timeout'));
    signal.addEventListener('abort', abort, { once: true });
  });
  try {
    return await Promise.race([work(), timeout]);
  } finally {
    signal.removeEventListener('abort', abort);
  }
}
const pools = new WeakMap<Config, ProviderPool>();
export function pool(c: Config) {
  let p = pools.get(c);
  if (!p) {
    p = new ProviderPool(c);
    pools.set(c, p);
  }
  return p;
}
export class ProviderPool {
  private slots = { gemini: slot(), groq: slot(), openrouter: slot() };
  constructor(private readonly c: Config) {}
  reserveScan(user: string) {
    return reserve(userId(this.c.key, user), 30);
  }
  forUser(
    user: string,
    verified: boolean,
    gemini: Scorer | undefined,
    legacy = false,
    groqPilot = false,
  ): Scorer | undefined {
    const order = (this.c.providerOrder ?? providerNames).filter(
      (name) =>
        (verified || (groqPilot && name === 'groq')) &&
        (!legacy || name === 'gemini') &&
        this.c[name]?.scoringUsers?.includes(user) &&
        (name !== 'gemini' || gemini),
    );
    if (!order.length) return;
    return {
      score: async (doc, signal, id, accept) => {
        if (user !== id || !accept) throw new ProviderFailure('unavailable');
        let charged = false;
        for (const name of order) {
          signal.throwIfAborted();
          const s = this.slots[name],
            limit = limits(this.c, name)!,
            now = Date.now(),
            dailyId = dayId(name, now);
          const tokens =
            name === 'gemini' ? Buffer.byteLength(JSON.stringify(doc)) + 5000 : estimate(name, doc);
          s.window = s.window.filter((x) => now - x.at < 60000);
          if (
            s.until > now ||
            s.probing ||
            s.active >= 2 ||
            s.quotaDay === dailyId ||
            tokens > limit.tpm ||
            (limit.tpd && tokens > limit.tpd)
          )
            continue;
          if (
            s.window.length >= limit.rpm ||
            s.window.reduce((sum, v) => sum + v.tokens, 0) + tokens > limit.tpm
          ) {
            s.minuteLimited = true;
            continue;
          }
          const recovering = !!(s.failures || s.quotaDay || s.until || s.minuteLimited);
          if (recovering && s.active) continue;
          s.probing = recovering;
          s.active++;
          const entry = { at: now, tokens };
          s.window.push(entry);
          const attempt = AbortSignal.any([signal, AbortSignal.timeout(5000)]);
          let receipt: Receipt | undefined;
          let rejection: Rejection | undefined;
          try {
            if (!charged) {
              try {
                await this.reserveScan(user);
                charged = true;
              } catch {
                s.window = s.window.filter((x) => x !== entry);
                break;
              }
            }
            attempt.throwIfAborted();
            if (name !== 'gemini') {
              await reserveChat(dailyId, limit.daily, limit.tpd, tokens);
            }
            const observe = (r: Receipt) => {
              receipt = r;
            };
            const raw = await bounded(attempt, () =>
              name === 'gemini'
                ? gemini!.score(doc, attempt, user, undefined, observe)
                : chat(name, this.c[name]!.apiKey, doc, attempt, observe),
            );
            attempt.throwIfAborted();
            if (
              !accept(raw, (reason) => {
                rejection = reason;
              })
            )
              throw new ProviderFailure('invalid_response');
            s.lastSuccess = Date.now();
            s.outcome = undefined;
            if (recovering) {
              s.recovered = s.lastSuccess;
              s.minuteLimited = false;
            }
            if (s.until <= now) {
              s.failures = 0;
              s.until = 0;
              s.quotaDay = undefined;
              s.error = undefined;
            }
            record('ai', 'operational', now);
            return raw;
          } catch (e) {
            if (signal.aborted) throw e;
            const state =
              attempt.aborted || (e instanceof DOMException && e.name === 'TimeoutError')
                ? 'timeout'
                : e instanceof ProviderFailure
                  ? e.category
                  : 'unavailable';
            if (state === 'quota_exhausted' && !receipt && !attempt.aborted) s.quotaDay = dailyId;
            else if (state !== 'busy') {
              s.failures++;
              const backoff =
                state === 'authentication' ? 300000 : state === 'quota_exhausted' ? 60000 : 10000;
              s.until = Math.max(
                s.until,
                Date.now() +
                  Math.max(
                    receipt?.delay ?? 0,
                    receipt?.delay && s.failures === 1
                      ? 1000
                      : Math.min(backoff * 2 ** Math.min(5, s.failures - 1), 600000),
                  ),
              );
            }
            s.error = state === 'invalid_response' ? (rejection ?? 'malformed_output') : state;
            s.outcome =
              receipt?.http === 429
                ? 'rate_limited'
                : state === 'invalid_response' &&
                    receipt &&
                    receipt.http >= 200 &&
                    receipt.http < 300
                  ? 'connected_response_rejected'
                  : undefined;
            record('ai', state, now);
          } finally {
            s.latency = Date.now() - now;
            s.probing = false;
            s.active--;
            if (receipt?.delay) s.until = Math.max(s.until, Date.now() + receipt.delay);
            if (
              receipt &&
              !receipt.delay &&
              (receipt.left === 0 || (receipt.tokensLeft !== null && receipt.tokensLeft < tokens))
            )
              s.until = Math.max(s.until, Date.now() + 60000);
            if (name !== 'gemini' && receipt?.tokens && receipt.tokens < tokens) {
              entry.tokens = receipt.tokens;
              await GeminiUsage.updateOne(
                { _id: dailyId + ':tokens', used: { $gte: tokens } },
                { $inc: { used: receipt.tokens - tokens } },
                { maxTimeMS: 500 },
              ).catch(() => {});
            }
          }
        }
        throw new ProviderFailure('unavailable');
      },
    };
  }
  async health(enabled: boolean, database: boolean) {
    const now = Date.now(),
      ids = providerNames.map((n) => dayId(n, now));
    const rows = database
      ? await GeminiUsage.find({ _id: { $in: ids.flatMap((id) => [id, id + ':tokens']) } })
          .select('used')
          .maxTimeMS(1200)
          .lean()
          .catch(() => null)
      : null;
    const used = (id: string) => (rows ? (rows.find((r) => r._id === id)?.used ?? 0) : null);
    return providerNames.map((name, i) => {
      const s = this.slots[name],
        limit = limits(this.c, name),
        count = used(ids[i]),
        tokens = used(ids[i] + ':tokens');
      const window = s.window.filter((x) => now - x.at < 60000);
      const status = !this.c[name]
        ? 'unconfigured'
        : !enabled || !this.c[name]?.scoringUsers?.length
          ? 'disabled'
          : count === null || !limit
            ? 'unavailable'
            : count >= limit.daily ||
                s.quotaDay === ids[i] ||
                (limit.tpd && tokens !== null && tokens >= limit.tpd)
              ? 'quota_exhausted'
              : s.until > now
                ? 'cooldown'
                : s.probing ||
                    s.active >= 2 ||
                    window.length >= limit.rpm ||
                    window.reduce((n, v) => n + v.tokens, 0) >= limit.tpm
                  ? 'busy'
                  : s.failures || !s.lastSuccess || now - s.lastSuccess > 300000
                    ? 'configured_unprobed'
                    : 'operational';
      return {
        name,
        status:
          s.outcome && (status === 'cooldown' || status === 'configured_unprobed')
            ? status === 'cooldown'
              ? s.outcome + '_cooldown'
              : 'last_' + s.outcome + '_awaiting_check'
            : status,
        used: count,
        limit: limit?.daily ?? 0,
        tokens: limit?.tpd ? tokens : null,
        minute: window.length,
        minuteTokens: window.reduce((n, v) => n + v.tokens, 0),
        rpm: limit?.rpm ?? 0,
        tpm: limit?.tpm ?? 0,
        tpd: limit?.tpd ?? 0,
        cooldown: Math.max(0, Math.ceil((s.until - now) / 1000)),
        lastSuccess: s.lastSuccess ?? null,
        latency: s.latency ?? null,
        error: s.error ?? null,
        recovered: s.recovered ?? null,
      };
    });
  }
}

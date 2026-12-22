import { GeminiUsage } from '../database';
export const scoringDeadlineMs = 13_000;
type Service = 'ai' | 'ocr' | 'reputation' | 'scoring';
type State =
  | 'assessment_accepted'
  | 'rules_fallback'
  | 'operational'
  | 'unavailable'
  | 'provider_unavailable'
  | 'timeout'
  | 'quota_exhausted'
  | 'invalid_response'
  | 'busy'
  | 'authentication'
  | 'resource';
type Observation = { state: State; latencyMs: number; at: number };
const latest = new Map<Service, Observation>();
export function record(service: Service, state: State, start: number) {
  latest.set(service, { state, latencyMs: Math.max(0, Date.now() - start), at: Date.now() });
}
export function recent(service: Service) {
  const value = latest.get(service);
  return value && Date.now() - value.at < 300000 ? value : undefined;
}
export class ProviderFailure extends Error {
  constructor(
    readonly category: State,
    readonly retryMs = 0,
  ) {
    super(category);
  }
}
export const day = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export async function reserve(id: string, cap: number) {
  try {
    const r = await GeminiUsage.updateOne(
      { _id: id, used: { $lt: cap } },
      { $inc: { used: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + 48 * 3600000) } },
      { upsert: true, writeConcern: { w: 'majority' }, maxTimeMS: 1500 },
    );
    if (!r.acknowledged || !(r.modifiedCount || r.upsertedCount)) throw Error();
  } catch (error) {
    throw new ProviderFailure(
      (error as { code?: number })?.code === 11000 ? 'quota_exhausted' : 'unavailable',
    );
  }
}
export function failure(status: number, retryMs = 0) {
  return new ProviderFailure(
    status >= 500
      ? 'provider_unavailable'
      : status === 429
        ? 'quota_exhausted'
        : [401, 403].includes(status)
          ? 'authentication'
          : 'unavailable',
    retryMs,
  );
}
// One instance per configured adapter. Shared daily limits are reserved in Mongo.
export function gate(service: 'ai' | 'reputation', rpm: number) {
  let active = 0,
    blocked = 0;
  let history: { at: number; user: string }[] = [];
  return async function run<T>(user: string, signal: AbortSignal, work: () => Promise<T>) {
    const start = Date.now();
    history = history.filter((h) => start - h.at < 60000);
    signal.throwIfAborted();
    if (history.length && day.format(history[history.length - 1].at) !== day.format(start))
      blocked = 0;
    if (start < blocked) throw new ProviderFailure('unavailable');
    if (
      active >= 2 ||
      history.length >= rpm ||
      history.filter((h) => h.user === user).length >= 5
    ) {
      record(service, 'busy', start);
      throw new ProviderFailure('busy');
    }
    history.push({ at: start, user });
    active++;
    try {
      const value = await work();
      signal.throwIfAborted();
      record(service, value == null ? 'invalid_response' : 'operational', start);
      return value;
    } catch (error) {
      const state = signal.aborted
        ? 'timeout'
        : error instanceof ProviderFailure
          ? error.category
          : 'unavailable';
      record(service, state, start);
      const delay = error instanceof ProviderFailure ? error.retryMs : 0;
      blocked = Math.max(
        blocked,
        Date.now() +
          (delay || (state === 'quota_exhausted' || state === 'authentication' ? 60000 : 10000)),
      );
      throw error;
    } finally {
      active--;
    }
  };
}

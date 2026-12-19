import { z } from 'zod';
import { createHttpClient, ApiError } from './http';
import type { IdentityService } from './contracts';
import { defaults } from '../pages/member/model';
export const str = z.string(),
  num = z.number(),
  bool = z.boolean(),
  id = str.regex(/^[\w-]+$/);
export const page = <T extends z.ZodType>(item: T) =>
  z.object({ page: num, pageSize: num, total: num, items: z.array(item) });
export const notices = page(z.object({ id, title: str, kind: str, time: str, unread: bool }));
export const profile = z.object({ name: str, email: str, first: str, last: str, phone: str });
export const prefs = z.object({
  ...(Object.fromEntries(
    Object.entries(defaults).map(([key, v]) => [
      key,
      Array.isArray(v) ? bool.array() : typeof v === 'boolean' ? bool : str,
    ]),
  ) as unknown as { [K in keyof typeof defaults]: z.ZodType<(typeof defaults)[K]> }),
  siteLanguage: z.enum(['en', 'hi', 'bn']),
  supportEmail: bool,
});
const session = z.discriminatedUnion('stage', [
  z.object({ stage: z.literal('guest') }),
  z.object({ stage: z.literal('challenge'), csrfToken: str }),
  z.object({
    stage: z.literal('active'),
    csrfToken: str,
    id,
    email: str,
    role: z.enum(['user', 'admin']),
    until: num,
    duration: num,
    twoFactorEnabled: bool,
    verified: bool.optional(),
  }),
]);
export type Current = z.infer<typeof session>;
let csrf = '';
const request = createHttpClient(window.location.origin + '/api/v1', async (url, init) => {
  const headers = new Headers(init.headers);
  if (csrf && init.method !== 'GET') headers.set('X-CSRF-Token', csrf);
  const response = await fetch(url, { ...init, headers });
  if (response.status === 401 && csrf) {
    const body = await response
      .clone()
      .json()
      .catch(() => null);
    if (body?.code === 'unauthorized' || body?.error === 'unauthorized')
      location.replace('/session-expired');
  }
  return response;
});
export type Query = Record<string, string | number | boolean>;
export function get<T>(
  path: string,
  schema: z.ZodType<T>,
  query?: Query,
  signal?: AbortSignal,
  text = false,
) {
  // The initial read may wake a sleeping service. Never replay a write.
  return request(path, {
    decode: (v) => schema.parse(v),
    query,
    signal,
    text,
    ...(path === 'auth/current' ? { timeoutMs: 90000 } : {}),
  });
}
export function exportHistory(body: unknown) {
  return request('history/export', {
    method: 'POST',
    body: z.json().parse(body),
    text: true,
    decode: (v) => str.parse(v),
  });
}
export function change(
  path: string,
  body: unknown = {},
  method: 'POST' | 'PATCH' | 'DELETE' = 'POST',
  signal?: AbortSignal,
) {
  return request(path, {
    method,
    body: body instanceof FormData ? body : z.json().parse(body),
    decode: (v) => v,
    signal,
    timeoutMs: path === 'scans/ocr' ? 60000 : 20000,
  });
}
async function identify(value: Promise<unknown>) {
  const result = session.parse(await value);
  csrf = result.stage === 'guest' ? '' : result.csrfToken;
  return result;
}
export function registerMember(body: {
  email: string;
  password: string;
  confirmPassword: string;
  name: string;
  acceptedTerms: boolean;
}) {
  return identify(change('auth/register', body));
}
export const identity = {
  current: (_: void, signal?: AbortSignal) => identify(get('auth/current', session, {}, signal)),
  login: (body: Parameters<IdentityService['login']>[0]) => identify(change('auth/login', body)),
  logout: async () => {
    await change('auth/logout');
    csrf = '';
  },
  extend: () => identify(change('auth/extend')),
  sessions: () =>
    get('auth/sessions', z.array(z.object({ id, current: bool, device: str, lastActive: num }))),
  revoke: async ({ sessionId }: { sessionId: string }) => {
    await change('auth/sessions/' + id.parse(sessionId), {}, 'DELETE');
  },
} satisfies Pick<
  IdentityService,
  'login' | 'logout' | 'current' | 'extend' | 'sessions' | 'revoke'
>;
export function failure(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'Check your email and password or authentication code.';
    if (e.status === 403) return 'Access restricted. Check permissions or refresh your session.';
    if (e.status === 429) return 'Too many requests. Wait before retrying.';
    if (e.status === 404) return 'This item is no longer available.';
    if (e.status === 409)
      return 'The record changed or already exists. Refresh and check before retrying.';
    if (e.status === 413 || e.status === 415) return 'Choose a valid PNG or JPEG up to 4 MiB.';
    if (e.code === 'validation') return 'Check your input and try again.';
    if (e.code === 'cancelled') return 'Cancelled. Check for saved changes before retrying.';
  }
  return 'Service unavailable. Check your connection and retry.';
}
export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], {
      type: name.endsWith('.csv') ? 'text/csv' : 'application/json',
    }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

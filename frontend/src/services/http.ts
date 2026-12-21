// Future adapters supply both the transport and a response validator. No default network binding.
type Transport = (url: string, init: RequestInit) => Promise<Response>;
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type Options<T> = {
  query?: Record<string, string | number | boolean>;
  signal?: AbortSignal;
  timeoutMs?: number;
  text?: boolean;
  decode: (value: unknown) => T;
} & (
  | { method?: 'GET'; body?: never }
  | { method: 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: Json | FormData }
);

type Failure =
  | 'ocrLength'
  | 'ocrResource'
  | 'ocrSize'
  | 'configuration'
  | 'cancelled'
  | 'timeout'
  | 'network'
  | 'offline'
  | 'invalidResponse'
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'rateLimit'
  | 'server'
  | 'http';

export class ApiError extends Error {
  readonly code: Failure;
  readonly status?: number;
  readonly fields?: Record<string, string[]>;
  readonly retryAfterSeconds?: number;
  constructor(
    code: Failure,
    status?: number,
    fields?: Record<string, string[]>,
    retryAfterSeconds?: number,
  ) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fields = fields;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function failure(response: Response, path: string) {
  const { status } = response;
  if (path === 'scans/ocr' && status === 503) {
    const data: unknown = await response.json().catch(() => null);
    if (data && typeof data === 'object' && 'code' in data && data.code === 'ocr_failed_resource')
      return new ApiError('ocrResource', status);
  }
  if (status === 400 || status === 422) {
    const data: unknown = await response.json().catch(() => null);
    if (
      path === 'scans/ocr' &&
      data &&
      typeof data === 'object' &&
      'code' in data &&
      data.code === 'ocr_too_long'
    )
      return new ApiError('ocrLength', status);
    if (
      path === 'scans/ocr' &&
      data &&
      typeof data === 'object' &&
      'code' in data &&
      data.code === 'image_too_large'
    )
      return new ApiError('ocrSize', status);
    const errors = data && typeof data === 'object' && 'errors' in data ? data.errors : null;
    // Only keep machine codes. UI adapters must map known codes to local translations.
    const fields =
      errors && typeof errors === 'object' && !Array.isArray(errors)
        ? Object.fromEntries(
            Object.entries(errors).filter(
              ([, codes]) =>
                Array.isArray(codes) &&
                codes.every(
                  (code) => typeof code === 'string' && /^[a-zA-Z0-9_.-]{1,64}$/.test(code),
                ),
            ),
          )
        : undefined;
    return new ApiError('validation', status, fields);
  }
  if (status === 429) {
    const retry = response.headers.get('Retry-After');
    const seconds = retry && /^\d+$/.test(retry) ? Number(retry) : undefined;
    return new ApiError(
      'rateLimit',
      status,
      undefined,
      Number.isSafeInteger(seconds) ? seconds : undefined,
    );
  }
  const code =
    status === 401
      ? 'unauthorized'
      : status === 403
        ? 'forbidden'
        : status >= 500
          ? 'server'
          : 'http';
  return new ApiError(code, status);
}

const offline = () => globalThis.navigator?.onLine === false;
export function createHttpClient(baseUrl: string, send: Transport) {
  if (!URL.canParse(baseUrl)) throw new ApiError('configuration');
  const base = new URL(baseUrl);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  if (
    (base.protocol !== 'https:' && !(local && base.protocol === 'http:')) ||
    base.username ||
    base.password ||
    /[?#]/.test(baseUrl)
  )
    throw new ApiError('configuration');
  if (!base.pathname.endsWith('/')) base.pathname += '/';

  return async function request<T>(path: string, options: Options<T>): Promise<T> {
    const { method = 'GET', body, signal, timeoutMs = 15000, query, decode } = options;
    // Fixed relative operation paths only. Scanner input belongs in the request body.
    if (
      !/^[a-zA-Z0-9_-]+(\/[a-zA-Z0-9_-]+)*$/.test(path) ||
      !Number.isInteger(timeoutMs) ||
      timeoutMs <= 0 ||
      timeoutMs > 2147483647
    )
      throw new ApiError('configuration');
    if (signal?.aborted) throw new ApiError('cancelled');
    if (offline()) throw new ApiError('offline');
    const url = new URL(path, base);
    for (const [key, value] of Object.entries(query ?? {}))
      url.searchParams.set(key, String(value));
    const headers = new Headers({ Accept: 'application/json' });
    const payload = body instanceof FormData ? body : JSON.stringify(body);
    if (typeof payload === 'string') headers.set('Content-Type', 'application/json');
    const controller = new AbortController();
    const cancel = () => controller.abort(new ApiError('cancelled'));
    signal?.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(() => controller.abort(new ApiError('timeout')), timeoutMs);
    const aborted = new Promise<never>((_, reject) =>
      controller.signal.addEventListener('abort', () => reject(controller.signal.reason), {
        once: true,
      }),
    );
    try {
      const response = await Promise.race([
        aborted,
        send(url.href, {
          method,
          headers,
          body: payload,
          signal: controller.signal,
          credentials: 'same-origin',
          redirect: 'error',
          cache: 'no-store',
        }),
      ]);
      if (!response.ok) throw await Promise.race([aborted, failure(response, path)]);
      try {
        const value: unknown =
          response.status === 204
            ? undefined
            : await Promise.race([aborted, options.text ? response.text() : response.json()]);
        return decode(value);
      } catch {
        throw new ApiError('invalidResponse', response.status);
      }
    } catch (error) {
      if (controller.signal.aborted) throw controller.signal.reason;
      if (error instanceof ApiError) throw error;
      throw new ApiError(offline() ? 'offline' : 'network');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
  };
}

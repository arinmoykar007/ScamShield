import { afterEach, expect, it, vi } from 'vitest';
import { createHttpClient } from './http';

const base = 'https://example.invalid/base';
const decode = (value: unknown) => {
  if (typeof value !== 'number') throw Error('invalid');
  return value;
};
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('keeps submitted links inside JSON and encodes query values', async () => {
  const send = vi.fn<Parameters<typeof createHttpClient>[1]>(async () => Response.json(12));
  const body = { kind: 'URL', text: 'https://untrusted.invalid/?key=a&b' };
  const request = createHttpClient(base, send);
  expect(
    await request('sample/items', { method: 'POST', body, query: { q: 'a&b', page: 1 }, decode }),
  ).toBe(12);
  expect(send).toHaveBeenCalledExactlyOnceWith(
    base + '/sample/items?q=a%26b&page=1',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify(body),
      redirect: 'error',
      cache: 'no-store',
      credentials: 'same-origin',
    }),
  );
  expect(new Headers(send.mock.calls[0][1].headers).get('content-type')).toBe('application/json');
});

it('leaves multipart boundaries to the transport and decodes empty success', async () => {
  const body = new FormData();
  const request = createHttpClient('http://localhost:8000', async (_, init) => {
    expect(init.body).toBe(body);
    expect(new Headers(init.headers).has('content-type')).toBe(false);
    return new Response(null, { status: 204 });
  });
  await expect(
    request('sample', { method: 'PUT', body, decode: (value) => value }),
  ).resolves.toBeUndefined();
});

it('blocks invalid bases, paths and timeouts before transport', async () => {
  const send = vi.fn();
  for (const url of [
    '',
    'relative',
    'http://example.invalid',
    'https://name@example.invalid',
    base + '?key=x',
    base + '#hash',
    'file:///dir',
  ]) {
    expect(() => createHttpClient(url, send)).toThrow('configuration');
  }
  const request = createHttpClient(base, send);
  for (const path of [
    '/root',
    '//example.invalid',
    base,
    '../path',
    '%2e%2e/path',
    'sample?key=x',
  ]) {
    await expect(request(path, { decode })).rejects.toMatchObject({ code: 'configuration' });
  }
  await expect(request('sample', { decode, timeoutMs: 0 })).rejects.toMatchObject({
    code: 'configuration',
  });
  expect(send).not.toHaveBeenCalled();
});

it.each([400, 422])('keeps validation codes for %i without raw error messages', async (status) => {
  const request = createHttpClient(base, async () =>
    Response.json({ errors: { email: ['required'], other: ['raw message'], bad: 1 } }, { status }),
  );
  await expect(request('sample', { decode })).rejects.toMatchObject({
    code: 'validation',
    status,
    fields: { email: ['required'] },
  });
});

it.each([
  [401, 'unauthorized'],
  [403, 'forbidden'],
  [404, 'http'],
  [429, 'rateLimit'],
  [503, 'server'],
] as const)('normalizes %i without retrying writes', async (status, code) => {
  const send = vi.fn(
    async () => new Response('private', { status, headers: { 'Retry-After': '20' } }),
  );
  await expect(
    createHttpClient(base, send)('sample', { method: 'DELETE', decode }),
  ).rejects.toMatchObject({
    status,
    code,
    message: code,
    retryAfterSeconds: status === 429 ? 20 : undefined,
  });
  expect(send).toHaveBeenCalledTimes(1);
});

it.each(['malformed', '{}'])('rejects malformed or unexpected response %s', async (body) => {
  await expect(
    createHttpClient(base, async () => new Response(body))('sample', { decode }),
  ).rejects.toMatchObject({ code: 'invalidResponse' });
});

it('distinguishes offline and transport failures', async () => {
  const send = vi.fn().mockRejectedValue(Error('private'));
  const request = createHttpClient(base, send);
  await expect(request('sample', { decode })).rejects.toMatchObject({
    code: 'network',
    message: 'network',
  });
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  await expect(request('sample', { decode })).rejects.toMatchObject({ code: 'offline' });
  expect(send).toHaveBeenCalledTimes(1);
});

it.each(['cancelled', 'timeout'])(
  'aborts pending requests on %s and clears timers',
  async (code) => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const send = vi.fn<Parameters<typeof createHttpClient>[1]>(
      () => new Promise<Response>(() => {}),
    );
    const request = createHttpClient(base, send);
    const pending = request('sample', { signal: controller.signal, timeoutMs: 10, decode });
    if (code === 'cancelled') controller.abort();
    else vi.advanceTimersByTime(10);
    await expect(pending).rejects.toMatchObject({ code });
    expect(send.mock.calls[0][1].signal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    controller.abort();
    await expect(request('sample', { signal: controller.signal, decode })).rejects.toMatchObject({
      code: 'cancelled',
    });
    expect(send).toHaveBeenCalledTimes(1);
  },
);

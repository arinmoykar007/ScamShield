import { randomBytes } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import proxy from '../../frontend/api/proxy';

const secret = randomBytes(32).toString('hex');
const backend = 'https://scamshield-backend-hqjz.onrender.com';
const origin = 'https://frontend.example.invalid';
const visitor = '2001:db8::42';
const upstream = vi.fn<typeof fetch>();
const send = (path: string, init: RequestInit = {}) =>
  proxy.fetch(
    new Request(origin + path, {
      ...init,
      headers: { 'x-vercel-forwarded-for': visitor, ...init.headers },
    }),
  );

beforeEach(() => {
  vi.stubEnv('BACKEND_URL', backend);
  vi.stubEnv('ORIGIN_SECRET', secret);
  vi.stubGlobal('fetch', upstream.mockReset());
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('pins the destination and rebuilds identity headers while preserving session and CSRF', async () => {
  const cookies = [
    '__Host-ss=new; Secure; HttpOnly; SameSite=Strict; Path=/',
    'second=2; Expires=Wed, 21 Oct 2037 07:28:00 GMT; Secure',
  ];
  const response = Response.json({ saved: true }, { status: 201 });
  for (const cookie of cookies) response.headers.append('set-cookie', cookie);
  response.headers.set('x-origin-secret', secret);
  response.headers.set('cache-control', 'public');
  upstream.mockResolvedValueOnce(response);
  const path = '/api/v1/profile?tag=a%2Bb&tag=b&url=https%3A%2F%2Fother.invalid';
  const body = JSON.stringify({ display: '?????' });
  const result = await send(path, {
    method: 'PATCH',
    body,
    headers: {
      'X-Origin-Secret': 'forged',
      'x-forwarded-for': '192.0.2.1',
      forwarded: 'for=attacker',
      cookie: 'other=private; __Host-ss=session',
      'x-csrf-token': 'proof',
      origin,
      'content-type': 'application/json',
    },
  });
  const [url, init] = upstream.mock.calls[0];
  expect(String(url)).toBe(backend + path);
  const req = new Request(url, init);
  expect(req.method).toBe('PATCH');
  expect(await req.text()).toBe(body);
  expect(req.headers.get('x-origin-secret') === secret).toBe(true);
  expect(req.headers.get('x-forwarded-for')).toBe(visitor);
  expect(req.headers.has('forwarded')).toBe(false);
  expect(req.headers.get('cookie')).toBe('__Host-ss=session');
  expect(req.headers.get('origin')).toBe(origin);
  expect(req.headers.get('x-csrf-token')).toBe('proof');
  expect(result.status).toBe(201);
  expect(result.headers.getSetCookie()).toEqual(cookies);
  expect(result.headers.has('x-origin-secret')).toBe(false);
  expect(result.headers.get('cache-control')).toBe('no-store');
  expect(await result.json()).toEqual({ saved: true });
});

it('keeps the largest live file plus multipart framing below the function limit', async () => {
  const data = new FormData();
  data.set('file', new Blob([new Uint8Array(4 * 1024 * 1024)], { type: 'image/jpeg' }), 'scan.jpg');
  data.set('language', 'bn');
  data.set('consent', 'true');
  upstream.mockResolvedValueOnce(new Response(null, { status: 204 }));
  expect((await send('/api/v1/scans/ocr', { method: 'POST', body: data })).status).toBe(204);
  const size = (await new Request(...upstream.mock.calls[0]).arrayBuffer()).byteLength;
  expect(size).toBeGreaterThan(4 * 1024 * 1024);
  expect(size).toBeLessThan(4500000);
});
it('preserves multipart boundaries and binary data', async () => {
  const data = new FormData();
  data.append('language', 'hi');
  data.append('file', new Blob([new Uint8Array([0, 255, 1])]), 'image.png');
  upstream.mockResolvedValueOnce(new Response(null, { status: 204 }));
  expect((await send('/api/v1/scans/ocr', { method: 'POST', body: data })).status).toBe(204);
  const req = new Request(...upstream.mock.calls[0]);
  expect(req.method).toBe('POST');
  const parts = await req.formData();
  expect(parts.get('language')).toBe('hi');
  expect([...new Uint8Array(await (parts.get('file') as Blob).arrayBuffer())]).toEqual([0, 255, 1]);
});

it('rejects unsafe settings, untrusted addresses and non-API paths before fetching', async () => {
  for (const path of ['/login', '/api/proxy', '/api/v1//evil', '/api/v1/%2f..', '/api/v1/../other'])
    expect((await send(path)).status).toBe(404);
  for (const value of ['', '192.0.2.1, 192.0.2.2', 'bad'])
    expect(
      (await send('/api/v1/auth/current', { headers: { 'x-vercel-forwarded-for': value } })).status,
    ).toBe(403);
  for (const value of [
    undefined,
    'http://localhost',
    'https://other.invalid',
    backend + '@evil.invalid',
    backend + '/api',
  ]) {
    vi.stubEnv('BACKEND_URL', value);
    expect((await send('/api/v1/health')).status).toBe(503);
  }
  vi.stubEnv('BACKEND_URL', backend);
  for (const value of [undefined, 'bad']) {
    vi.stubEnv('ORIGIN_SECRET', value);
    expect((await send('/api/v1/health')).status).toBe(503);
  }
  expect(upstream).not.toHaveBeenCalled();
});

it('preserves upstream errors and never invents origin or CSRF authorization', async () => {
  upstream.mockResolvedValueOnce(Response.json({ code: 'origin' }, { status: 403 }));
  const res = await send('/api/v1/auth/logout', {
    method: 'DELETE',
    headers: { origin: 'https://other.invalid' },
  });
  expect(res.status).toBe(403);
  const req = new Request(...upstream.mock.calls[0]);
  expect(req.method).toBe('DELETE');
  expect(req.headers.get('origin')).toBe('https://other.invalid');
  expect(req.headers.has('x-csrf-token')).toBe(false);
  upstream.mockResolvedValueOnce(
    new Response(null, { status: 429, headers: { 'retry-after': '30' } }),
  );
  expect((await send('/api/v1/auth/current')).headers.get('retry-after')).toBe('30');
});

it('blocks redirects and secret reflections and sanitizes outages without retries', async () => {
  upstream
    .mockResolvedValueOnce(Response.redirect('https://other.invalid'))
    .mockResolvedValueOnce(new Response(secret))
    .mockRejectedValueOnce(new Error(secret));
  for (let i = 0; i < 3; i++) {
    const res = await send('/api/v1/auth/current');
    expect(res.status).toBe(502);
    expect(res.headers.has('location')).toBe(false);
    expect((await res.text()).includes(secret)).toBe(false);
  }
  expect(upstream.mock.calls[0][1]?.redirect).toBe('manual');
  expect(upstream).toHaveBeenCalledTimes(3);
});

it('allows cold starts and reports an upstream deadline', async () => {
  const deadline = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
  upstream.mockImplementationOnce(async (_, init) => {
    init?.signal?.throwIfAborted();
    return new Response();
  });
  expect((await send('/api/v1/auth/current')).status).toBe(504);
  expect(deadline).toHaveBeenCalledWith(85000);
});

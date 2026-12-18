import { isIP } from 'node:net';

// A mistaken dashboard URL must never receive the proxy credential or sessions.
const trustedOrigin = 'https://scamshield-backend-hqjz.onrender.com';
const responseHeaders = [
  'content-type',
  'content-disposition',
  'retry-after',
  'ratelimit',
  'ratelimit-policy',
  'x-request-id',
  'x-content-type-options',
  'content-security-policy',
  'access-control-allow-origin',
  'access-control-allow-credentials',
  'access-control-allow-methods',
  'access-control-allow-headers',
  'vary',
];

function failure(status: number) {
  return Response.json(
    { code: status === 504 ? 'timeout' : 'proxy_error' },
    {
      status,
      headers: { 'cache-control': 'no-store' },
    },
  );
}

export default {
  async fetch(request: Request): Promise<Response> {
    const { pathname, search } = new URL(request.url);
    if (!/^\/api\/v1(?:\/[\w.-]+)*\/?$/.test(pathname)) return failure(404);
    if (!['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].includes(request.method))
      return failure(405);

    const { BACKEND_URL, ORIGIN_SECRET } = process.env;
    if (
      (BACKEND_URL !== trustedOrigin && BACKEND_URL !== trustedOrigin + '/') ||
      !ORIGIN_SECRET ||
      !/^[a-f0-9]{64}$/i.test(ORIGIN_SECRET)
    )
      return failure(503);

    // Only trust the platform's single visitor address. Never reuse inbound XFF.
    const visitor = request.headers.get('x-vercel-forwarded-for');
    if (!visitor || !isIP(visitor) || visitor.includes('%')) return failure(403);
    const headers = new Headers({ 'x-origin-secret': ORIGIN_SECRET, 'x-forwarded-for': visitor });
    for (const name of [
      'accept',
      'user-agent',
      'content-type',
      'origin',
      'x-csrf-token',
      'access-control-request-method',
      'access-control-request-headers',
    ]) {
      const value = request.headers.get(name);
      if (value !== null) headers.set(name, value);
    }
    // Keep unrelated Vercel and browser cookies on this side of the boundary.
    const session = request.headers
      .get('cookie')
      ?.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('__Host-ss='));
    if (session) headers.set('cookie', session);

    // Allow a cold wake during session bootstrap. Never retry a mutation.
    const timeout = AbortSignal.timeout(85000);
    try {
      const response = await fetch(new URL(pathname + search, BACKEND_URL), {
        method: request.method,
        headers,
        redirect: 'manual',
        cache: 'no-store',
        body: request.body ? await request.arrayBuffer() : undefined,
        signal: AbortSignal.any([request.signal, timeout]),
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        await response.body?.cancel();
        return failure(502);
      }
      const outgoing = new Headers({
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      });
      for (const name of responseHeaders) {
        const value = response.headers.get(name);
        if (value !== null) outgoing.set(name, value);
      }
      for (const cookie of response.headers.getSetCookie()) outgoing.append('set-cookie', cookie);
      // The API returns JSON and CSV. Never serve an upstream HTML error page as the app.
      const body = response.body ? await response.arrayBuffer() : null;
      if (body && /text\/html/i.test(outgoing.get('content-type') ?? ''))
        return failure(response.status >= 400 ? response.status : 502);
      if (
        [...outgoing.values()].some((value) => value.includes(ORIGIN_SECRET)) ||
        (body && Buffer.from(body).includes(ORIGIN_SECRET))
      )
        return failure(502);
      return new Response(body, { status: response.status, headers: outgoing });
    } catch {
      return failure(timeout.aborted ? 504 : 502);
    }
  },
};

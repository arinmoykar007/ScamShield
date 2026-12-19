import { randomUUID, randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto';
import express, {
  type ErrorRequestHandler,
  type RequestHandler,
  type Request,
  type Router,
} from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { isIP } from 'node:net';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { parse, serialize } from 'cookie';
import { z } from 'zod';
import { log, type Config } from './config';
import { ready, Session, User, type Login, type Account } from './database';

export class Problem extends Error {
  status: number;
  code: string;
  fields?: Record<string, string[]>;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}
export function requireThat(condition: unknown, status: number, code: string): asserts condition {
  if (!condition) throw new Problem(status, code);
}
export const random = () => randomBytes(32).toString('hex');
export const digest = (s: string) => createHash('sha256').update(s).digest('hex');
export const csrf = (raw: string, key: string) =>
  createHmac('sha256', key)
    .update('csrf:' + raw)
    .digest('hex');
export const cookieName = (c: Config) => (c.production ? '__Host-ss' : 'ss');
export const cookie = (c: Config, value: string, age: number) =>
  serialize(cookieName(c), value, {
    httpOnly: true,
    secure: c.production,
    sameSite: 'strict',
    path: '/',
    maxAge: age,
  });
export const limit = (max: number, windowMs = 60000, keyGenerator?: (req: Request) => string) =>
  rateLimit({
    windowMs,
    keyGenerator:
      keyGenerator ??
      ((req, res) => ipKeyGenerator(res.locals.clientIP ?? req.socket.remoteAddress ?? 'unknown')),
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new Problem(429, 'rate_limit')),
  });
export function loginEligible(user: Account) {
  return (
    !user.suspended &&
    (user.role === 'user' ||
      (user.role === 'admin' &&
        (user.verified || user.operatorEstablished === true) &&
        !!user.totp))
  );
}
export type State = { user: Account; session: Login; raw: string };
export function state(req: Request): State {
  const s = req.res?.locals.state as State | undefined;
  requireThat(s && s.session.stage === 'active', 401, 'unauthorized');
  return s;
}
export const authenticated: RequestHandler = (req, _res, next) => {
  state(req);
  next();
};
export const objectId = z.string().regex(/^[a-f0-9]{24}$/);
export const paging = z.strictObject({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const error = new Problem(422, 'validation');
    error.fields = Object.fromEntries(
      result.error.issues.map((i) => [i.path.join('.') || 'request', [i.code]]),
    );
    throw error;
  }
  return result.data;
}
export type Routes = ReturnType<typeof routes>;
export function routes(router: Router, c: Config) {
  const paths: Record<string, Record<string, unknown>> = {};
  function add(
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    summary: string,
    schema: z.ZodType | undefined,
    ...handlers: RequestHandler[]
  ) {
    const name = path.replace(/:(\w+)/g, '{$1}');
    const anonymous = [
      '/health',
      '/ready',
      '/auth/login',
      '/auth/current',
      '/auth/delivery',
      '/auth/register',
      '/auth/recover',
      '/auth/resend',
      '/auth/verify',
      '/auth/reset',
      '/auth/logout',
    ].includes(path);
    const security = method === 'get' ? [{ session: [] }] : [{ session: [], csrf: [] }];
    const parameters: object[] = [...path.matchAll(/:(\w+)/g)].map((m) => ({
      name: m[1],
      in: 'path',
      required: true,
      schema: { type: 'string' },
    }));
    if (method !== 'get')
      parameters.push({
        name: 'Origin',
        in: 'header',
        required: true,
        schema: { type: 'string', format: 'uri' },
      });
    if (path === '/admin/audit')
      for (const [field, value] of Object.entries(paging.shape))
        parameters.push({ name: field, in: 'query', schema: z.toJSONSchema(value) });
    (paths[name] ??= {})[method] = {
      summary,
      security: anonymous ? [{}, ...security] : security,
      parameters,
      ...(schema
        ? {
            requestBody: {
              required: true,
              content: {
                [path === '/scans/ocr' ? 'multipart/form-data' : 'application/json']: {
                  schema:
                    path === '/scans/ocr'
                      ? {
                          type: 'object',
                          required: ['file', 'consent', 'language'],
                          properties: {
                            file: { type: 'string', format: 'binary' },
                            consent: { const: 'true' },
                            language: { enum: ['en', 'hi', 'bn'] },
                          },
                        }
                      : z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }),
                },
              },
            },
          }
        : {}),
      responses: {
        '2XX': { description: 'Success' },
        default: {
          description: 'Error code and requestId',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['code', 'requestId'],
                properties: {
                  code: { type: 'string' },
                  requestId: { type: 'string' },
                  errors: {
                    type: 'object',
                    additionalProperties: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            },
          },
        },
      },
    };
    router[method](path, ...handlers);
  }
  router.get('/openapi.json', (_req, res) =>
    res.json({
      openapi: '3.1.0',
      info: { title: 'ScamShield', version: '1.0.0' },
      servers: [{ url: '/api/v1' }],
      components: {
        securitySchemes: {
          session: { type: 'apiKey', in: 'cookie', name: cookieName(c) },
          csrf: {
            type: 'apiKey',
            in: 'header',
            name: 'X-CSRF-Token',
            description: 'Use csrfToken from current session, including any pending challenge.',
          },
        },
      },
      paths,
    }),
  );
  return { add, c };
}
export function base(c: Config) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    const id = randomUUID();
    res.locals.id = id;
    res.set({ 'X-Request-ID': id, 'Cache-Control': 'no-store' });
    res.on('finish', () => log.info({ id, method: req.method, status: res.statusCode }, 'request'));
    next();
  });
  app.use(helmet());
  if (c.production) {
    if (!c.originSecret) throw Error('Missing proxy credentials');
    const expected = Buffer.from(c.originSecret);
    const readinessLimit = limit(60);
    app.use((req, res, next) => {
      // Render health checks must reach the service without a Vercel credential.
      const probe = req.method === 'GET' || req.method === 'HEAD';
      if (probe && req.path === '/api/v1/health') return next();
      if (probe && req.path === '/api/v1/ready') return readinessLimit(req, res, next);
      const provided = Buffer.from(req.get('x-origin-secret') ?? '');
      requireThat(
        provided.length === expected.length && timingSafeEqual(provided, expected),
        403,
        'origin',
      );
      // Vercel replaces XFF with the client IP. Downstream proxies may append hops.
      const visitor = req.get('x-forwarded-for')?.split(',')[0].trim();
      requireThat(visitor && isIP(visitor) && !visitor.includes('%'), 403, 'origin');
      res.locals.clientIP = visitor;
      next();
    });
  }
  app.use(
    cors({
      origin: (o, cb) =>
        o && !c.origins.includes(o) ? cb(new Problem(403, 'origin')) : cb(null, o ?? false),
      credentials: true,
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    }),
  );

  const router = express.Router();
  app.use('/api/v1', router);
  const traffic = limit(150);
  router.use((req, res, next) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && ['/ready', '/health'].includes(req.path))
      return next();
    return traffic(req, res, next);
  });
  const api = routes(router, c);
  api.add('get', '/health', 'Liveness', undefined, (_req, res) => {
    res.json({ live: true });
  });
  api.add('get', '/ready', 'Database readiness', undefined, async (_req, res) => {
    const ok = await ready();
    res.status(ok ? 200 : 503).json({ ready: ok });
  });

  router.use(express.json({ limit: '32kb', inflate: false }));
  router.use(async (req, res, next) => {
    const mutation = !['GET', 'HEAD'].includes(req.method);
    if (mutation) requireThat(c.origins.includes(req.get('origin') ?? ''), 403, 'origin');
    const raw = parse(req.headers.cookie ?? '')[cookieName(c)];
    if (raw && /^[a-f0-9]{64}$/.test(raw)) {
      const session = await Session.findOne({ hash: digest(raw), expiresAt: { $gt: new Date() } });
      if (session) {
        const user = await User.findOne({
          _id: session.owner,
          epoch: session.epoch,
          suspended: false,
        });
        if (user && loginEligible(user)) {
          if (mutation) {
            const token = req.get('X-CSRF-Token') ?? '';
            requireThat(
              /^[a-f0-9]{64}$/.test(token) &&
                timingSafeEqual(Buffer.from(token), Buffer.from(csrf(raw, c.key))),
              403,
              'csrf',
            );
          }
          if (Date.now() - session.seen.getTime() > 60000)
            await Session.updateOne({ _id: session._id }, { $set: { seen: new Date() } });
          res.locals.state = { session, user, raw };
        }
      }
    }
    next();
  });
  return { app, api };
}
export function finish(app: express.Express) {
  app.use((_req, _res, next) => next(new Problem(404, 'not_found')));
  const errors: ErrorRequestHandler = (e, _req, res, _next) => {
    const error =
      e instanceof Problem
        ? e
        : e.type === 'entity.too.large'
          ? new Problem(413, 'too_large')
          : e.type === 'entity.parse.failed'
            ? new Problem(400, 'invalid_json')
            : e.status === 415
              ? new Problem(415, 'unsupported_encoding')
              : new Problem(503, 'unavailable');
    res
      .status(error.status)
      .json({ code: error.code, errors: error.fields, requestId: res.locals.id });
  };
  app.use(errors);
  return app;
}

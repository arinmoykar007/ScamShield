import { z } from 'zod';
import pino from 'pino';

export const log = pino({
  redact: {
    paths: [
      'password',
      'token',
      'cookie',
      'authorization',
      'req',
      'body',
      'uri',
      'secret',
      'originSecret',
      'apiKey',
      'key',
      'gemini',
      'resend',
      '*.password',
      '*.token',
    ],
    remove: true,
  },
});
const config = z.strictObject({
  production: z.boolean(),
  ocrEnabled: z.boolean().optional(),
  originSecret: z
    .string()
    .regex(/^[0-9a-f]{64}$/i)
    .optional(),
  gemini: z
    .strictObject({
      apiKey: z.string().trim().min(12),
      model: z.string().regex(/^gemini-[a-z0-9.-]{1,60}$/),
      daily: z.coerce.number().int().min(1).max(100),
    })
    .optional(),
  resend: z.strictObject({ apiKey: z.string().trim().min(12), from: z.email() }).optional(),
  port: z.coerce.number().int().min(1).max(65535),
  origins: z
    .array(
      z.url().refine((v) => {
        const u = new URL(v);
        return u.origin === v && ['http:', 'https:'].includes(u.protocol);
      }),
    )
    .min(1),
  uri: z
    .string()
    .regex(/^mongodb(?:\+srv)?:\/\/[^/?#\s]+\/scamshield(?:_production)?(?:\?[^\s]*)?$/),
  key: z.string().regex(/^[0-9a-f]{64}$/i),
});
export type Config = z.infer<typeof config>;
// Validate decoded option names and values too. Atlas SRV defaults to verified TLS.
function unsafeMongoOptions(uri: string) {
  const query = new URLSearchParams(uri.split('?').slice(1).join('?'));
  for (const [name, value] of query) {
    if (/^(tls|ssl)$/i.test(name) && value.toLowerCase() !== 'true') return true;
    if (
      /^(tlsInsecure|tlsAllowInvalidCertificates|tlsAllowInvalidHostnames|sslValidate|tlsCAFile|tlsCertificateKeyFile|tlsDisableCertificateRevocationCheck|tlsDisableOCSPEndpointCheck)$/i.test(
        name,
      )
    )
      return true;
  }
  return false;
}
function unsafeProduction(c: Config) {
  const origin = new URL(c.origins[0]);
  return (
    !c.originSecret ||
    c.originSecret.toLowerCase() === c.key.toLowerCase() ||
    c.origins.length !== 1 ||
    origin.protocol !== 'https:' ||
    origin.hostname.includes('*') ||
    /(^|\.)localhost$|^127\.|^\[::1\]$/i.test(origin.hostname) ||
    !/^mongodb\+srv:\/\/[^/?#@\s]+:[^/?#@\s]+@(?:[a-z0-9-]+\.)+mongodb\.net\/scamshield_production(?:\?|$)/i.test(
      c.uri,
    ) ||
    !!c.resend?.from.toLowerCase().endsWith('@resend.dev')
  );
}
export function configuration(env: NodeJS.ProcessEnv) {
  const result = config.safeParse({
    gemini:
      env.GEMINI_ENABLED === 'true'
        ? {
            apiKey: env.GEMINI_API_KEY,
            model: env.GEMINI_MODEL,
            daily: env.GEMINI_DAILY_LIMIT ?? 20,
          }
        : undefined,
    resend:
      env.RESEND_ENABLED === 'true'
        ? { apiKey: env.RESEND_API_KEY, from: env.RESEND_FROM }
        : undefined,
    production: env.NODE_ENV === 'production',
    ocrEnabled:
      env.OCR_ENABLED === undefined ? env.NODE_ENV !== 'production' : env.OCR_ENABLED === 'true',
    originSecret: env.NODE_ENV === 'production' ? env.ORIGIN_SECRET : undefined,
    port: env.PORT ?? 4000,
    origins: env.ORIGINS?.split(','),
    uri: env.MONGODB_URI,
    key: env.SECURITY_KEY,
  });
  if (
    !result.success ||
    [env.GEMINI_ENABLED, env.RESEND_ENABLED, env.OCR_ENABLED].some(
      (x) => x !== undefined && !['true', 'false'].includes(x),
    ) ||
    /[<>]/.test(result.data.uri) ||
    (!result.data.production && result.data.uri.split('?')[0].endsWith('/scamshield_production')) ||
    unsafeMongoOptions(result.data.uri) ||
    !['development', 'production'].includes(env.NODE_ENV ?? '') ||
    (env.RENDER === 'true' && !result.data.production) ||
    env.NODE_TLS_REJECT_UNAUTHORIZED === '0' ||
    (result.data.production && unsafeProduction(result.data))
  )
    throw Error('Invalid backend configuration');
  return result.data;
}

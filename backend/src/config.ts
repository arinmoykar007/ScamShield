import { ConfigurationError } from './startup';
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
      'groq',
      'openrouter',
      'safeBrowsing',
      'resend',
      '*.password',
      '*.token',
    ],
    remove: true,
  },
});
export const providerNames = ['gemini', 'groq', 'openrouter'] as const;
const chatConfig = (max: number) =>
  z
    .strictObject({
      apiKey: z.string().trim().min(12),
      scoringUsers: z
        .array(z.string().regex(/^[a-f0-9]{24}$/))
        .min(1)
        .max(100),
      daily: z.coerce.number().int().min(1).max(max),
      rpm: z.coerce.number().int().min(1).max(8),
      tpm: z.coerce.number().int().min(1).max(8000),
      tpd: z.coerce.number().int().min(1).max(200000),
    })
    .optional();
const config = z.strictObject({
  providerOrder: z
    .array(z.enum(providerNames))
    .length(3)
    .refine((a) => new Set(a).size === 3)
    .optional(),
  groq: chatConfig(80),
  openrouter: chatConfig(40),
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
      scoringUsers: z
        .array(z.string().regex(/^[a-f0-9]{24}$/))
        .min(1)
        .max(100)
        .optional(),
      daily: z.coerce.number().int().min(1).max(20),
    })
    .optional(),
  safeBrowsing: z
    .strictObject({
      apiKey: z.string().trim().min(12),
      daily: z.coerce.number().int().min(1).max(500),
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
function validateProduction(c: Config) {
  const origin = new URL(c.origins[0]);
  if (!c.originSecret || c.originSecret.toLowerCase() === c.key.toLowerCase())
    throw new ConfigurationError('ORIGIN_SECRET');
  if (
    c.origins.length !== 1 ||
    origin.protocol !== 'https:' ||
    origin.hostname.includes('*') ||
    /(^|\.)localhost$|^127\.|^\[::1\]$/i.test(origin.hostname)
  )
    throw new ConfigurationError('ORIGINS');
  if (
    !/^mongodb\+srv:\/\/[^/?#@\s]+:[^/?#@\s]+@(?:[a-z0-9-]+\.)+mongodb\.net\/scamshield_production(?:\?|$)/i.test(
      c.uri,
    )
  )
    throw new ConfigurationError('MONGODB_URI');
  if (c.resend?.from.toLowerCase().endsWith('@resend.dev')) throw new ConfigurationError('resend');
}
export function configuration(env: NodeJS.ProcessEnv) {
  const chat = (prefix: 'GROQ' | 'OPENROUTER') =>
    env[prefix + '_ENABLED'] === 'true'
      ? {
          apiKey: env[prefix + '_API_KEY'],
          scoringUsers: env[prefix + '_SCORING_USERS']?.split(',').map((s) => s.trim()),
          daily: env[prefix + '_DAILY_LIMIT'] ?? (prefix === 'GROQ' ? 80 : 40),
          rpm: env[prefix + '_RPM'] ?? 8,
          tpm: env[prefix + '_TPM'] ?? 8000,
          tpd: env[prefix + '_TPD'] ?? 200000,
        }
      : undefined;
  const result = config.safeParse({
    providerOrder: env.AI_PROVIDER_ORDER?.split(',').map((s) => s.trim()),
    groq: chat('GROQ'),
    openrouter: chat('OPENROUTER'),
    safeBrowsing:
      env.SAFE_BROWSING_ENABLED === 'true'
        ? {
            apiKey: env.SAFE_BROWSING_API_KEY,
            daily: env.SAFE_BROWSING_DAILY_LIMIT ?? 20,
          }
        : undefined,
    gemini:
      env.GEMINI_ENABLED === 'true'
        ? {
            apiKey: env.GEMINI_API_KEY,
            model: env.GEMINI_MODEL,
            daily: env.GEMINI_DAILY_LIMIT ?? 20,
            ...(env.GEMINI_SCORING_MODE === 'restricted-paid'
              ? { scoringUsers: env.GEMINI_SCORING_USERS?.split(',').map((id) => id.trim()) ?? [] }
              : {}),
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
    !['development', 'production'].includes(env.NODE_ENV ?? '') ||
    (env.RENDER === 'true' && env.NODE_ENV !== 'production')
  )
    throw new ConfigurationError('NODE_ENV');
  if (env.NODE_TLS_REJECT_UNAUTHORIZED === '0')
    throw new ConfigurationError('NODE_TLS_REJECT_UNAUTHORIZED');
  for (const name of [
    'GEMINI_ENABLED',
    'GROQ_ENABLED',
    'OPENROUTER_ENABLED',
    'RESEND_ENABLED',
    'OCR_ENABLED',
    'SAFE_BROWSING_ENABLED',
  ] as const) {
    const value = env[name];
    if (value !== undefined && !['true', 'false'].includes(value))
      throw new ConfigurationError(name);
  }
  if (!result.success) {
    // Only use schema field names. Never retain Zod errors or input values.
    const fields = {
      key: 'SECURITY_KEY',
      originSecret: 'ORIGIN_SECRET',
      origins: 'ORIGINS',
      uri: 'MONGODB_URI',
      port: 'PORT',
      gemini: 'gemini',
      groq: 'providers',
      openrouter: 'providers',
      providerOrder: 'providers',
      safeBrowsing: 'safeBrowsing',
      resend: 'resend',
    } as const;
    const field = result.error.issues[0]?.path[0];
    throw new ConfigurationError(
      typeof field === 'string' && Object.hasOwn(fields, field)
        ? fields[field as keyof typeof fields]
        : 'invalid',
    );
  }
  if (
    /[<>]/.test(result.data.uri) ||
    (!result.data.production && result.data.uri.split('?')[0].endsWith('/scamshield_production')) ||
    unsafeMongoOptions(result.data.uri)
  )
    throw new ConfigurationError('MONGODB_URI');
  if (result.data.production) validateProduction(result.data);
  return result.data;
}

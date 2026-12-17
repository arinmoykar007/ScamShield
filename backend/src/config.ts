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
      '*.password',
      '*.token',
    ],
    remove: true,
  },
});
const config = z.strictObject({
  production: z.boolean(),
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
  uri: z.string().regex(/^mongodb(?:\+srv)?:\/\/[^\s]+\/scamshield(?:\?[^\s]*)?$/),
  key: z.string().regex(/^[0-9a-f]{64}$/i),
});
export type Config = z.infer<typeof config>;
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
    port: env.PORT ?? 4000,
    origins: env.ORIGINS?.split(','),
    uri: env.MONGODB_URI,
    key: env.SECURITY_KEY,
  });
  if (
    !result.success ||
    [env.GEMINI_ENABLED, env.RESEND_ENABLED].some(
      (x) => x !== undefined && !['true', 'false'].includes(x),
    ) ||
    /[<>]/.test(result.data.uri) ||
    (result.data.uri.startsWith('mongodb+srv://') &&
      /[?&](?:tls|ssl)=false/i.test(result.data.uri)) ||
    /(?:[?&])(?:tlsInsecure|tlsAllowInvalidCertificates|tlsAllowInvalidHostnames|sslValidate|tlsCAFile|tlsCertificateKeyFile)=/i.test(
      result.data.uri,
    ) ||
    (result.data.production && !result.data.uri.startsWith('mongodb+srv://')) ||
    !['development', 'production'].includes(env.NODE_ENV ?? '') ||
    (result.data.production && result.data.origins.some((o) => !o.startsWith('https://')))
  )
    throw Error('Invalid backend configuration');
  return result.data;
}

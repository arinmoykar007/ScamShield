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
    production: env.NODE_ENV === 'production',
    port: env.PORT ?? 4000,
    origins: env.ORIGINS?.split(','),
    uri: env.MONGODB_URI,
    key: env.SECURITY_KEY,
  });
  if (
    !result.success ||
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

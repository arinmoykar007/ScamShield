// Never log driver messages, hostnames, stacks, URI values or arbitrary error codes.
const configurationReasons = {
  NODE_ENV: 'NODE_ENV must be production on Render',
  PORT: 'PORT must be an integer from 1 to 65535',
  SECURITY_KEY: 'SECURITY_KEY must be 64 hexadecimal characters',
  ORIGIN_SECRET: 'ORIGIN_SECRET must be 64 hexadecimal characters and distinct from SECURITY_KEY',
  ORIGINS:
    'ORIGINS must be a canonical origin (one HTTPS origin without trailing slash in production)',
  MONGODB_URI:
    'MONGODB_URI invalid. Check credentials format, Atlas SRV host, TLS and database path',
  NODE_TLS_REJECT_UNAUTHORIZED: 'NODE_TLS_REJECT_UNAUTHORIZED disables TLS verification',
  GEMINI_ENABLED: 'GEMINI_ENABLED must be true or false',
  SAFE_BROWSING_ENABLED: 'SAFE_BROWSING_ENABLED must be true or false',
  safeBrowsing: 'Check SAFE_BROWSING_API_KEY and SAFE_BROWSING_DAILY_LIMIT',
  RESEND_ENABLED: 'RESEND_ENABLED must be true or false',
  OCR_ENABLED: 'OCR_ENABLED must be true or false',
  gemini: 'Check GEMINI_API_KEY, GEMINI_MODEL and GEMINI_DAILY_LIMIT',
  providers: 'Check provider order, keys, approved users and budgets',
  GROQ_ENABLED: 'GROQ_ENABLED must be true or false',
  CLOUDFLARE_AI_ENABLED: 'CLOUDFLARE_AI_ENABLED must be true or false',
  OPENROUTER_ENABLED: 'OPENROUTER_ENABLED must be true or false',
  resend: 'Check RESEND_API_KEY and RESEND_FROM. Production requires a non-test sender',
  invalid: 'Invalid backend configuration',
} as const;

export class ConfigurationError extends Error {
  constructor(readonly field: keyof typeof configurationReasons) {
    super('Invalid backend configuration');
  }
}

const reasons = new Map<unknown, string>([
  [
    'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR',
    'TLS internal alert (ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR). Check IPv4 and IPv6 routing and Atlas access.',
  ],
  ['ERR_TLS_CERT_ALTNAME_INVALID', 'TLS hostname mismatch'],
  ['CERT_HAS_EXPIRED', 'Expired TLS certificate'],
  ['UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'TLS certificate verification failed'],
  ['ENOTFOUND', 'DNS name not found'],
  ['EAI_AGAIN', 'Temporary DNS failure'],
  ['ENODATA', 'DNS record missing'],
  ['ECONNREFUSED', 'Connection refused'],
  ['ETIMEDOUT', 'Network timeout'],
  ['EADDRINUSE', 'Port already in use'],
  ['EACCES', 'Permission denied'],
  [18, 'MongoDB authentication failed'],
  [8000, 'Atlas rejected the request. Check database authentication and access.'],
  [13, 'MongoDB authorization denied'],
  [85, 'Index options conflict'],
  [86, 'Index key conflict'],
  [11000, 'Duplicate key'],
]);

export function startupDiagnostic(error: unknown, depth = 0): string {
  if (!error || typeof error !== 'object' || depth > 5) return 'unknown';
  if (error instanceof ConfigurationError) return configurationReasons[error.field];
  const e = error as {
    code?: unknown;
    cause?: unknown;
    reason?: { servers?: Map<string, { error?: unknown }> };
  };
  const reason = reasons.get(e.code);
  if (reason) return reason;
  const nested = startupDiagnostic(e.cause, depth + 1);
  if (nested !== 'unknown') return nested;
  const servers = e.reason?.servers;
  if (servers instanceof Map) {
    for (const server of servers.values()) {
      const detail = startupDiagnostic(server.error, depth + 1);
      if (detail !== 'unknown') return detail;
    }
    return 'MongoDB server selection failed';
  }
  return 'unknown';
}

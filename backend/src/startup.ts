// Never log driver messages, hostnames, stacks, URI values or arbitrary error codes.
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

import crypto from 'crypto';

/**
 * SR-06: Cross-Site Request Forgery (CSRF) Protection
 * Token bound to session using HMAC-SHA256, plus Origin/Referer verification.
 */

const CSRF_SECRET = process.env.SESSION_SECRET ?? 'dev_insecure_csrf_secret_min_32_chars_long!';

export function generateCsrfToken(sessionToken: string): string {
  return crypto.createHmac('sha256', CSRF_SECRET).update(`csrf:${sessionToken}`).digest('hex');
}

export function verifyCsrfToken(sessionToken: string, providedToken: string): boolean {
  if (!sessionToken || !providedToken) return false;
  const expectedToken = generateCsrfToken(sessionToken);

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expectedToken, 'hex'),
      Buffer.from(providedToken, 'hex'),
    );
  } catch {
    return false;
  }
}

export interface CsrfCheckResult {
  isValid: boolean;
  error?: string;
}

export function validateCsrfHeaders({
  method,
  origin,
  referer,
  allowedOrigins,
}: {
  method: string;
  origin?: string | null;
  referer?: string | null;
  allowedOrigins: string[];
}): CsrfCheckResult {
  // Safe methods do not mutate state
  if (['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) {
    return { isValid: true };
  }

  // Check Origin or Referer matches allowed app origin
  const targetHeader = origin || referer;
  if (!targetHeader) {
    return {
      isValid: false,
      error: 'CSRF verification failed: missing Origin/Referer header.',
    };
  }

  const isOriginAllowed = allowedOrigins.some((allowed) => targetHeader.startsWith(allowed));

  if (!isOriginAllowed) {
    return {
      isValid: false,
      error: 'CSRF verification failed: untrusted cross-origin request.',
    };
  }

  return { isValid: true };
}

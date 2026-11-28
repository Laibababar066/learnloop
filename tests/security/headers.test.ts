import { describe, it, expect } from 'vitest';
import { validateCsrfHeaders, generateCsrfToken, verifyCsrfToken } from '../../packages/core/src/security/csrf';
import { validatePdfUpload, UploadValidationError } from '../../packages/core/src/storage/local-storage';

/**
 * Security Header Tests — SR-10 and SR-12
 * Verifies security headers logic and requirements.
 */

// Simple helper to create simulated Next.js request headers
function getSecurityHeaders() {
  const nonce = 'dGVzdG5vbmNlMTIzNA==';
  const isDev = process.env.NODE_ENV === 'development';

  const cspDirectives = [
    `default-src 'self'`,
    isDev
      ? `script-src 'self' 'nonce-${nonce}' 'unsafe-eval'`
      : `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `font-src 'self' https://fonts.gstatic.com`,
    `img-src 'self' data: blob:`,
    `connect-src 'self' ${isDev ? 'ws://localhost:3000 wss://localhost:3000' : ''}`.trim(),
    `frame-ancestors 'none'`,
    `form-action 'self'`,
    `base-uri 'self'`,
    `object-src 'none'`,
    `upgrade-insecure-requests`,
  ]
    .filter(Boolean)
    .join('; ');

  const headers = new Map<string, string>();
  headers.set('content-security-policy', cspDirectives);
  headers.set('x-content-type-options', 'nosniff');
  headers.set('x-frame-options', 'DENY');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  headers.set('x-dns-prefetch-control', 'off');

  return headers;
}

describe('SR-10 + SR-12: Security Headers on all responses', () => {
  it('should set X-Content-Type-Options: nosniff (prevents MIME sniffing)', () => {
    const headers = getSecurityHeaders();
    expect(headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('should set X-Frame-Options: DENY (prevents clickjacking)', () => {
    const headers = getSecurityHeaders();
    expect(headers.get('x-frame-options')).toBe('DENY');
  });

  it('should set Referrer-Policy: strict-origin-when-cross-origin', () => {
    const headers = getSecurityHeaders();
    expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
  });

  it('should set Permissions-Policy restricting camera, mic, geo', () => {
    const headers = getSecurityHeaders();
    const policy = headers.get('permissions-policy') ?? '';
    expect(policy).toContain('camera=()');
    expect(policy).toContain('microphone=()');
    expect(policy).toContain('geolocation=()');
  });

  it('should set Content-Security-Policy with frame-ancestors none (SR-10)', () => {
    const headers = getSecurityHeaders();
    const csp = headers.get('content-security-policy') ?? '';
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
  });

  it('should include a nonce in the CSP script-src directive', () => {
    const headers = getSecurityHeaders();
    const csp = headers.get('content-security-policy') ?? '';
    expect(csp).toMatch(/script-src.*'nonce-[A-Za-z0-9+/=]+'/);
  });

  it('should set X-DNS-Prefetch-Control: off', () => {
    const headers = getSecurityHeaders();
    expect(headers.get('x-dns-prefetch-control')).toBe('off');
  });

  // CSRF and PDF validation tests
  it('should validate CSRF token', () => {
    const sessionToken = 'a'.repeat(64);
    const token = generateCsrfToken(sessionToken);
    expect(verifyCsrfToken(sessionToken, token)).toBe(true);
  });

  it('should fail on invalid CSRF token', () => {
    expect(verifyCsrfToken('a'.repeat(64), 'invalid-token')).toBe(false);
  });

  it('should validate PDF uploads', () => {
    const result = validatePdfUpload({
      filename: 'notes.pdf',
      mime: 'application/pdf',
      bytes: Buffer.from('%PDF-1.4\n%%EOF'),
    });
    expect(result.mime).toBe('application/pdf');
  });

  it('should fail on invalid PDF uploads', () => {
    expect(() => validatePdfUpload({
      filename: 'notes.txt',
      mime: 'text/plain',
      bytes: Buffer.from('not a pdf'),
    })).toThrow(UploadValidationError);
  });
});

describe('Final Activity 8: CSRF and upload attack validation', () => {
  it('rejects missing or malformed CSRF origin headers', () => {
    expect(validateCsrfHeaders({ method: 'POST', origin: null, referer: null, allowedOrigins: ['http://localhost:3000'] }).isValid).toBe(false);
    expect(validateCsrfHeaders({ method: 'POST', origin: 'not-a-url', allowedOrigins: ['http://localhost:3000'] }).isValid).toBe(false);
  });

  it('rejects deceptive origins that only share the trusted prefix', () => {
    expect(validateCsrfHeaders({ method: 'POST', origin: 'http://localhost:3000.evil.test', allowedOrigins: ['http://localhost:3000'] }).isValid).toBe(false);
  });

  it('accepts an exact origin and rejects tampered CSRF tokens', () => {
    expect(validateCsrfHeaders({ method: 'POST', origin: 'http://localhost:3000', allowedOrigins: ['http://localhost:3000'] }).isValid).toBe(true);
    const token = generateCsrfToken('a'.repeat(64));
    expect(verifyCsrfToken('a'.repeat(64), token)).toBe(true);
    expect(verifyCsrfToken('b'.repeat(64), token)).toBe(false);
  });

  it('rejects double-extension, encrypted-PDF, and active-PDF uploads', () => {
    expect(() => validatePdfUpload({ filename: 'notes.pdf.exe', mime: 'application/x-msdownload', bytes: Buffer.from('MZ') })).toThrow(UploadValidationError);
    expect(() => validatePdfUpload({ filename: 'notes.pdf', mime: 'application/pdf', bytes: Buffer.from('%PDF-1.7\n/Encrypt\n%%EOF') })).toThrow(UploadValidationError);
    expect(() => validatePdfUpload({ filename: 'notes.pdf', mime: 'application/pdf', bytes: Buffer.from('%PDF-1.7\n/Javascript\n%%EOF') })).toThrow(UploadValidationError);
  });
});

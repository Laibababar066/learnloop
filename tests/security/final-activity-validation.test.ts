import { describe, expect, it } from 'vitest';
import { generateCsrfToken, validateCsrfHeaders, verifyCsrfToken } from '../../packages/core/src/security/csrf';
import { UploadValidationError, validatePdfUpload } from '../../packages/core/src/storage/local-storage';

describe('Final Activity 8 security validation', () => {
  it('rejects missing CSRF Origin/Referer headers', () => {
    expect(validateCsrfHeaders({ method: 'POST', origin: null, referer: null, allowedOrigins: ['http://localhost:3000'] })).toMatchObject({ isValid: false });
  });

  it('rejects a host that only shares the trusted origin prefix', () => {
    expect(validateCsrfHeaders({ method: 'POST', origin: 'http://localhost:3000.evil.test', allowedOrigins: ['http://localhost:3000'] })).toMatchObject({ isValid: false });
  });

  it('accepts the exact allowed origin and rejects malformed origin values', () => {
    expect(validateCsrfHeaders({ method: 'POST', origin: 'http://localhost:3000', allowedOrigins: ['http://localhost:3000'] })).toMatchObject({ isValid: true });
    expect(validateCsrfHeaders({ method: 'POST', origin: 'not-a-url', allowedOrigins: ['http://localhost:3000'] })).toMatchObject({ isValid: false });
  });

  it('generates and verifies a session-bound CSRF token', () => {
    const sessionToken = 'a'.repeat(64);
    const token = generateCsrfToken(sessionToken);
    expect(token).toHaveLength(64);
    expect(verifyCsrfToken(sessionToken, token)).toBe(true);
    expect(verifyCsrfToken('b'.repeat(64), token)).toBe(false);
    expect(verifyCsrfToken(sessionToken, `${token.slice(0, -1)}0`)).toBe(false);
  });

  it('rejects executable and double-extension uploads', () => {
    expect(() => validatePdfUpload({ filename: 'notes.exe', mime: 'application/x-msdownload', bytes: Buffer.from('MZ') })).toThrow(UploadValidationError);
    expect(() => validatePdfUpload({ filename: 'notes.pdf.exe', mime: 'application/x-msdownload', bytes: Buffer.from('MZ') })).toThrow(UploadValidationError);
  });

  it('rejects encrypted PDFs and active PDF content', () => {
    expect(() => validatePdfUpload({ filename: 'notes.pdf', mime: 'application/pdf', bytes: Buffer.from('%PDF-1.7\n/Encrypt\n%%EOF') })).toThrow(UploadValidationError);
    expect(() => validatePdfUpload({ filename: 'notes.pdf', mime: 'application/pdf', bytes: Buffer.from('%PDF-1.7\n/Javascript\n%%EOF') })).toThrow(UploadValidationError);
  });
});

import { describe, expect, it } from 'vitest';
import {
  createTotpCode,
  generateTotpSecret,
  getTotpSetupUri,
  verifyTotpCode,
} from './totp';

describe('TOTP authentication', () => {
  it('creates secrets and verifies current codes with a limited clock window', () => {
    const secret = generateTotpSecret();
    const now = 1_800_000_000_000;
    const code = createTotpCode(secret, now);

    expect(secret).toMatch(/^[A-Z2-7]+$/);
    expect(verifyTotpCode(secret, code, now)).toBe(true);
    expect(verifyTotpCode(secret, code, now + 30_000)).toBe(true);
    expect(verifyTotpCode(secret, '000000', now + 300_000)).toBe(false);
    expect(verifyTotpCode(secret, '12345x', now)).toBe(false);
  });

  it('builds a correctly scoped authenticator enrollment URI', () => {
    const uri = getTotpSetupUri('mod@example.edu.pk', 'JBSWY3DPEHPK3PXP');
    expect(uri).toContain('otpauth://totp/LearnLoop%3Amod%40example.edu.pk?');
    expect(uri).toContain('issuer=LearnLoop');
    expect(uri).toContain('period=30');
  });
});
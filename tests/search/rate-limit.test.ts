import { describe, it, expect } from 'vitest';
import { checkRateLimit } from '@learnloop/core/security/rate-limit';

/**
 * SR-03: Rate Limiting & Abuse Prevention Tests.
 * Attacks: Rapid request bursts against search, suggestions, and save endpoints.
 */
describe('SR-03: Rate Limiting on Discovery & Search Endpoints', () => {
  it('should allow requests within rate limit threshold and track remaining allowance', () => {
    const key = `test-ip-${Date.now()}-search`;
    const maxRequests = 5;
    const windowSeconds = 60;

    for (let i = 0; i < maxRequests; i++) {
      const result = checkRateLimit(key, maxRequests, windowSeconds);
      expect(result.isAllowed).toBe(true);
      expect(result.remaining).toBe(maxRequests - (i + 1));
    }
  });

  it('should block requests exceeding the rate limit threshold with reset timer', () => {
    const key = `test-ip-${Date.now()}-block`;
    const maxRequests = 3;
    const windowSeconds = 60;

    // Use up quota
    for (let i = 0; i < maxRequests; i++) {
      checkRateLimit(key, maxRequests, windowSeconds);
    }

    // Exceed quota
    const blocked = checkRateLimit(key, maxRequests, windowSeconds);
    expect(blocked.isAllowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetSeconds).toBeGreaterThan(0);
    expect(blocked.resetSeconds).toBeLessThanOrEqual(windowSeconds);
  });

  it('should isolate rate limits across different IP addresses or identifiers', () => {
    const ipA = `ip-a-${Date.now()}`;
    const ipB = `ip-b-${Date.now()}`;
    const maxRequests = 2;

    // Exhaust IP A
    checkRateLimit(ipA, maxRequests, 60);
    checkRateLimit(ipA, maxRequests, 60);
    const blockedA = checkRateLimit(ipA, maxRequests, 60);
    expect(blockedA.isAllowed).toBe(false);

    // IP B should still have full quota
    const allowedB = checkRateLimit(ipB, maxRequests, 60);
    expect(allowedB.isAllowed).toBe(true);
    expect(allowedB.remaining).toBe(1);
  });
});

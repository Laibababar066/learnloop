import { describe, expect, it } from 'vitest';
import { createSignedDownloadToken, verifySignedDownloadToken } from './signed-download';

const secret = 'test-signing-secret-that-is-at-least-32-chars';

describe('SR-16: Signed download tokens', () => {
  it('creates a short-lived token bound to one user and file', () => {
    const token = createSignedDownloadToken(
      { resourceId: 'resource1', fileId: 'file1', userId: 'user1' },
      { secret, nowMs: 1_800_000_000_000, ttlSeconds: 60 },
    );
    const claims = verifySignedDownloadToken(token, { secret, nowMs: 1_800_000_000_000 });

    expect(claims).toMatchObject({ resourceId: 'resource1', fileId: 'file1', userId: 'user1' });
    expect(claims?.expiresAt).toBe(1_800_000_060);
  });

  it('rejects tampering, expiration, and malformed tokens', () => {
    const token = createSignedDownloadToken(
      { resourceId: 'resource1', fileId: 'file1', userId: 'user1' },
      { secret, nowMs: 1_800_000_000_000, ttlSeconds: 30 },
    );
    const [payload, signed] = token.split('.');

    expect(verifySignedDownloadToken(`${payload}x.${signed}`, { secret, nowMs: 1_800_000_000_000 })).toBeNull();
    expect(verifySignedDownloadToken(token, { secret, nowMs: 1_800_000_031_000 })).toBeNull();
    expect(verifySignedDownloadToken('not.a.valid.token', { secret })).toBeNull();
  });
});
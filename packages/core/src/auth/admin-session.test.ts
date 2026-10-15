import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '@prisma/client';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  validateSession: vi.fn(),
}));

vi.mock('../db/client', () => ({
  prisma: { user: { findUnique: mocks.findUnique } },
}));

vi.mock('./session', () => ({
  validateSession: mocks.validateSession,
}));

import { ADMIN_SESSION_COOKIE_NAME, validateAdminSession } from './admin-session';

describe('Separate admin session validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.validateSession.mockResolvedValue({
      sessionId: 'session1',
      userId: 'user1',
      user: { id: 'user1', email: 'moderator@example.edu.pk', fullName: 'Moderator', role: Role.MODERATOR },
      expiresAt: new Date(Date.now() + 60_000),
      lastActiveAt: new Date(),
    });
    mocks.findUnique.mockResolvedValue({ totpSecret: 'JBSWY3DPEHPK3PXP', deletedAt: null });
  });

  it('uses a distinct host-only admin cookie name', () => {
    expect(ADMIN_SESSION_COOKIE_NAME).toBe('__Host-ll_admin_session');
  });

  it('denies student sessions before checking a TOTP secret', async () => {
    mocks.validateSession.mockResolvedValueOnce({
      sessionId: 'session2',
      userId: 'student1',
      user: { id: 'student1', role: Role.STUDENT },
    });

    expect(await validateAdminSession('student-session')).toBeNull();
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it('denies moderator sessions until TOTP enrollment is complete', async () => {
    mocks.findUnique.mockResolvedValueOnce({ totpSecret: null, deletedAt: null });

    expect(await validateAdminSession('moderator-session')).toBeNull();
  });

  it('accepts only an active moderator or admin session with TOTP configured', async () => {
    const session = await validateAdminSession('moderator-session');

    expect(session?.user.role).toBe(Role.MODERATOR);
    expect(mocks.findUnique).toHaveBeenCalledWith({
      where: { id: 'user1' },
      select: { totpSecret: true, deletedAt: true },
    });
  });
});
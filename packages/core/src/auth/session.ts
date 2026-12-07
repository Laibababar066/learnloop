import crypto from 'crypto';
import { prisma } from '../db/client';
import { Role } from '@prisma/client';
import { logAuditEvent } from '../audit/chain';

/**
 * SR-05: Session Security
 * - 256-bit cryptographically random session token
 * - DB stores ONLY SHA-256 hash (tokenHash)
 * - Cookie `__Host-ll_session` (or `ll_session` in dev mode), HttpOnly, Secure, SameSite=Lax, Path=/
 * - Absolute expiry 7 days
 * - Idle expiry 30 min (admin/moderator) / 2h (student)
 * - Session rotation on login and privilege change
 */

export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === 'production' || process.env.ALLOW_INSECURE_DEV_COOKIES !== 'true'
    ? '__Host-ll_session'
    : 'll_session';

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex'); // 256-bit hex token (64 chars)
}

export interface SessionData {
  sessionId: string;
  userId: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: Role;
    verificationStatus: string;
  };
  expiresAt: Date;
  lastActiveAt: Date;
}

export async function createSession({
  userId,
  userAgent,
  ipAddress,
}: {
  userId: string;
  userAgent?: string;
  ipAddress?: string;
}): Promise<{ token: string; session: SessionData }> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7-day absolute

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      verificationStatus: true,
    },
  });

  const session = await prisma.session.create({
    data: {
      userId,
      tokenHash,
      userAgent,
      ipAddress,
      expiresAt,
      lastActiveAt: new Date(),
    },
  });

  return {
    token,
    session: {
      sessionId: session.id,
      userId: user.id,
      user,
      expiresAt: session.expiresAt,
      lastActiveAt: session.lastActiveAt,
    },
  };
}

export async function validateSession(token: string): Promise<SessionData | null> {
  if (!token || token.length < 32) return null;

  const tokenHash = hashSessionToken(token);

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          verificationStatus: true,
          deletedAt: true,
        },
      },
    },
  });

  if (!session || session.user.deletedAt) return null;

  const now = new Date();

  // Check absolute expiry (7 days)
  if (session.expiresAt < now) {
    await prisma.session.delete({ where: { id: session.id } });
    return null;
  }

  // Check idle expiry: 30 minutes for admin/moderator, 2 hours for student
  const idleTimeoutMinutes =
    session.user.role === Role.ADMIN || session.user.role === Role.MODERATOR ? 30 : 120;

  const idleLimit = new Date(session.lastActiveAt.getTime() + idleTimeoutMinutes * 60 * 1000);

  if (now > idleLimit) {
    await prisma.session.delete({ where: { id: session.id } });
    return null;
  }

  // Update lastActiveAt (throttle DB write if updated within 1 minute)
  if (now.getTime() - session.lastActiveAt.getTime() > 60 * 1000) {
    await prisma.session.update({
      where: { id: session.id },
      data: { lastActiveAt: now },
    });
  }

  return {
    sessionId: session.id,
    userId: session.user.id,
    user: {
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.fullName,
      role: session.user.role,
      verificationStatus: session.user.verificationStatus,
    },
    expiresAt: session.expiresAt,
    lastActiveAt: now,
  };
}

/**
 * Session Rotation — creates new session token and deletes old token (session fixation defense)
 */
export async function rotateSession(
  oldToken: string,
  userAgent?: string,
  ipAddress?: string,
): Promise<{ token: string; session: SessionData } | null> {
  const current = await validateSession(oldToken);
  if (!current) return null;

  // Delete old session
  const oldHash = hashSessionToken(oldToken);
  await prisma.session.deleteMany({ where: { tokenHash: oldHash } });

  // Create new session
  return createSession({
    userId: current.userId,
    userAgent,
    ipAddress,
  });
}

export async function revokeSession(sessionId: string, userId: string): Promise<boolean> {
  const result = await prisma.session.deleteMany({
    where: { id: sessionId, userId },
  });

  if (result.count > 0) {
    await logAuditEvent({
      userId,
      action: 'session_revoked',
      targetId: sessionId,
    });
  }

  return result.count > 0;
}

export async function revokeAllUserSessions(userId: string): Promise<number> {
  const result = await prisma.session.deleteMany({
    where: { userId },
  });

  await logAuditEvent({
    userId,
    action: 'logout_everywhere',
    metadata: { revokedCount: result.count },
  });

  return result.count;
}

export interface UserSessionSummary {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  lastActiveAt: Date;
  createdAt: Date;
}

export async function listUserSessions(userId: string): Promise<UserSessionSummary[]> {
  return prisma.session.findMany({
    where: { userId },
    select: {
      id: true,
      userAgent: true,
      ipAddress: true,
      lastActiveAt: true,
      createdAt: true,
    },
    orderBy: { lastActiveAt: 'desc' },
  });
}

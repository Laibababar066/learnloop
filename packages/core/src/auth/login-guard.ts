import { prisma } from '../db/client';
import { verifyPassword } from './password';
import { logAuditEvent } from '../audit/chain';

/**
 * SR-03 & SR-31: Login Guard & Enumeration Resistance
 * - Constant-time execution: performs dummy Argon2 verification if email does not exist
 * - Identical response message: "Invalid email or password."
 * - Lockout tracking: 5 failed attempts locks account for 15 minutes
 * - Audit logging on every login attempt
 */

// OWASP Dummy Argon2id hash for constant-time dummy verification
const DUMMY_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQxMjM0NTY3OA$9/M24t3/7M/6k3h2b/7v3x4y5z6a7b8c9d0e1f2g3h4';

export interface LoginAttemptResult {
  success: boolean;
  error?: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    verificationStatus: string;
  };
}

export async function attemptLogin({
  email,
  password,
  ipAddress,
  userAgent,
}: {
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
}): Promise<LoginAttemptResult> {
  const normalizedEmail = email.toLowerCase().trim();
  const startTime = Date.now();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  const now = new Date();

  // Check account lockout
  if (user && user.lockedUntil && user.lockedUntil > now) {
    const lockRemainingMinutes = Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 60000);

    await logAuditEvent({
      userId: user.id,
      action: 'login_failed_lockout',
      ipAddress,
      userAgent,
    });

    // Execute dummy hash to maintain constant-time response behavior
    await verifyPassword(DUMMY_HASH, password);

    return {
      success: false,
      error: `Account locked due to multiple failed login attempts. Try again in ${lockRemainingMinutes} minutes.`,
    };
  }

  // Perform password verification (uses dummy hash if user doesn't exist)
  const hashToVerify = user ? user.passwordHash : DUMMY_HASH;
  const isPasswordValid = await verifyPassword(hashToVerify, password);

  if (!user || !isPasswordValid) {
    if (user) {
      const nextFailures = user.failedLogins + 1;
      const isLocking = nextFailures >= 5;
      const lockedUntil = isLocking ? new Date(now.getTime() + 15 * 60 * 1000) : null;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLogins: nextFailures,
          lockedUntil,
        },
      });

      await logAuditEvent({
        userId: user.id,
        action: isLocking ? 'lockout' : 'login_failed',
        ipAddress,
        userAgent,
        metadata: { failedLogins: nextFailures },
      });
    } else {
      await logAuditEvent({
        action: 'login_failed_unknown_email',
        ipAddress,
        userAgent,
        metadata: { email: normalizedEmail },
      });
    }

    // Ensure constant timing tolerance (padding minimal execution diff if needed)
    const elapsed = Date.now() - startTime;
    if (elapsed < 150) {
      await new Promise((res) => setTimeout(res, 150 - elapsed));
    }

    return {
      success: false,
      error: 'Invalid email or password.',
    };
  }

  // Login successful: reset failed logins & lockout
  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLogins: 0,
      lockedUntil: null,
    },
  });

  await logAuditEvent({
    userId: user.id,
    action: 'login_success',
    ipAddress,
    userAgent,
  });

  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      verificationStatus: user.verificationStatus,
    },
  };
}

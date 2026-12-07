import { NextResponse } from 'next/server';
import { pipeline, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { signupSchema, type SignupInput } from '@learnloop/core/validation/auth-schemas';
import { validatePasswordStrength, hashPassword } from '@learnloop/core/auth/password';
import { logAuditEvent } from '@learnloop/core/audit/chain';
import { prisma } from '@learnloop/core/db/client';

/**
 * POST /api/auth/signup
 *
 * Create an unverified student account. Student verification starts from the profile.
 * Duplicate registrations preserve the existing account and return the same response.
 */
export const POST = pipeline(
  withRateLimit('signup', 5, 60),
  withCsrf,
  withValidation(signupSchema),
)(async (_req, ctx) => {
  const { email, password, fullName } = ctx.body as SignupInput;

  // SR-01: Validate password strength
  const strength = validatePasswordStrength(password, fullName, email);
  if (!strength.isValid) {
    return NextResponse.json({ error: strength.error }, { status: 400 });
  }

  const passwordHash = await hashPassword(password);
  const { count } = await prisma.user.createMany({
    data: {
      email,
      fullName,
      passwordHash,
      role: 'STUDENT',
      verificationStatus: 'UNVERIFIED',
    },
    skipDuplicates: true,
  });

  await logAuditEvent({
    action: count ? 'signup' : 'signup_duplicate_email',
    ipAddress: ctx.ip,
    userAgent: ctx.userAgent,
  });

  return NextResponse.json({ message: 'Sign in with your email and password.' });
});

import { NextRequest, NextResponse } from 'next/server';
import {
  pipeline,
  withRateLimit,
  withValidation,
  setSessionCookie,
} from '@learnloop/core/pipeline';
import { verifyOtpSchema, type VerifyOtpInput } from '@learnloop/core/validation/auth-schemas';
import { verifyEmailOtp } from '@learnloop/core/auth/otp';
import { createSession } from '@learnloop/core/auth/session';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/auth/verify-otp
 *
 * SR-02: Verify 6-digit OTP, auto-verify university domains (SR-32).
 * On success, creates a session and sets the cookie.
 */
export const POST = pipeline(
  withRateLimit('verify-otp', 10, 60),
  withValidation(verifyOtpSchema),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const { email, otp } = ctx.body as VerifyOtpInput;

  const result = await verifyEmailOtp(email, otp, 'SIGNUP');

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  // Find the user to create a session
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: 'Account not found.' }, { status: 400 });
  }

  // Create session
  const session = await createSession({
    userId: user.id,
    userAgent: ctx.userAgent,
    ipAddress: ctx.ip,
  });

  const response = NextResponse.json({
    message: 'Email verified successfully.',
    isUniversityVerified: result.isUniversityVerified,
    user: {
      id: user.id,
      fullName: user.fullName,
      verificationStatus: result.isUniversityVerified ? 'VERIFIED' : 'UNVERIFIED',
    },
  });

  setSessionCookie(response, session.token);
  return response;
});

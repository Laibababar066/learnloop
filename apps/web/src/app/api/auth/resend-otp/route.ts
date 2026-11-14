import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { resendOtpSchema, type ResendOtpInput } from '@learnloop/core/validation/auth-schemas';
import { sendEmailOtp } from '@learnloop/core/auth/otp';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/auth/resend-otp
 *
 * SR-02: 60-second cooldown enforced by OTP engine.
 * SR-31: Same response whether the email exists or not.
 */
export const POST = pipeline(
  withRateLimit('resend-otp', 3, 60),
  withValidation(resendOtpSchema),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const { email } = ctx.body as ResendOtpInput;

  const result = await sendEmailOtp(email, 'SIGNUP');

  if (!result.success && result.cooldownRemainingSeconds) {
    return NextResponse.json(
      {
        error: result.error,
        cooldownRemainingSeconds: result.cooldownRemainingSeconds,
      },
      { status: 429 },
    );
  }

  // Always return generic success (SR-31)
  return NextResponse.json({
    message: 'If your email is registered, a new verification code has been sent.',
  });
});

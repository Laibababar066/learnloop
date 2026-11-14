import { NextRequest, NextResponse } from 'next/server';
import {
  pipeline,
  withRateLimit,
  withValidation,
  setSessionCookie,
} from '@learnloop/core/pipeline';
import { signupSchema, type SignupInput } from '@learnloop/core/validation/auth-schemas';
import { validatePasswordStrength, hashPassword } from '@learnloop/core/auth/password';
import { sendEmailOtp } from '@learnloop/core/auth/otp';
import { logAuditEvent } from '@learnloop/core/audit/chain';
import { sendEmail } from '@learnloop/core/mail/transport';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/auth/signup
 *
 * SR-31: Identical response whether email exists or not.
 * If email already exists, sends an "account already exists" email instead.
 */
export const POST = pipeline(
  withRateLimit('signup', 5, 60),
  withValidation(signupSchema),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const { email, password, fullName } = ctx.body as SignupInput;

  // SR-01: Validate password strength
  const strength = validatePasswordStrength(password, fullName, email);
  if (!strength.isValid) {
    return NextResponse.json({ error: strength.error }, { status: 400 });
  }

  // Check if user already exists (SR-31: same response either way)
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    // Send "account exists" notification email instead — never reveal to client
    await sendEmail({
      to: email,
      subject: 'LearnLoop Signup Attempt',
      text: `Someone attempted to create an account with your email address. If this was you, please log in instead. If you forgot your password, use the reset link.`,
      html: `
        <div style="font-family: sans-serif; background-color: #FAF7F2; padding: 24px; color: #16140F;">
          <h2 style="font-family: serif;">Signup Attempt</h2>
          <p style="font-size: 14px; color: #6B655A;">Someone tried to create a LearnLoop account with this email. If this was you, you can <strong>log in</strong> with your existing account or <strong>reset your password</strong>.</p>
        </div>
      `,
    });

    await logAuditEvent({
      action: 'signup_duplicate_email',
      metadata: { email },
      ipAddress: ctx.ip,
      userAgent: ctx.userAgent,
    });

    // Same response as success — SR-31
    return NextResponse.json({
      message: 'Check your email for a verification code.',
      email,
    });
  }

  // Create user
  const passwordHash = await hashPassword(password);

  await prisma.user.create({
    data: {
      email,
      fullName,
      passwordHash,
    },
  });

  // Send OTP
  const otpResult = await sendEmailOtp(email, 'SIGNUP');
  if (!otpResult.success) {
    // Shouldn't happen on first signup, but handle gracefully
    return NextResponse.json({ error: otpResult.error }, { status: 429 });
  }

  await logAuditEvent({
    action: 'signup',
    metadata: { email },
    ipAddress: ctx.ip,
    userAgent: ctx.userAgent,
  });

  return NextResponse.json({
    message: 'Check your email for a verification code.',
    email,
  });
});

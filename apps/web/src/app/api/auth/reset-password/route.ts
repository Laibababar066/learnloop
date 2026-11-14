import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from '@learnloop/core/validation/auth-schemas';
import { confirmPasswordReset } from '@learnloop/core/auth/reset';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/auth/reset-password
 *
 * SR-04: Single-use hashed token, invalidates all sessions on success.
 */
export const POST = pipeline(
  withRateLimit('reset-password', 5, 60),
  withValidation(resetPasswordSchema),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const { token, password } = ctx.body as ResetPasswordInput;

  const result = await confirmPasswordReset(token, password);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    message: 'Password reset successfully. Please log in with your new password.',
  });
});

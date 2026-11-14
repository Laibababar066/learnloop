import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from '@learnloop/core/validation/auth-schemas';
import { requestPasswordReset } from '@learnloop/core/auth/reset';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/auth/forgot-password
 *
 * SR-04 & SR-31: Generic response regardless of email existence.
 */
export const POST = pipeline(
  withRateLimit('forgot-password', 3, 60),
  withValidation(forgotPasswordSchema),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const { email } = ctx.body as ForgotPasswordInput;

  const result = await requestPasswordReset(email);

  return NextResponse.json({ message: result.message });
});

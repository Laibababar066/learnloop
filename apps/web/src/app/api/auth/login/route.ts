import { NextRequest, NextResponse } from 'next/server';
import {
  pipeline,
  withRateLimit,
  withValidation,
  setSessionCookie,
} from '@learnloop/core/pipeline';
import { loginSchema, type LoginInput } from '@learnloop/core/validation/auth-schemas';
import { attemptLogin } from '@learnloop/core/auth/login-guard';
import { createSession } from '@learnloop/core/auth/session';
import { generateCsrfToken } from '@learnloop/core/security/csrf';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/auth/login
 *
 * SR-03: Progressive lockout. SR-31: Enumeration-resistant errors.
 * On success, creates session and rotates cookie (session fixation defense).
 */
export const POST = pipeline(
  withRateLimit('login', 10, 60),
  withValidation(loginSchema),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const { email, password } = ctx.body as LoginInput;

  const result = await attemptLogin({
    email,
    password,
    ipAddress: ctx.ip,
    userAgent: ctx.userAgent,
  });

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  // Create new session (rotation: no old token to carry over)
  const session = await createSession({
    userId: result.user!.id,
    userAgent: ctx.userAgent,
    ipAddress: ctx.ip,
  });

  const csrfToken = generateCsrfToken(session.token);

  const response = NextResponse.json({
    message: 'Login successful.',
    user: result.user,
    csrfToken,
  });

  setSessionCookie(response, session.token);
  return response;
});

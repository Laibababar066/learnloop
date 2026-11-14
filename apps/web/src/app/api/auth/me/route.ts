import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { pipeline, withAuth } from '@learnloop/core/pipeline';
import { SESSION_COOKIE_NAME } from '@learnloop/core/auth/session';
import { generateCsrfToken } from '@learnloop/core/security/csrf';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * GET /api/auth/me
 *
 * Returns current user data and a fresh CSRF token.
 * Used by client components to bootstrap auth state.
 */
export const GET = pipeline(withAuth)(async (req: NextRequest, ctx: PipelineContext) => {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? '';
  const csrfToken = generateCsrfToken(sessionToken);

  return NextResponse.json({
    user: ctx.session!.user,
    csrfToken,
  });
});

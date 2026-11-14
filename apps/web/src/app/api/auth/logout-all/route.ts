import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, clearSessionCookie } from '@learnloop/core/pipeline';
import { revokeAllUserSessions } from '@learnloop/core/auth/session';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/auth/logout-all
 *
 * Revokes all sessions for the current user.
 */
export const POST = pipeline(
  withAuth,
  withCsrf,
)(async (req: NextRequest, ctx: PipelineContext) => {
  const count = await revokeAllUserSessions(ctx.session!.userId);

  const response = NextResponse.json({
    message: `Logged out of ${count} session(s).`,
    revokedCount: count,
  });
  clearSessionCookie(response);
  return response;
});

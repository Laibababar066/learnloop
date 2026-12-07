import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth } from '@learnloop/core/pipeline';
import { listUserSessions, type UserSessionSummary } from '@learnloop/core/auth/session';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * GET /api/auth/sessions
 *
 * Lists all active sessions for the current user.
 */
export const GET = pipeline(withAuth)(async (req: NextRequest, ctx: PipelineContext) => {
  const sessions = await listUserSessions(ctx.session!.userId);

  // Mark the current session
  const sessionsWithCurrent = sessions.map((s: UserSessionSummary) => ({
    ...s,
    isCurrent: s.id === ctx.session!.sessionId,
  }));

  return NextResponse.json({ sessions: sessionsWithCurrent });
});

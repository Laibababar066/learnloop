import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf } from '@learnloop/core/pipeline';
import { revokeSession } from '@learnloop/core/auth/session';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * DELETE /api/auth/sessions/[id]
 *
 * Revokes a specific session by ID (must belong to the current user).
 */
export const DELETE = pipeline(
  withAuth,
  withCsrf,
)(async (req: NextRequest, ctx: PipelineContext) => {
  // Extract session ID from URL pathname
  const url = new URL(req.url);
  const segments = url.pathname.split('/');
  const sessionId = segments[segments.length - 1];

  if (!sessionId) {
    return NextResponse.json({ error: 'Session ID required.' }, { status: 400 });
  }

  const revoked = await revokeSession(sessionId, ctx.session!.userId);

  if (!revoked) {
    return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  }

  return NextResponse.json({ message: 'Session revoked.' });
});

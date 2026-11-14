import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { pipeline, withAuth, withCsrf, clearSessionCookie } from '@learnloop/core/pipeline';
import { SESSION_COOKIE_NAME, validateSession } from '@learnloop/core/auth/session';
import { logAuditEvent } from '@learnloop/core/audit/chain';
import { prisma } from '@learnloop/core/db/client';
import crypto from 'crypto';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/auth/logout
 *
 * Deletes the current session and clears the cookie.
 */
export const POST = pipeline(
  withAuth,
  withCsrf,
)(async (req: NextRequest, ctx: PipelineContext) => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await prisma.session.deleteMany({ where: { tokenHash } });

    await logAuditEvent({
      userId: ctx.session!.userId,
      action: 'logout',
      ipAddress: ctx.ip,
      userAgent: ctx.userAgent,
    });
  }

  const response = NextResponse.json({ message: 'Logged out.' });
  clearSessionCookie(response);
  return response;
});

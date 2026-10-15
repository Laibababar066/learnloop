import { NextRequest, NextResponse } from 'next/server';
import { revokeSession } from '@learnloop/core';
import { clearAdminSessionCookie, getAdminMutationSession } from '../../../../lib/admin-auth';

export async function POST(req: NextRequest) {
  const current = await getAdminMutationSession(req);
  if (!current) return NextResponse.json({ error: 'Request is not authorized.' }, { status: 403 });
  await revokeSession(current.session.sessionId, current.session.userId);
  return clearAdminSessionCookie(NextResponse.json({ ok: true }));
}
import { NextRequest, NextResponse } from 'next/server';
import { generateCsrfToken } from '@learnloop/core';
import { getAdminRequestSession } from '../../../../lib/admin-auth';

export async function GET(req: NextRequest) {
  const current = await getAdminRequestSession(req);
  if (!current) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  return NextResponse.json({
    user: current.session.user,
    csrfToken: generateCsrfToken(current.token),
  });
}
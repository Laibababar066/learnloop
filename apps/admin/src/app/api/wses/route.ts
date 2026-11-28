import { NextRequest, NextResponse } from 'next/server';
import { calculateWses, WSES_REQUIREMENTS } from '@learnloop/core';
import { getAdminRequestSession } from '../../../lib/admin-auth';

export async function GET(req: NextRequest) {
  const auth = await getAdminRequestSession(req);
  if (!auth) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  if (!['MODERATOR', 'ADMIN'].includes(auth.session.user.role)) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  return NextResponse.json({
    assessment: calculateWses(),
    requirements: WSES_REQUIREMENTS,
  });
}

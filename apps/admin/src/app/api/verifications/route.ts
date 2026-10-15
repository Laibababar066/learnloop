import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@learnloop/core/db/client';
import { getAdminRequestSession } from '../../../lib/admin-auth';

export async function GET(req: NextRequest) {
  const current = await getAdminRequestSession(req);
  if (!current) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const requests = await prisma.studentVerificationRequest.findMany({
    where: { status: 'PENDING' },
    orderBy: { createdAt: 'asc' },
    take: 100,
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          university: { select: { name: true, shortName: true } },
        },
      },
    },
  });
  return NextResponse.json({ requests });
}
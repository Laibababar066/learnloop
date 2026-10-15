import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@learnloop/core/db/client';
import { getAdminRequestSession } from '../../../../lib/admin-auth';

export async function GET(req: NextRequest) {
  const current = await getAdminRequestSession(req);
  if (!current) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const resources = await prisma.resource.findMany({
    where: { status: { in: ['QUARANTINED', 'PENDING_REVIEW'] } },
    orderBy: { createdAt: 'asc' },
    take: 50,
    select: {
      id: true,
      title: true,
      description: true,
      topic: true,
      semester: true,
      priceMinor: true,
      status: true,
      createdAt: true,
      owner: { select: { id: true, fullName: true, email: true } },
      course: {
        select: {
          code: true,
          name: true,
          university: { select: { shortName: true } },
        },
      },
      files: {
        select: { id: true, filename: true, mime: true, sizeBytes: true, scanStatus: true },
      },
    },
  });

  return NextResponse.json({ resources });
}
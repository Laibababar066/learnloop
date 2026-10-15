import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@learnloop/core/db/client';
import { getAdminRequestSession } from '../../../lib/admin-auth';

export async function GET(req: NextRequest) {
  const current = await getAdminRequestSession(req);
  if (!current) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const reports = await prisma.report.findMany({
    where: { status: { in: ['PENDING', 'UNDER_REVIEW'] } },
    orderBy: { createdAt: 'asc' },
    take: 100,
    include: { reporter: { select: { fullName: true, email: true } } },
  });
  return NextResponse.json({
    items: reports.map((report) => ({
      id: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      details: report.details,
      status: report.status,
      createdAt: report.createdAt,
      reporter: report.reporter,
    })),
  });
}
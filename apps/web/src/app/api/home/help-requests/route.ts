import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@learnloop/core/db/client';

/**
 * GET /api/home/help-requests
 *
 * Returns max 3 open help requests from any university.
 * Public endpoint: no auth required.
 */
export async function GET(_req: NextRequest) {
  const helpRequests = await prisma.helpRequest.findMany({
    where: {
      status: { in: ['OPEN', 'HAS_RESPONSES'] },
    },
    include: {
      requester: {
        select: {
          fullName: true,
          university: {
            select: { shortName: true },
          },
        },
      },
      course: {
        select: {
          name: true,
          university: {
            select: { shortName: true },
          },
        },
      },
      _count: {
        select: { responses: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 3,
  });

  const items = helpRequests.map((hr) => ({
    id: hr.id,
    title: hr.title,
    status: hr.status,
    courseName: hr.course.name,
    universityShortName: hr.course.university.shortName,
    responseCount: hr._count.responses,
    createdAt: hr.createdAt,
  }));

  return NextResponse.json({ items });
}

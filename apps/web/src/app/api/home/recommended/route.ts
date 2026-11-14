import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';

/**
 * GET /api/home/recommended
 *
 * Returns max 3 recommended items based on user's courses/semester.
 * Cross-university: shows relevant resources from OTHER universities.
 * Falls back to popular/recent published resources if user has no courses.
 *
 * Public endpoint: works without auth (generic recommendations).
 */
export async function GET(_req: NextRequest) {
  const session = await getSessionFromCookies();

  let resources;

  if (session?.userId) {
    // Get user's university and semester for personalized recommendations
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        universityId: true,
        semester: true,
        programId: true,
      },
    });

    if (user?.universityId && user?.semester) {
      // Find courses at the user's semester level, then get resources from OTHER universities
      resources = await prisma.resource.findMany({
        where: {
          status: 'PUBLISHED',
          semester: {
            in: [user.semester, user.semester - 1, user.semester + 1], // ±1 semester range
          },
          // Exclude user's own university to emphasize cross-university discovery
          course: {
            universityId: { not: user.universityId },
          },
        },
        include: {
          owner: {
            select: { fullName: true, verificationStatus: true },
          },
          course: {
            select: {
              name: true,
              code: true,
              university: {
                select: { shortName: true, name: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 3,
      });
    }
  }

  // Fallback: recent popular resources
  if (!resources || resources.length === 0) {
    resources = await prisma.resource.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        owner: {
          select: { fullName: true, verificationStatus: true },
        },
        course: {
          select: {
            name: true,
            code: true,
            university: {
              select: { shortName: true, name: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });
  }

  const items = resources.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    topic: r.topic,
    semester: r.semester,
    priceMinor: r.priceMinor,
    ownerName: r.owner.fullName,
    ownerVerificationStatus: r.owner.verificationStatus,
    courseName: r.course.name,
    courseCode: r.course.code,
    universityShortName: r.course.university.shortName,
  }));

  return NextResponse.json({ items });
}

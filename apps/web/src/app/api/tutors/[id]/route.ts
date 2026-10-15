import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@learnloop/core/db/client';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Tutor not found.' }, { status: 404 });
  const profile = await prisma.tutorProfile.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          verificationStatus: true,
          university: { select: { name: true, shortName: true } },
        },
      },
      subjects: { include: { course: { select: { name: true } } } },
    },
  });
  if (!profile) return NextResponse.json({ error: 'Tutor not found.' }, { status: 404 });
  const reviews = await prisma.review.aggregate({
    where: { targetId: profile.userId, isFlagged: false },
    _avg: { rating: true },
    _count: { id: true },
  });

  return NextResponse.json({
    tutor: {
      id: profile.id,
      userId: profile.userId,
      headline: profile.headline,
      bio: profile.bio,
      hourlyRateMinor: profile.hourlyRateMinor,
      isAvailable: profile.isAvailable,
      isVerifiedTutor: profile.isVerifiedTutor,
      userName: profile.user.fullName,
      userVerificationStatus: profile.user.verificationStatus,
      universityShortName: profile.user.university?.shortName ?? '',
      universityName: profile.user.university?.name ?? '',
      subjects: profile.subjects.map((subject) => subject.course.name),
      avgRating: reviews._avg.rating,
      reviewCount: reviews._count.id,
    },
  });
}
import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { tutorProfileSchema } from '@learnloop/core/validation/profile-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const PUT = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('tutor-profile', 5, 3600),
  withValidation(tutorProfileSchema),
)(async (_req: NextRequest, ctx: PipelineContext) => {
  if (ctx.session!.user.verificationStatus !== 'VERIFIED') {
    return NextResponse.json({ error: 'Verify your student account before offering a skill.' }, { status: 403 });
  }
  const body = ctx.body as {
    headline: string;
    bio: string;
    hourlyRateMinor: number;
    courseIds: string[];
    isAvailable: boolean;
  };
  const courses = await prisma.course.findMany({
    where: { id: { in: body.courseIds } },
    select: { id: true },
  });
  if (courses.length !== new Set(body.courseIds).size) {
    return NextResponse.json({ error: 'One or more selected courses could not be found.' }, { status: 400 });
  }

  const profile = await prisma.tutorProfile.upsert({
    where: { userId: ctx.session!.userId },
    create: {
      userId: ctx.session!.userId,
      headline: body.headline,
      bio: body.bio,
      hourlyRateMinor: body.hourlyRateMinor,
      isAvailable: body.isAvailable,
      subjects: { create: body.courseIds.map((courseId) => ({ courseId })) },
    },
    update: {
      headline: body.headline,
      bio: body.bio,
      hourlyRateMinor: body.hourlyRateMinor,
      isAvailable: body.isAvailable,
      subjects: {
        deleteMany: {},
        create: body.courseIds.map((courseId) => ({ courseId })),
      },
    },
    select: { id: true, isAvailable: true, isVerifiedTutor: true },
  });
  return NextResponse.json({ tutor: profile }, { status: 200 });
});
import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { tutorBookingSchema } from '@learnloop/core/validation/profile-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('tutor-booking', 5, 3600),
  withValidation(tutorBookingSchema),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const id = new URL(req.url).pathname.split('/').at(-2);
  if (!id || !/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Tutor not found.' }, { status: 404 });
  if (ctx.session!.user.verificationStatus !== 'VERIFIED') {
    return NextResponse.json({ error: 'Verify your student account before booking a tutor.' }, { status: 403 });
  }
  const body = ctx.body as { scheduledAt: string; durationMinutes: number };
  const scheduledAt = new Date(body.scheduledAt);
  if (scheduledAt.getTime() < Date.now() + 5 * 60 * 1000) {
    return NextResponse.json({ error: 'Choose a time at least five minutes from now.' }, { status: 400 });
  }

  const profile = await prisma.tutorProfile.findUnique({
    where: { id },
    select: { userId: true, isAvailable: true, isVerifiedTutor: true, hourlyRateMinor: true, subjects: { select: { courseId: true } } },
  });
  if (!profile || !profile.isAvailable || !profile.isVerifiedTutor) {
    return NextResponse.json({ error: 'This tutor is not available for booking.' }, { status: 404 });
  }
  if (profile.userId === ctx.session!.userId) {
    return NextResponse.json({ error: 'You can’t book your own session.' }, { status: 400 });
  }
  const courseId = profile.subjects[0]?.courseId;
  if (!courseId) return NextResponse.json({ error: 'This tutor has no bookable subjects.' }, { status: 409 });

  const amountMinor = Math.ceil((profile.hourlyRateMinor * body.durationMinutes) / 60);
  const booking = await prisma.sessionBooking.create({
    data: {
      studentId: ctx.session!.userId,
      tutorId: profile.userId,
      courseId,
      scheduledAt,
      durationMinutes: body.durationMinutes,
      amountMinor,
    },
    select: { id: true, status: true, amountMinor: true, scheduledAt: true },
  });
  return NextResponse.json({ booking }, { status: 201 });
});
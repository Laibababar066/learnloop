import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const GET = pipeline(withAuth)(async (_req: NextRequest, ctx: PipelineContext) => {
  const userId = ctx.session!.userId;
  const bookings = await prisma.sessionBooking.findMany({
    where: { OR: [{ studentId: userId }, { tutorId: userId }] },
    orderBy: { scheduledAt: 'desc' },
    take: 100,
    include: {
      student: { select: { id: true, fullName: true } },
      tutor: { select: { id: true, fullName: true } },
      course: { select: { name: true } },
    },
  });
  const reviews = await prisma.review.findMany({
    where: {
      interactionType: 'TUTOR_SESSION',
      interactionId: { in: bookings.map((booking) => booking.id) },
      authorId: userId,
    },
    select: { interactionId: true },
  });
  const reviewed = new Set(reviews.map((review) => review.interactionId));

  return NextResponse.json({
    items: bookings.map((booking) => {
      const isStudent = booking.studentId === userId;
      return {
        id: booking.id,
        status: booking.status,
        scheduledAt: booking.scheduledAt,
        durationMinutes: booking.durationMinutes,
        amountMinor: booking.amountMinor,
        courseName: booking.course.name,
        tutorName: isStudent ? booking.tutor.fullName : booking.student.fullName,
        tutorId: booking.tutorId,
        isStudent,
        hasReviewed: reviewed.has(booking.id),
      };
    }),
  });
});
import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { bookingStatusSchema } from '@learnloop/core/validation/profile-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const PATCH = pipeline(withAuth, withCsrf, withRateLimit('booking-status', 10, 60), withValidation(bookingStatusSchema))(
  async (req: NextRequest, ctx: PipelineContext) => {
    const id = new URL(req.url).pathname.split('/').at(-2);
    if (!id || !/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
    const { status } = ctx.body as { status: 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED' };
    const booking = await prisma.sessionBooking.findUnique({ where: { id } });
    if (!booking) return NextResponse.json({ error: 'Session not found.' }, { status: 404 });

    const userId = ctx.session!.userId;
    const isStudent = booking.studentId === userId;
    const isTutor = booking.tutorId === userId;
    const allowed =
      (status === 'ACCEPTED' || status === 'REJECTED')
        ? isTutor && booking.status === 'PENDING'
        : status === 'CANCELLED'
          ? isStudent && booking.status === 'PENDING'
          : (isStudent || isTutor) && booking.status === 'ACCEPTED' && booking.scheduledAt <= new Date();
    if (!allowed) return NextResponse.json({ error: 'That session status change is not allowed.' }, { status: 403 });

    if (status === 'ACCEPTED') {
      await prisma.$transaction(async (tx) => {
        await tx.sessionBooking.update({ where: { id }, data: { status } });
        await tx.conversation.upsert({
          where: { sessionBookingId: id },
          update: {},
          create: {
            sessionBookingId: id,
            participants: { create: [{ userId: booking.studentId }, { userId: booking.tutorId }] },
          },
        });
      });
    } else {
      await prisma.sessionBooking.update({ where: { id }, data: { status } });
    }
    return NextResponse.json({ status });
  },
);
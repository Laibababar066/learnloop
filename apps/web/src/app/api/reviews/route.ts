import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { reviewCreateSchema } from '@learnloop/core/validation/profile-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const POST = pipeline(withAuth, withCsrf, withRateLimit('review-create', 10, 3600), withValidation(reviewCreateSchema))(
  async (_req: NextRequest, ctx: PipelineContext) => {
    const body = ctx.body as {
      interactionType: 'TUTOR_SESSION' | 'HELP_REQUEST' | 'RESOURCE_PURCHASE';
      interactionId: string;
      rating: number;
      comment: string;
    };
    let targetId: string | null = null;
    if (body.interactionType === 'TUTOR_SESSION') {
      const booking = await prisma.sessionBooking.findUnique({
        where: { id: body.interactionId },
        select: { studentId: true, tutorId: true, status: true },
      });
      if (booking?.status === 'COMPLETED') {
        if (booking.studentId === ctx.session!.userId) targetId = booking.tutorId;
        else if (booking.tutorId === ctx.session!.userId) targetId = booking.studentId;
      }
    }
    if (body.interactionType === 'HELP_REQUEST') {
      const request = await prisma.helpRequest.findUnique({
        where: { id: body.interactionId },
        include: { responses: { where: { isAccepted: true }, select: { helperId: true } } },
      });
      if (request?.status === 'COMPLETED') {
        const helperId = request.responses[0]?.helperId;
        if (request.requesterId === ctx.session!.userId) targetId = helperId ?? null;
        else if (helperId === ctx.session!.userId) targetId = request.requesterId;
      }
    }
    if (body.interactionType === 'RESOURCE_PURCHASE') {
      const order = await prisma.order.findFirst({
        where: { id: body.interactionId, status: 'PAID' },
        select: { buyerId: true, sellerId: true },
      });
      if (order?.buyerId === ctx.session!.userId) targetId = order.sellerId;
      else if (order?.sellerId === ctx.session!.userId) targetId = order.buyerId;
    }
    if (!targetId || targetId === ctx.session!.userId) {
      return NextResponse.json({ error: 'Reviews are only available after a completed interaction.' }, { status: 403 });
    }

    try {
      const review = await prisma.review.create({
        data: {
          interactionType: body.interactionType,
          interactionId: body.interactionId,
          authorId: ctx.session!.userId,
          targetId,
          rating: body.rating,
          comment: body.comment,
        },
        select: { id: true, rating: true, createdAt: true },
      });
      return NextResponse.json({ review }, { status: 201 });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        return NextResponse.json({ error: 'You’ve already reviewed this interaction.' }, { status: 409 });
      }
      throw error;
    }
  },
);
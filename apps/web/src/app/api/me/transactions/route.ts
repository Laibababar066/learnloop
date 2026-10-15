import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const GET = pipeline(withAuth)(async (_req: NextRequest, ctx: PipelineContext) => {
  const transactions = await prisma.transaction.findMany({
    where: { order: { OR: [{ buyerId: ctx.session!.userId }, { sellerId: ctx.session!.userId }] } },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      order: {
        select: {
          resource: { select: { title: true } },
          sessionBooking: { select: { course: { select: { name: true } } } },
        },
      },
    },
  });
  return NextResponse.json({
    items: transactions.map((transaction) => ({
      id: transaction.id,
      amountMinor: transaction.amountMinor,
      status: transaction.status,
      type: transaction.type,
      createdAt: transaction.createdAt,
      title: transaction.order.resource?.title ?? transaction.order.sessionBooking?.course.name ?? 'LearnLoop transaction',
    })),
  });
});
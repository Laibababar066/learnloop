import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const GET = pipeline(withAuth)(async (_req: NextRequest, ctx: PipelineContext) => {
  const conversations = await prisma.conversation.findMany({
    where: { participants: { some: { userId: ctx.session!.userId } } },
    orderBy: { updatedAt: 'desc' },
    take: 50,
    include: {
      participants: {
        where: { userId: { not: ctx.session!.userId } },
        take: 1,
        select: { user: { select: { id: true, fullName: true } } },
      },
      messages: { orderBy: { createdAt: 'desc' }, take: 1, select: { content: true, createdAt: true } },
      helpRequest: { select: { title: true } },
      sessionBooking: { select: { course: { select: { name: true } } } },
    },
  });

  return NextResponse.json({
    items: conversations.map((conversation) => ({
      id: conversation.id,
      participantName: conversation.participants[0]?.user.fullName ?? 'LearnLoop student',
      participantId: conversation.participants[0]?.user.id ?? '',
      title: conversation.helpRequest?.title ?? conversation.sessionBooking?.course.name ?? 'Study session',
      lastMessage: conversation.messages[0]?.content ?? '',
      updatedAt: conversation.messages[0]?.createdAt ?? conversation.updatedAt,
      unreadCount: 0,
    })),
  });
});
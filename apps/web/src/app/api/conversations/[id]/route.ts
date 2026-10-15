import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const GET = pipeline(withAuth)(async (req: NextRequest, ctx: PipelineContext) => {
  const id = new URL(req.url).pathname.split('/').at(-1);
  if (!id || !/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  const conversation = await prisma.conversation.findFirst({
    where: { id, participants: { some: { userId: ctx.session!.userId } } },
    include: {
      participants: {
        where: { userId: { not: ctx.session!.userId } },
        take: 1,
        select: { user: { select: { id: true, fullName: true } } },
      },
      messages: {
        orderBy: { createdAt: 'asc' },
        take: 100,
        select: { id: true, content: true, senderId: true, createdAt: true },
      },
      helpRequest: { select: { title: true } },
      sessionBooking: { select: { course: { select: { name: true } } } },
    },
  });
  if (!conversation) return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  return NextResponse.json({
    conversation: {
      id: conversation.id,
      title: conversation.helpRequest?.title ?? conversation.sessionBooking?.course.name ?? 'Study session',
      participant: conversation.participants[0]?.user ?? { id: '', fullName: 'LearnLoop student' },
      messages: conversation.messages,
    },
  });
});
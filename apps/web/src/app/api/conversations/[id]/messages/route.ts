import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { createMessageSchema } from '@learnloop/core/validation/help-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * GET /api/conversations/[id]/messages
 *
 * Returns paginated messages for a conversation.
 * Requires the requesting user to be a participant (SR-08).
 */
export const GET = pipeline(withAuth)(async (req: NextRequest, ctx: PipelineContext) => {
  const id = new URL(req.url).pathname.split('/').at(-2);
  if (!id || !/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });

  // SR-08: verify participant
  const conversation = await prisma.conversation.findFirst({
    where: { id, participants: { some: { userId: ctx.session!.userId } } },
    select: { id: true },
  });
  if (!conversation) return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });

  const url = new URL(req.url);
  const cursor = url.searchParams.get('cursor') ?? undefined;
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') ?? '50', 10) || 50, 1), 100);

  const messages = await prisma.message.findMany({
    where: { conversationId: id },
    orderBy: { createdAt: 'asc' },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      content: true,
      senderId: true,
      createdAt: true,
      sender: { select: { fullName: true } },
    },
  });

  const hasMore = messages.length > limit;
  const items = messages.slice(0, limit);

  return NextResponse.json({
    messages: items.map((m) => ({
      id: m.id,
      content: m.content,
      senderId: m.senderId,
      senderName: m.sender.fullName,
      createdAt: m.createdAt,
    })),
    nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
  });
});

export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('message-send', 30, 60),
  withValidation(createMessageSchema),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const id = new URL(req.url).pathname.split('/').at(-2);
  if (!id || !/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  const conversation = await prisma.conversation.findFirst({
    where: { id, participants: { some: { userId: ctx.session!.userId } } },
    select: { id: true, participants: { select: { userId: true } } },
  });
  if (!conversation || conversation.participants.length !== 2) {
    return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  }
  const otherUserId = conversation.participants.find((participant) => participant.userId !== ctx.session!.userId)?.userId;
  if (!otherUserId) return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  const blocked = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: ctx.session!.userId, blockedId: otherUserId },
        { blockerId: otherUserId, blockedId: ctx.session!.userId },
      ],
    },
    select: { id: true },
  });
  if (blocked) return NextResponse.json({ error: 'Messaging is unavailable for this conversation.' }, { status: 403 });

  const body = ctx.body as { content: string };
  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: { conversationId: id, senderId: ctx.session!.userId, content: body.content },
      select: { id: true, content: true, senderId: true, createdAt: true },
    });
    await tx.conversation.update({ where: { id }, data: { updatedAt: new Date() } });
    return created;
  });
  return NextResponse.json({ message }, { status: 201 });
});
import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  const session = await getSessionFromCookies();
  const request = await prisma.helpRequest.findUnique({
    where: { id },
    include: {
      requester: { select: { id: true, fullName: true } },
      course: { select: { id: true, name: true, code: true, university: { select: { shortName: true } } } },
      conversation: { select: { id: true } },
      responses: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          message: true,
          isAccepted: true,
          createdAt: true,
          helper: { select: { id: true, fullName: true, verificationStatus: true } },
        },
      },
    },
  });
  if (!request) return NextResponse.json({ error: 'Request not found.' }, { status: 404 });

  const acceptedHelper = request.responses.find((response) => response.isAccepted)?.helper.id;
  const isParticipant = Boolean(session && (session.userId === request.requesterId || session.userId === acceptedHelper));
  if (!['OPEN', 'HAS_RESPONSES'].includes(request.status) && !isParticipant) {
    return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  }

  return NextResponse.json({
    request: {
      id: request.id,
      title: request.title,
      details: request.details,
      status: request.status,
      requester: request.requester,
      requesterId: request.requesterId,
      course: request.course,
      createdAt: request.createdAt,
      responses: request.responses,
      conversationId: request.conversation?.id ?? null,
      viewerId: session?.userId ?? null,
    },
  });
}
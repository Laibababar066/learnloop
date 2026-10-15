import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { acceptHelpResponseSchema } from '@learnloop/core/validation/help-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const POST = pipeline(withAuth, withCsrf, withRateLimit('help-accept', 10, 60), withValidation(acceptHelpResponseSchema))(
  async (req: NextRequest, ctx: PipelineContext) => {
    const id = new URL(req.url).pathname.split('/').at(-2);
    if (!id || !/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
    const body = ctx.body as { responseId: string };
    const request = await prisma.helpRequest.findUnique({
      where: { id },
      include: { responses: { where: { id: body.responseId }, select: { id: true, helperId: true } } },
    });
    const selected = request?.responses[0];
    if (!request || request.requesterId !== ctx.session!.userId) {
      return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
    }
    if (!['OPEN', 'HAS_RESPONSES'].includes(request.status) || !selected || selected.helperId === request.requesterId) {
      return NextResponse.json({ error: 'That response can’t be accepted.' }, { status: 409 });
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.helpRequest.update({ where: { id }, data: { status: 'ACCEPTED' } });
      await tx.helpResponse.update({ where: { id: selected.id }, data: { isAccepted: true } });
      const conversation = await tx.conversation.create({
        data: {
          helpRequestId: id,
          participants: {
            create: [
              { userId: request.requesterId },
              { userId: selected.helperId },
            ],
          },
        },
        select: { id: true },
      });
      return conversation;
    });
    return NextResponse.json({ conversationId: result.id });
  },
);
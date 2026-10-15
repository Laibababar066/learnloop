import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { closeHelpRequestSchema } from '@learnloop/core/validation/help-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const POST = pipeline(withAuth, withCsrf, withRateLimit('help-status', 10, 60), withValidation(closeHelpRequestSchema))(
  async (req: NextRequest, ctx: PipelineContext) => {
    const id = new URL(req.url).pathname.split('/').at(-2);
    if (!id || !/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
    const body = ctx.body as { status: 'COMPLETED' | 'CLOSED' };
    const request = await prisma.helpRequest.findUnique({
      where: { id },
      include: { responses: { where: { isAccepted: true }, select: { helperId: true } } },
    });
    if (!request) return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
    const isOwner = request.requesterId === ctx.session!.userId;
    const acceptedHelper = request.responses[0]?.helperId;
    const isHelper = acceptedHelper === ctx.session!.userId;
    const allowed = body.status === 'CLOSED'
      ? isOwner && ['OPEN', 'HAS_RESPONSES', 'COMPLETED'].includes(request.status)
      : (isOwner || isHelper) && request.status === 'ACCEPTED';
    if (!allowed) return NextResponse.json({ error: 'That status change is not allowed.' }, { status: 403 });
    const updated = await prisma.helpRequest.update({ where: { id }, data: { status: body.status }, select: { status: true } });
    return NextResponse.json({ status: updated.status });
  },
);
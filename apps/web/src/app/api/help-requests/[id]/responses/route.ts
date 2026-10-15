import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { createHelpResponseSchema } from '@learnloop/core/validation/help-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('help-response', 10, 3600),
  withValidation(createHelpResponseSchema),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const id = new URL(req.url).pathname.split('/').at(-2);
  if (!id || !/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  if (ctx.session!.user.verificationStatus !== 'VERIFIED') {
    return NextResponse.json({ error: 'Verify your student account before responding.' }, { status: 403 });
  }
  const body = ctx.body as { message: string };
  const request = await prisma.helpRequest.findUnique({ where: { id }, select: { id: true, requesterId: true, status: true } });
  if (!request || !['OPEN', 'HAS_RESPONSES'].includes(request.status)) {
    return NextResponse.json({ error: 'This request is no longer accepting responses.' }, { status: 404 });
  }
  if (request.requesterId === ctx.session!.userId) {
    return NextResponse.json({ error: 'You can’t respond to your own request.' }, { status: 403 });
  }
  const response = await prisma.$transaction(async (tx) => {
    const created = await tx.helpResponse.create({
      data: { helpRequestId: id, helperId: ctx.session!.userId, message: body.message },
      select: { id: true, message: true, createdAt: true },
    });
    await tx.helpRequest.update({ where: { id }, data: { status: 'HAS_RESPONSES' } });
    return created;
  });
  return NextResponse.json({ response }, { status: 201 });
});
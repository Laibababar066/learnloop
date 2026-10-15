import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { reportSchema } from '@learnloop/core/validation/profile-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('report-create', 10, 3600),
  withValidation(reportSchema),
)(async (_req: NextRequest, ctx: PipelineContext) => {
  const body = ctx.body as {
    targetType: 'USER' | 'RESOURCE' | 'MESSAGE' | 'REVIEW';
    targetId: string;
    reason: string;
    details: string;
  };
  const targetExists = body.targetType === 'USER'
    ? await prisma.user.findUnique({ where: { id: body.targetId }, select: { id: true } })
    : body.targetType === 'RESOURCE'
      ? await prisma.resource.findUnique({ where: { id: body.targetId }, select: { id: true } })
      : body.targetType === 'MESSAGE'
        ? await prisma.message.findUnique({ where: { id: body.targetId }, select: { id: true } })
        : await prisma.review.findUnique({ where: { id: body.targetId }, select: { id: true } });
  if (!targetExists) return NextResponse.json({ error: 'Reported content could not be found.' }, { status: 404 });
  const report = await prisma.report.create({
    data: {
      reporterId: ctx.session!.userId,
      targetType: body.targetType,
      targetId: body.targetId,
      reason: body.reason,
      details: body.details || null,
    },
    select: { id: true, status: true },
  });
  return NextResponse.json({ report }, { status: 201 });
});
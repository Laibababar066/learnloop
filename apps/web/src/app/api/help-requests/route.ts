import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies, pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { createHelpRequestSchema } from '@learnloop/core/validation/help-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get('scope') ?? 'open';
  if (scope !== 'open' && scope !== 'mine') {
    return NextResponse.json({ error: 'Invalid request scope.' }, { status: 400 });
  }
  const session = await getSessionFromCookies();
  if (scope === 'mine' && !session) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const requests = await prisma.helpRequest.findMany({
    where: scope === 'mine'
      ? { requesterId: session!.userId }
      : { status: { in: ['OPEN', 'HAS_RESPONSES'] } },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      title: true,
      status: true,
      requesterId: true,
      createdAt: true,
      requester: { select: { fullName: true } },
      course: { select: { name: true, university: { select: { shortName: true } } } },
      _count: { select: { responses: true } },
    },
  });

  return NextResponse.json({
    items: requests.map((request) => ({
      id: request.id,
      title: request.title,
      status: request.status,
      requesterId: request.requesterId,
      requesterName: request.requester.fullName,
      course: request.course,
      responseCount: request._count.responses,
      createdAt: request.createdAt,
    })),
  });
}

export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('help-create', 5, 3600),
  withValidation(createHelpRequestSchema),
)(async (_req: NextRequest, ctx: PipelineContext) => {
  if (ctx.session!.user.verificationStatus !== 'VERIFIED') {
    return NextResponse.json({ error: 'Verify your student account before posting a request.' }, { status: 403 });
  }
  const body = ctx.body as { courseId: string; title: string; details: string };
  const course = await prisma.course.findUnique({ where: { id: body.courseId }, select: { id: true } });
  if (!course) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  const request = await prisma.helpRequest.create({
    data: { requesterId: ctx.session!.userId, courseId: course.id, title: body.title, details: body.details },
    select: { id: true, status: true },
  });
  return NextResponse.json({ request }, { status: 201 });
});
import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withRateLimit } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const GET = pipeline(withRateLimit('course-list', 60, 60))(async (
  _req: NextRequest,
  _ctx: PipelineContext,
) => {
  const courses = await prisma.course.findMany({
    take: 200,
    orderBy: [{ university: { shortName: 'asc' } }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      code: true,
      university: { select: { shortName: true } },
    },
  });

  return NextResponse.json({ courses });
});
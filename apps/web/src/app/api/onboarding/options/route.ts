import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withRateLimit } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const GET = pipeline(withRateLimit('onboarding-options', 30, 60))(async (
  _req: NextRequest,
  _ctx: PipelineContext,
) => {
  const universities = await prisma.university.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      shortName: true,
      programs: { orderBy: { name: 'asc' }, select: { id: true, name: true, code: true } },
    },
  });
  return NextResponse.json({ universities });
});
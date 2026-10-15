import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { updateProfileSchema } from '@learnloop/core/validation/profile-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const PATCH = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('profile-update', 10, 60),
  withValidation(updateProfileSchema),
)(async (_req: NextRequest, ctx: PipelineContext) => {
  const body = ctx.body as {
    fullName?: string;
    universityId?: string;
    programId?: string;
    semester?: number;
    mode?: 'LEARNING' | 'TEACHING';
  };
  if (body.programId || body.universityId) {
    if (!body.programId || !body.universityId) {
      return NextResponse.json({ error: 'Choose both a university and degree program.' }, { status: 400 });
    }
    const program = await prisma.program.findFirst({
      where: { id: body.programId, universityId: body.universityId },
      select: { id: true },
    });
    if (!program) return NextResponse.json({ error: 'That program does not belong to the selected university.' }, { status: 400 });
  }
  const user = await prisma.user.update({
    where: { id: ctx.session!.userId },
    data: body,
    select: { id: true, fullName: true, universityId: true, programId: true, semester: true, mode: true },
  });
  return NextResponse.json({ user });
});
import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core';
import { deleteAccountSchema } from '@learnloop/core/validation/privacy-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const DELETE = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('account-delete', 3, 3600),
  withValidation(deleteAccountSchema),
)(async (_req: NextRequest, ctx: PipelineContext) => {
  const body = ctx.body as { password: string; confirmation: 'DELETE' };
  const account = await prisma.user.findUnique({
    where: { id: ctx.session!.userId },
    select: { passwordHash: true },
  });
  if (!account || !(await import('@learnloop/core/auth/password')).verifyPassword(account.passwordHash, body.password)) {
    return NextResponse.json({ error: 'Password is incorrect.' }, { status: 403 });
  }

  const deletedEmail = `deleted-${ctx.session!.userId}@accounts.learnloop.invalid`;
  const passwordHash = await hashPassword(randomBytes(48).toString('hex'));
  await prisma.$transaction([
    prisma.session.deleteMany({ where: { userId: ctx.session!.userId } }),
    prisma.user.update({
      where: { id: ctx.session!.userId },
      data: {
        email: deletedEmail,
        fullName: 'Deleted student',
        passwordHash,
        universityId: null,
        programId: null,
        semester: null,
        mode: 'LEARNING',
        studentIdCardKey: null,
        totpSecret: null,
        deletedAt: new Date(),
      },
    }),
  ]);
  return NextResponse.json({ deleted: true });
});
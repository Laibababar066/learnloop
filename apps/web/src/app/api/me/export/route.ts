import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withRateLimit } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const GET = pipeline(withAuth, withRateLimit('account-export', 3, 3600))(async (
  _req: NextRequest,
  ctx: PipelineContext,
) => {
  const userId = ctx.session!.userId;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      mode: true,
      verificationStatus: true,
      semester: true,
      createdAt: true,
      university: { select: { name: true, shortName: true } },
      program: { select: { name: true, code: true } },
      resources: { select: { id: true, title: true, status: true, createdAt: true } },
      savedResources: { select: { createdAt: true, resource: { select: { id: true, title: true } } } },
      helpRequests: { select: { id: true, title: true, details: true, status: true, createdAt: true } },
      helpResponses: { select: { id: true, message: true, isAccepted: true, createdAt: true } },
      reportsFiled: { select: { id: true, targetType: true, targetId: true, reason: true, createdAt: true } },
      ordersAsBuyer: { select: { id: true, amountMinor: true, status: true, createdAt: true } },
      ordersAsSeller: { select: { id: true, amountMinor: true, status: true, createdAt: true } },
    },
  });
  if (!user) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
  return NextResponse.json({ exportedAt: new Date().toISOString(), account: user }, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
});
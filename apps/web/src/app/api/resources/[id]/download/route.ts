import { NextRequest, NextResponse } from 'next/server';
import {
  createSignedDownloadToken,
  pipeline,
  withAuth,
  withCsrf,
  withRateLimit,
} from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('download-token', 10, 60),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const segments = new URL(req.url).pathname.split('/');
  const resourceId = segments[segments.indexOf('resources') + 1];
  if (!resourceId || !/^[a-z0-9]+$/.test(resourceId)) {
    return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
  }

  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
    select: {
      id: true,
      ownerId: true,
      status: true,
      priceMinor: true,
      files: { take: 1, select: { id: true, scanStatus: true } },
    },
  });
  const file = resource?.files[0];
  if (!resource || resource.status !== 'PUBLISHED' || !file || file.scanStatus !== 'CLEAN') {
    return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
  }

  let entitled = resource.ownerId === ctx.session!.userId;
  if (!entitled) {
    const order = await prisma.order.findFirst({
      where: { buyerId: ctx.session!.userId, resourceId, status: 'PAID' },
      select: { id: true },
    });
    entitled = !!order;
  }
  if (!entitled) return NextResponse.json({ error: 'Resource access is not available.' }, { status: 403 });

  const token = createSignedDownloadToken({
    resourceId,
    fileId: file.id,
    userId: ctx.session!.userId,
  });
  return NextResponse.json({ url: `/api/resources/download/${token}`, expiresInSeconds: 300 });
});
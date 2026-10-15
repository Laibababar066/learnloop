import { NextRequest, NextResponse } from 'next/server';
import { LocalStorageAdapter, pipeline, verifySignedDownloadToken, withAuth, withRateLimit } from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const runtime = 'nodejs';

export const GET = pipeline(withAuth, withRateLimit('resource-download', 20, 60))(
  async (req: NextRequest, ctx: PipelineContext) => {
    const segments = new URL(req.url).pathname.split('/');
    const token = segments[segments.indexOf('download') + 1] ?? '';
    const claims = verifySignedDownloadToken(token);
    if (!claims || claims.userId !== ctx.session!.userId) {
      return NextResponse.json({ error: 'Download link is invalid or expired.' }, { status: 404 });
    }

    const resource = await prisma.resource.findUnique({
      where: { id: claims.resourceId },
      select: {
        id: true,
        ownerId: true,
        status: true,
        files: {
          where: { id: claims.fileId },
          take: 1,
          select: { filename: true, storageKey: true, scanStatus: true },
        },
      },
    });
    const file = resource?.files[0];
    if (!resource || resource.status !== 'PUBLISHED' || !file || file.scanStatus !== 'CLEAN') {
      return NextResponse.json({ error: 'Download is no longer available.' }, { status: 404 });
    }

    let entitled = resource.ownerId === ctx.session!.userId;
    if (!entitled) {
      const order = await prisma.order.findFirst({
        where: { buyerId: ctx.session!.userId, resourceId: resource.id, status: 'PAID' },
        select: { id: true },
      });
      entitled = !!order;
    }
    if (!entitled) return NextResponse.json({ error: 'Resource access is not available.' }, { status: 403 });

    const bytes = await new LocalStorageAdapter().get(file.storageKey);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="resource.pdf"; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  },
);
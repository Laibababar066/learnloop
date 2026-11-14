import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/resources/[id]/save
 *
 * Toggle save/unsave a resource. Requires auth + CSRF.
 * Rate limited: 20 req/min per user.
 *
 * Returns { saved: boolean } indicating the new state.
 */
export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('save-resource', 20, 60),
)(async (req: NextRequest, ctx: PipelineContext) => {
  // Extract resource ID from URL path
  const url = new URL(req.url);
  const segments = url.pathname.split('/');
  const resourceId = segments[segments.indexOf('resources') + 1];

  if (!resourceId || !/^[a-z0-9]+$/.test(resourceId)) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  const userId = ctx.session!.userId;

  // Verify the resource exists and is published
  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
    select: { id: true, status: true },
  });

  if (!resource || resource.status !== 'PUBLISHED') {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  // Check if already saved
  const existing = await prisma.savedResource.findUnique({
    where: {
      userId_resourceId: { userId, resourceId },
    },
  });

  if (existing) {
    // Unsave
    await prisma.savedResource.delete({
      where: { id: existing.id },
    });
    return NextResponse.json({ saved: false });
  } else {
    // Save
    await prisma.savedResource.create({
      data: { userId, resourceId },
    });
    return NextResponse.json({ saved: true });
  }
});

import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * POST /api/resources/[id]/entitlement
 *
 * Create a free entitlement for a resource (Get for free resources).
 * Paid resources are deferred to Chunk 9 (transaction system).
 *
 * SR-18: Server-side pricing only — verifies resource is actually free.
 * Creates an Order record with PAID status for audit trail.
 */
export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('get-resource', 10, 60),
)(async (req: NextRequest, ctx: PipelineContext) => {
  const url = new URL(req.url);
  const segments = url.pathname.split('/');
  const resourceId = segments[segments.indexOf('resources') + 1];

  if (!resourceId || !/^[a-z0-9]+$/.test(resourceId)) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  const userId = ctx.session!.userId;

  // Fetch resource to verify it's free and published
  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
    select: {
      id: true,
      status: true,
      priceMinor: true,
      ownerId: true,
    },
  });

  if (!resource || resource.status !== 'PUBLISHED') {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  // SR-18: Server-side pricing check — only allow free resources here
  if (resource.priceMinor > 0) {
    return NextResponse.json(
      { error: 'This resource requires payment. Purchase flow not yet available.' },
      { status: 402 },
    );
  }

  // Don't create duplicate entitlements
  const existingOrder = await prisma.order.findFirst({
    where: {
      buyerId: userId,
      resourceId,
      status: 'PAID',
    },
  });

  if (existingOrder) {
    return NextResponse.json({
      entitled: true,
      orderId: existingOrder.id,
      message: 'You already have this resource.',
    });
  }

  // Create order for free resource (instant PAID status)
  const order = await prisma.order.create({
    data: {
      buyerId: userId,
      sellerId: resource.ownerId,
      resourceId,
      amountMinor: 0,
      status: 'PAID',
    },
  });

  return NextResponse.json({
    entitled: true,
    orderId: order.id,
    message: 'Resource added to your library.',
  });
});

import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * GET /api/me/library
 *
 * Returns the authenticated user's saved resources, paginated.
 * Requires auth.
 */
export const GET = pipeline(withAuth)(async (req: NextRequest, ctx: PipelineContext) => {
  const userId = ctx.session!.userId;
  const tab = req.nextUrl.searchParams.get('tab') ?? 'saved';
  const cursor = req.nextUrl.searchParams.get('cursor') ?? undefined;
  const limit = Math.min(
    Math.max(parseInt(req.nextUrl.searchParams.get('limit') ?? '20', 10) || 20, 1),
    50,
  );

  if (tab === 'shared') {
    const resources = await prisma.resource.findMany({
      where: { ownerId: userId },
      include: {
        files: { select: { scanStatus: true } },
        course: {
          select: {
            code: true,
            university: { select: { shortName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = resources.length > limit;
    return NextResponse.json({
      items: resources.slice(0, limit).map((resource) => ({
        savedId: resource.id,
        status: resource.status,
        scanStatus: resource.files[0]?.scanStatus ?? 'QUARANTINED',
        resource: {
          id: resource.id,
          title: resource.title,
          description: resource.description,
          topic: resource.topic,
          semester: resource.semester,
          priceMinor: resource.priceMinor,
          universityShortName: resource.course.university.shortName,
          courseCode: resource.course.code,
        },
      })),
      nextCursor: hasMore ? (resources[limit - 1]?.id ?? null) : null,
    });
  }

  if (tab !== 'saved' && tab !== 'purchased') {
    return NextResponse.json({ error: 'Invalid library tab.' }, { status: 400 });
  }

  if (tab === 'purchased') {
    const orders = await prisma.order.findMany({
      where: { buyerId: userId, status: 'PAID', resourceId: { not: null } },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        resource: {
          include: {
            owner: { select: { fullName: true, verificationStatus: true } },
            course: {
              select: {
                name: true,
                code: true,
                university: { select: { shortName: true, name: true } },
              },
            },
          },
        },
      },
    });

    const hasMore = orders.length > limit;
    const items = orders.slice(0, limit);

    return NextResponse.json({
      items: items
        .filter((order) => order.resource !== null)
        .map((order) => ({
          orderId: order.id,
          purchasedAt: order.createdAt,
          amountMinor: order.amountMinor,
          resource: {
            id: order.resource!.id,
            title: order.resource!.title,
            description: order.resource!.description,
            topic: order.resource!.topic,
            semester: order.resource!.semester,
            priceMinor: order.resource!.priceMinor,
            ownerName: order.resource!.owner.fullName,
            ownerVerificationStatus: order.resource!.owner.verificationStatus,
            courseName: order.resource!.course.name,
            courseCode: order.resource!.course.code,
            universityShortName: order.resource!.course.university.shortName,
          },
        })),
      nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
    });
  }

  const savedResources = await prisma.savedResource.findMany({
    where: { userId },
    include: {
      resource: {
        include: {
          owner: {
            select: { fullName: true, verificationStatus: true },
          },
          course: {
            select: {
              name: true,
              code: true,
              university: {
                select: { shortName: true, name: true },
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  const hasMore = savedResources.length > limit;
  const items = savedResources.slice(0, limit);

  const results = items
    .filter((sr) => sr.resource.status === 'PUBLISHED') // Only show published
    .map((sr) => ({
      savedId: sr.id,
      savedAt: sr.createdAt,
      resource: {
        id: sr.resource.id,
        title: sr.resource.title,
        description: sr.resource.description,
        topic: sr.resource.topic,
        semester: sr.resource.semester,
        priceMinor: sr.resource.priceMinor,
        ownerName: sr.resource.owner.fullName,
        ownerVerificationStatus: sr.resource.owner.verificationStatus,
        courseName: sr.resource.course.name,
        courseCode: sr.resource.course.code,
        universityShortName: sr.resource.course.university.shortName,
      },
    }));

  return NextResponse.json({
    items: results,
    nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
  });
});

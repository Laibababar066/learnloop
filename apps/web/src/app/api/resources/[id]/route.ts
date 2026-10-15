import { NextRequest, NextResponse } from 'next/server';
import { getResourceDetail } from '@learnloop/core/policy';
import { getRelatedResources } from '@learnloop/core/search';
import { getSessionFromCookies } from '@learnloop/core/pipeline';
import { prisma } from '@learnloop/core/db/client';

/**
 * GET /api/resources/[id]
 *
 * Resource detail endpoint. Policy-checked (SR-08).
 * Returns 404 for non-existent or non-visible resources (enumeration resistance).
 *
 * Includes: owner info, course/university, files metadata, save count,
 * related resources from other universities, and viewer's save state.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Validate resource ID format
  if (!id || id.length > 30 || !/^[a-z0-9]+$/.test(id)) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  // Get viewer context (optional — public pages work without auth)
  const session = await getSessionFromCookies();
  const viewer = {
    userId: session?.userId,
    role: session?.user.role as 'STUDENT' | 'MODERATOR' | 'ADMIN' | undefined,
  };

  // Fetch resource with policy check (returns null if not allowed)
  const resource = await getResourceDetail(viewer, id);
  if (!resource) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  // Check if viewer has saved this resource
  let isSaved = false;
  let entitled = false;
  if (session?.userId) {
    const saved = await prisma.savedResource.findUnique({
      where: {
        userId_resourceId: {
          userId: session.userId,
          resourceId: id,
        },
      },
    });
    isSaved = !!saved;
    entitled = resource.ownerId === session.userId;
    if (!entitled) {
      const order = await prisma.order.findFirst({
        where: { buyerId: session.userId, resourceId: id, status: 'PAID' },
        select: { id: true },
      });
      entitled = !!order;
    }
  }

  // Fetch related resources from other universities
  const related = await getRelatedResources(id, resource.courseId, resource.course.universityId, 3);

  return NextResponse.json({
    resource: {
      id: resource.id,
      title: resource.title,
      description: resource.description,
      topic: resource.topic,
      semester: resource.semester,
      priceMinor: resource.priceMinor,
      status: resource.status,
      createdAt: resource.createdAt,
      owner: {
        id: resource.owner.id,
        fullName: resource.owner.fullName,
        verificationStatus: resource.owner.verificationStatus,
        universityShortName: resource.owner.university?.shortName ?? null,
      },
      course: {
        name: resource.course.name,
        code: resource.course.code,
      },
      university: {
        shortName: resource.course.university.shortName,
        name: resource.course.university.name,
      },
      files: resource.files,
      saveCount: resource._count.savedBy,
      isSaved,
      entitled,
    },
    related,
  });
}

import { NextRequest, NextResponse } from 'next/server';
import { logAuditEvent, resourceReviewSchema } from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import { getAdminMutationSession } from '../../../../../lib/admin-auth';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const current = await getAdminMutationSession(req);
  if (!current) return NextResponse.json({ error: 'Request is not authorized.' }, { status: 403 });

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid review request.' }, { status: 400 });
  }
  const parsed = resourceReviewSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid review request.' }, { status: 400 });
  }

  const { id } = await context.params;
  if (!/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });

  const resource = await prisma.resource.findUnique({
    where: { id },
    select: { id: true, status: true, files: { select: { scanStatus: true } } },
  });
  if (!resource || !['QUARANTINED', 'PENDING_REVIEW'].includes(resource.status)) {
    return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
  }

  if (parsed.data.decision === 'approve') {
    const allFilesClean = resource.files.length > 0 && resource.files.every((file) => file.scanStatus === 'CLEAN');
    if (!allFilesClean || resource.status !== 'PENDING_REVIEW') {
      return NextResponse.json({ error: 'Only scanned files can be published.' }, { status: 409 });
    }
  }

  const updated = await prisma.resource.update({
    where: { id },
    data:
      parsed.data.decision === 'approve'
        ? { status: 'PUBLISHED', rejectionReason: null }
        : { status: 'REJECTED', rejectionReason: parsed.data.reason },
    select: { id: true, status: true },
  });
  await logAuditEvent({
    userId: current.session.userId,
    action: parsed.data.decision === 'approve' ? 'resource_approved' : 'resource_rejected',
    targetId: id,
    metadata: { role: current.session.user.role, reason: parsed.data.reason },
  });

  return NextResponse.json({ resource: updated });
}
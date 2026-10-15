import { NextRequest, NextResponse } from 'next/server';
import { logAuditEvent, scanWithClamAv, LocalStorageAdapter } from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import { getAdminMutationSession } from '../../../../../lib/admin-auth';

export const runtime = 'nodejs';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const current = await getAdminMutationSession(req);
  if (!current) return NextResponse.json({ error: 'Request is not authorized.' }, { status: 403 });

  const { id } = await context.params;
  if (!/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
  const resource = await prisma.resource.findUnique({
    where: { id },
    select: {
      status: true,
      files: { take: 1, select: { id: true, storageKey: true, scanStatus: true } },
    },
  });
  const file = resource?.files[0];
  if (!resource || resource.status !== 'QUARANTINED' || !file || file.scanStatus !== 'QUARANTINED') {
    return NextResponse.json({ error: 'Quarantined resource not found.' }, { status: 404 });
  }

  const bytes = await new LocalStorageAdapter().get(file.storageKey);
  const result = await scanWithClamAv(bytes);
  if (result === 'UNAVAILABLE') {
    return NextResponse.json({ error: 'Malware scanner is unavailable; the file remains quarantined.' }, { status: 503 });
  }

  const nextStatus = result === 'CLEAN' ? 'PENDING_REVIEW' : 'REJECTED';
  await prisma.$transaction([
    prisma.resourceFile.update({
      where: { id: file.id },
      data: { scanStatus: result, scanResult: result },
    }),
    prisma.resource.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(result === 'INFECTED' ? { rejectionReason: 'The file did not pass the malware scan.' } : {}),
      },
    }),
  ]);
  await logAuditEvent({
    userId: current.session.userId,
    action: result === 'CLEAN' ? 'resource_scan_clean' : 'resource_scan_infected',
    targetId: id,
  });

  return NextResponse.json({ scanStatus: result, status: nextStatus });
}
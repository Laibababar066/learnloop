import { NextRequest, NextResponse } from 'next/server';
import { logAuditEvent, reportResolutionSchema } from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import { getAdminMutationSession } from '../../../../lib/admin-auth';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const current = await getAdminMutationSession(req);
  if (!current) return NextResponse.json({ error: 'Request is not authorized.' }, { status: 403 });
  const { id } = await context.params;
  if (!/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid report update.' }, { status: 400 });
  }
  const parsed = reportResolutionSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid report update.' }, { status: 400 });
  const report = await prisma.report.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!report || !['PENDING', 'UNDER_REVIEW'].includes(report.status)) {
    return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
  }
  const updated = await prisma.report.update({
    where: { id },
    data: {
      status: parsed.data.status,
      resolutionNotes: parsed.data.resolutionNotes || null,
      resolvedById: current.session.userId,
      resolvedAt: new Date(),
    },
    select: { id: true, status: true },
  });
  await logAuditEvent({
    userId: current.session.userId,
    action: parsed.data.status === 'RESOLVED' ? 'report_resolved' : 'report_dismissed',
    targetId: id,
    metadata: { role: current.session.user.role },
  });
  return NextResponse.json({ report: updated });
}
import { NextRequest, NextResponse } from 'next/server';
import { logAuditEvent, verificationDecisionSchema } from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import { getAdminMutationSession } from '../../../../lib/admin-auth';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const current = await getAdminMutationSession(req);
  if (!current) return NextResponse.json({ error: 'Request is not authorized.' }, { status: 403 });
  const { id } = await context.params;
  if (!/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Verification request not found.' }, { status: 404 });
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid review request.' }, { status: 400 });
  }
  const parsed = verificationDecisionSchema.safeParse(raw);
  if (!parsed.success || (parsed.data.status === 'REJECTED' && !parsed.data.rejectionReason)) {
    return NextResponse.json({ error: 'Choose a decision and give a reason when rejecting.' }, { status: 400 });
  }
  const request = await prisma.studentVerificationRequest.findUnique({
    where: { id },
    select: { id: true, userId: true, status: true },
  });
  if (!request || request.status !== 'PENDING') {
    return NextResponse.json({ error: 'Verification request not found.' }, { status: 404 });
  }
  const result = await prisma.$transaction(async (tx) => {
    await tx.studentVerificationRequest.update({
      where: { id },
      data: {
        status: parsed.data.status,
        rejectionReason: parsed.data.status === 'REJECTED' ? parsed.data.rejectionReason : null,
        reviewedByUserId: current.session.userId,
        reviewedAt: new Date(),
      },
    });
    await tx.user.update({ where: { id: request.userId }, data: { verificationStatus: parsed.data.status } });
    return { id, status: parsed.data.status };
  });
  await logAuditEvent({
    userId: current.session.userId,
    action: parsed.data.status === 'VERIFIED' ? 'student_verification_approved' : 'student_verification_rejected',
    targetId: id,
    metadata: { role: current.session.user.role },
  });
  return NextResponse.json({ request: result });
}
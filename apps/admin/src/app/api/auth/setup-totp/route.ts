import { NextRequest, NextResponse } from 'next/server';
import {
  Role,
  adminTotpSetupSchema,
  checkRateLimit,
  createSession,
  verifyPassword,
  verifyTotpCode,
} from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import { adminSessionResponse, hasTrustedAdminOrigin } from '../../../../lib/admin-auth';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (!checkRateLimit(`admin-totp-setup:${ip}`, 5, 300).isAllowed) {
    return NextResponse.json({ error: 'Too many setup attempts.' }, { status: 429 });
  }
  if (!hasTrustedAdminOrigin(req)) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid setup request.' }, { status: 400 });
  }
  const parsed = adminTotpSetupSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid setup request.' }, { status: 400 });

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, fullName: true, passwordHash: true, role: true, totpSecret: true, deletedAt: true },
  });
  const isAdmin = user?.role === Role.ADMIN || user?.role === Role.MODERATOR;
  if (
    !user || user.deletedAt || !isAdmin || user.totpSecret ||
    !(await verifyPassword(user.passwordHash, parsed.data.password)) ||
    !verifyTotpCode(parsed.data.secret, parsed.data.totpCode)
  ) {
    return NextResponse.json({ error: 'Could not verify administrator setup.' }, { status: 401 });
  }

  const result = await prisma.user.updateMany({
    where: { id: user.id, totpSecret: null, role: { in: [Role.ADMIN, Role.MODERATOR] } },
    data: { totpSecret: parsed.data.secret },
  });
  if (result.count !== 1) return NextResponse.json({ error: 'Setup has already been completed.' }, { status: 409 });

  const created = await createSession({ userId: user.id, userAgent: req.headers.get('user-agent') ?? '', ipAddress: ip });
  return adminSessionResponse(
    NextResponse.json({ user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role } }),
    created.token,
  );
}
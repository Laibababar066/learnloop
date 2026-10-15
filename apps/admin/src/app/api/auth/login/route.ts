import { NextRequest, NextResponse } from 'next/server';
import {
  Role,
  adminLoginSchema,
  checkRateLimit,
  createSession,
  generateTotpSecret,
  getTotpSetupUri,
  verifyPassword,
  verifyTotpCode,
} from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import { adminSessionResponse, hasTrustedAdminOrigin } from '../../../../lib/admin-auth';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (!checkRateLimit(`admin-login:${ip}`, 10, 300).isAllowed) {
    return NextResponse.json({ error: 'Too many login attempts.' }, { status: 429 });
  }
  if (!hasTrustedAdminOrigin(req)) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid login request.' }, { status: 400 });
  }
  const parsed = adminLoginSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid login request.' }, { status: 400 });

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: {
      id: true,
      email: true,
      fullName: true,
      passwordHash: true,
      role: true,
      totpSecret: true,
      deletedAt: true,
    },
  });
  const isAdmin = user?.role === Role.ADMIN || user?.role === Role.MODERATOR;
  if (!user || user.deletedAt || !isAdmin || !(await verifyPassword(user.passwordHash, parsed.data.password))) {
    return NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 });
  }

  if (!user.totpSecret) {
    const secret = generateTotpSecret();
    return NextResponse.json({
      setupRequired: true,
      secret,
      otpauthUrl: getTotpSetupUri(user.email, secret),
    });
  }
  if (!parsed.data.totpCode || !verifyTotpCode(user.totpSecret, parsed.data.totpCode)) {
    return NextResponse.json({ error: 'Email, password, or authenticator code is incorrect.' }, { status: 401 });
  }

  const created = await createSession({ userId: user.id, userAgent: req.headers.get('user-agent') ?? '' , ipAddress: ip });
  return adminSessionResponse(
    NextResponse.json({ user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role } }),
    created.token,
  );
}
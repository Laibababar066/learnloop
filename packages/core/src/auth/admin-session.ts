import { Role } from '@prisma/client';
import { prisma } from '../db/client';
import { validateSession, type SessionData } from './session';

export const ADMIN_SESSION_COOKIE_NAME = '__Host-ll_admin_session';

export async function validateAdminSession(token: string): Promise<SessionData | null> {
  const session = await validateSession(token);
  if (!session || (session.user.role !== Role.ADMIN && session.user.role !== Role.MODERATOR)) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { totpSecret: true, deletedAt: true },
  });
  if (!user?.totpSecret || user.deletedAt) return null;
  return session;
}
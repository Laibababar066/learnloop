export * from '@prisma/client';

export interface AuditLogPayload {
  userId?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export interface SecurityUserContext {
  id: string;
  email: string;
  role: 'STUDENT' | 'MODERATOR' | 'ADMIN';
  universityId?: string | null;
  verificationStatus: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
}

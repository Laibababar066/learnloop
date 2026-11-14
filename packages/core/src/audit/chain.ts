import crypto from 'crypto';
import { prisma } from '../db/client';

/**
 * SR-27: Tamper-Evident Cryptographic Audit Log
 * Append-only log where every row contains the cryptographic hash of the previous row.
 * hash = SHA256(sequenceNumber + prevHash + action + targetId + userId + createdAt + metadata)
 */

export interface AuditEventParams {
  userId?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export function computeAuditHash(
  sequenceNumber: number,
  prevHash: string,
  action: string,
  targetId: string | null,
  userId: string | null,
  createdAt: Date,
  metadata: unknown,
): string {
  const payload = [
    sequenceNumber.toString(),
    prevHash,
    action,
    targetId ?? '',
    userId ?? '',
    createdAt.toISOString(),
    metadata ? JSON.stringify(metadata) : '',
  ].join('|');

  return crypto.createHash('sha256').update(payload).digest('hex');
}

export async function logAuditEvent(params: AuditEventParams) {
  // Fetch latest audit record to establish previous hash
  const latest = await prisma.auditLog.findFirst({
    orderBy: { sequenceNumber: 'desc' },
  });

  const prevHash =
    latest?.hash ?? 'GENESIS_HASH_00000000000000000000000000000000000000000000000000000000';
  const nextSeq = (latest?.sequenceNumber ?? 0) + 1;
  const now = new Date();

  const hash = computeAuditHash(
    nextSeq,
    prevHash,
    params.action,
    params.targetId ?? null,
    params.userId ?? null,
    now,
    params.metadata ?? null,
  );

  return prisma.auditLog.create({
    data: {
      sequenceNumber: nextSeq,
      userId: params.userId,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      metadata: params.metadata ? (params.metadata as object) : undefined,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      prevHash,
      hash,
      createdAt: now,
    },
  });
}

export interface ChainVerificationResult {
  isValid: boolean;
  tamperedSequenceNumber?: number;
  error?: string;
}

/**
 * Verifies the integrity of the cryptographic hash chain across all audit logs.
 */
export async function verifyAuditChain(): Promise<ChainVerificationResult> {
  const logs = await prisma.auditLog.findMany({
    orderBy: { sequenceNumber: 'asc' },
  });

  let expectedPrevHash = 'GENESIS_HASH_00000000000000000000000000000000000000000000000000000000';

  for (const log of logs) {
    if (log.prevHash !== expectedPrevHash) {
      return {
        isValid: false,
        tamperedSequenceNumber: log.sequenceNumber,
        error: `Previous hash mismatch at sequence ${log.sequenceNumber}.`,
      };
    }

    const calculatedHash = computeAuditHash(
      log.sequenceNumber,
      log.prevHash,
      log.action,
      log.targetId,
      log.userId,
      log.createdAt,
      log.metadata,
    );

    if (calculatedHash !== log.hash) {
      return {
        isValid: false,
        tamperedSequenceNumber: log.sequenceNumber,
        error: `Hash payload verification failed at sequence ${log.sequenceNumber}.`,
      };
    }

    expectedPrevHash = log.hash;
  }

  return { isValid: true };
}

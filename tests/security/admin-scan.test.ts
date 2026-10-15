import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  resourceFileUpdate: vi.fn(),
  resourceUpdate: vi.fn(),
  transaction: vi.fn(),
  getAdminMutationSession: vi.fn(),
  scanWithClamAv: vi.fn(),
  storageGet: vi.fn(),
  audit: vi.fn(),
}));

vi.mock('@learnloop/core/db/client', () => ({
  prisma: {
    resource: { findUnique: mocks.findUnique, update: mocks.resourceUpdate },
    resourceFile: { update: mocks.resourceFileUpdate },
    $transaction: mocks.transaction,
  },
}));

vi.mock('@learnloop/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learnloop/core')>();
  return {
    ...actual,
    LocalStorageAdapter: class {
      get = mocks.storageGet;
    },
    scanWithClamAv: mocks.scanWithClamAv,
    logAuditEvent: mocks.audit,
  };
});

vi.mock('../../apps/admin/src/lib/admin-auth', () => ({
  getAdminMutationSession: mocks.getAdminMutationSession,
}));

import { POST } from '../../apps/admin/src/app/api/resources/[id]/scan/route';

const request = { headers: new Headers() } as never;
const context = { params: Promise.resolve({ id: 'resource123' }) };

describe('Admin resource malware rescan', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAdminMutationSession.mockResolvedValue({ session: { userId: 'moderator1' } });
    mocks.findUnique.mockResolvedValue({
      status: 'QUARANTINED',
      files: [{ id: 'file1', storageKey: '123e4567-e89b-12d3-a456-426614174000', scanStatus: 'QUARANTINED' }],
    });
    mocks.storageGet.mockResolvedValue(Buffer.from('%PDF-1.7'));
    mocks.transaction.mockResolvedValue([]);
    mocks.resourceFileUpdate.mockReturnValue({});
    mocks.resourceUpdate.mockReturnValue({});
  });

  it('keeps the file quarantined and makes no writes if the scanner is unavailable', async () => {
    mocks.scanWithClamAv.mockResolvedValue('UNAVAILABLE');
    const response = await POST(request, context);

    expect(response.status).toBe(503);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('rejects an infected file and records both scan and resource state', async () => {
    mocks.scanWithClamAv.mockResolvedValue('INFECTED');
    const response = await POST(request, context);

    expect(response.status).toBe(200);
    expect(mocks.resourceFileUpdate).toHaveBeenCalledWith({
      where: { id: 'file1' },
      data: { scanStatus: 'INFECTED', scanResult: 'INFECTED' },
    });
    expect(mocks.resourceUpdate).toHaveBeenCalledWith({
      where: { id: 'resource123' },
      data: { status: 'REJECTED', rejectionReason: 'The file did not pass the malware scan.' },
    });
  });
});
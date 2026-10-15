import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  update: vi.fn(),
  getAdminMutationSession: vi.fn(),
  logAuditEvent: vi.fn(),
}));

vi.mock('@learnloop/core/db/client', () => ({
  prisma: {
    resource: { findUnique: mocks.findUnique, update: mocks.update },
  },
}));

vi.mock('../../apps/admin/src/lib/admin-auth', () => ({
  getAdminMutationSession: mocks.getAdminMutationSession,
}));

vi.mock('@learnloop/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@learnloop/core')>();
  return { ...actual, logAuditEvent: mocks.logAuditEvent };
});

import { POST } from '../../apps/admin/src/app/api/resources/[id]/review/route';

function request(body: unknown) {
  return {
    headers: new Headers({
      origin: 'http://localhost:3001',
      'x-csrf-token': 'csrf-token',
      'content-type': 'application/json',
    }),
    json: async () => body,
  } as never;
}

describe('Admin resource review authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAdminMutationSession.mockResolvedValue({
      session: { userId: 'moderator1', user: { role: 'MODERATOR' } },
    });
    mocks.findUnique.mockResolvedValue({
      id: 'resource123',
      status: 'PENDING_REVIEW',
      files: [{ scanStatus: 'CLEAN' }],
    });
    mocks.update.mockResolvedValue({ id: 'resource123', status: 'PUBLISHED' });
  });

  it('rejects requests without an authenticated admin session', async () => {
    mocks.getAdminMutationSession.mockResolvedValue(null);
    const response = await POST(request({ decision: 'approve' }), {
      params: Promise.resolve({ id: 'resource123' }),
    });

    expect(response.status).toBe(403);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('refuses to approve quarantined or unscanned files', async () => {
    mocks.findUnique.mockResolvedValue({
      id: 'resource123',
      status: 'QUARANTINED',
      files: [{ scanStatus: 'QUARANTINED' }],
    });
    const response = await POST(request({ decision: 'approve' }), {
      params: Promise.resolve({ id: 'resource123' }),
    });

    expect(response.status).toBe(409);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('publishes only clean resources after an authorized approval', async () => {
    const response = await POST(request({ decision: 'approve' }), {
      params: Promise.resolve({ id: 'resource123' }),
    });

    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'PUBLISHED', rejectionReason: null } }),
    );
    expect(mocks.logAuditEvent).toHaveBeenCalledOnce();
  });

  it('requires a reason for rejection', async () => {
    const response = await POST(request({ decision: 'reject' }), {
      params: Promise.resolve({ id: 'resource123' }),
    });

    expect(response.status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
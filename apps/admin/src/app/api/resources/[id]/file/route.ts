import { NextRequest, NextResponse } from 'next/server';
import { LocalStorageAdapter } from '@learnloop/core';
import { prisma } from '@learnloop/core/db/client';
import { getAdminRequestSession } from '../../../../../lib/admin-auth';

export const runtime = 'nodejs';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const current = await getAdminRequestSession(req);
  if (!current) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const { id } = await context.params;
  if (!/^[a-z0-9]+$/i.test(id)) return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
  const resource = await prisma.resource.findUnique({
    where: { id },
    select: {
      status: true,
      files: { take: 1, select: { filename: true, storageKey: true, mime: true, scanStatus: true } },
    },
  });
  const file = resource?.files[0];
  if (!resource || !file || file.scanStatus !== 'CLEAN' || resource.status !== 'PENDING_REVIEW') {
    return NextResponse.json({ error: 'Scanned review file not found.' }, { status: 404 });
  }

  const bytes = await new LocalStorageAdapter().get(file.storageKey);
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="resource.pdf"; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': 'sandbox',
      'Cache-Control': 'private, no-store',
    },
  });
}
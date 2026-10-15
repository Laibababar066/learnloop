import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withAuth, withCsrf, withRateLimit, withValidation } from '@learnloop/core/pipeline';
import { createSandboxTransactionSchema } from '@learnloop/core/validation/transaction-schemas';
import { prisma } from '@learnloop/core/db/client';
import type { PipelineContext } from '@learnloop/core/pipeline';

export const POST = pipeline(
  withAuth,
  withCsrf,
  withRateLimit('sandbox-transaction', 10, 3600),
  withValidation(createSandboxTransactionSchema),
)(async (_req: NextRequest, ctx: PipelineContext) => {
  if (ctx.session!.user.verificationStatus !== 'VERIFIED') {
    return NextResponse.json({ error: 'Verify your student account before purchasing resources.' }, { status: 403 });
  }
  const body = ctx.body as { resourceId: string; idempotencyKey: string; sandboxOutcome: 'success' | 'failure' };
  const existing = await prisma.transaction.findUnique({
    where: { idempotencyKey: body.idempotencyKey },
    include: { order: { select: { buyerId: true, resourceId: true } } },
  });
  if (existing) {
    if (existing.order.buyerId !== ctx.session!.userId || existing.order.resourceId !== body.resourceId) {
      return NextResponse.json({ error: 'Idempotency key was already used.' }, { status: 409 });
    }
    return NextResponse.json({ id: existing.id, status: existing.status, amountMinor: existing.amountMinor });
  }

  const resource = await prisma.resource.findUnique({
    where: { id: body.resourceId },
    select: { id: true, ownerId: true, priceMinor: true, status: true },
  });
  if (!resource || resource.status !== 'PUBLISHED') return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
  if (resource.priceMinor <= 0) return NextResponse.json({ error: 'Free resources do not need checkout.' }, { status: 400 });
  if (resource.ownerId === ctx.session!.userId) return NextResponse.json({ error: 'You can’t purchase your own resource.' }, { status: 400 });

  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        buyerId: ctx.session!.userId,
        sellerId: resource.ownerId,
        resourceId: resource.id,
        amountMinor: resource.priceMinor,
        status: 'PENDING',
      },
      select: { id: true },
    });
    const transaction = await tx.transaction.create({
      data: {
        orderId: order.id,
        idempotencyKey: body.idempotencyKey,
        amountMinor: resource.priceMinor,
        type: 'RESOURCE_PURCHASE',
        status: 'PROCESSING',
      },
      select: { id: true },
    });
    if (body.sandboxOutcome === 'failure') {
      await tx.transaction.update({ where: { id: transaction.id }, data: { status: 'FAILED', failureReason: 'Sandbox declined the test payment.' } });
      await tx.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } });
      return { id: transaction.id, status: 'FAILED', amountMinor: resource.priceMinor };
    }

    const buyerAccount = `USER:${ctx.session!.userId}`;
    const sellerAccount = `USER:${resource.ownerId}`;
    const previous = await tx.ledgerEntry.findMany({
      where: { accountId: { in: [buyerAccount, sellerAccount] } },
      select: { accountId: true, direction: true, amountMinor: true },
    });
    const balanceFor = (accountId: string) => previous
      .filter((entry) => entry.accountId === accountId)
      .reduce((balance, entry) => balance + (entry.direction === 'CREDIT' ? entry.amountMinor : -entry.amountMinor), 0);
    await tx.transaction.update({ where: { id: transaction.id }, data: { status: 'SUCCEEDED' } });
    await tx.order.update({ where: { id: order.id }, data: { status: 'PAID' } });
    await tx.ledgerEntry.createMany({
      data: [
        { transactionId: transaction.id, accountId: buyerAccount, direction: 'DEBIT', amountMinor: resource.priceMinor, balanceAfterMinor: balanceFor(buyerAccount) - resource.priceMinor, note: 'Sandbox resource purchase' },
        { transactionId: transaction.id, accountId: sellerAccount, direction: 'CREDIT', amountMinor: resource.priceMinor, balanceAfterMinor: balanceFor(sellerAccount) + resource.priceMinor, note: 'Sandbox resource sale' },
      ],
    });
    return { id: transaction.id, status: 'SUCCEEDED', amountMinor: resource.priceMinor };
  });
  return NextResponse.json(result);
});
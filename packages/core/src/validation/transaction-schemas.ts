import { z } from 'zod';

export const createSandboxTransactionSchema = z
  .object({
    resourceId: z.string().min(1).max(30).regex(/^[a-z0-9]+$/),
    idempotencyKey: z.string().uuid(),
    sandboxOutcome: z.enum(['success', 'failure']),
  })
  .strict();
import { z } from 'zod';

export const resourceUploadMetadataSchema = z
  .object({
    courseId: z.string().min(1).max(30).regex(/^[a-z0-9]+$/),
    title: z.string().trim().min(5).max(120),
    description: z.string().trim().max(2000),
    topic: z.string().trim().min(2).max(60),
    semester: z.coerce.number().int().min(1).max(8).optional(),
    priceMinor: z.coerce.number().int().min(0).max(1000000),
  })
  .strict();

export type ResourceUploadMetadata = z.infer<typeof resourceUploadMetadataSchema>;

export const resourceReviewSchema = z
  .object({
    decision: z.enum(['approve', 'reject']),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine((value) => value.decision !== 'reject' || Boolean(value.reason), {
    message: 'A reason is required when rejecting a resource.',
    path: ['reason'],
  });
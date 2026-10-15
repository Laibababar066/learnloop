import { z } from 'zod';

export const createHelpRequestSchema = z
  .object({
    courseId: z.string().min(1).max(30).regex(/^[a-z0-9]+$/),
    title: z.string().trim().min(8).max(120),
    details: z.string().trim().min(20).max(2000),
  })
  .strict();

export const createHelpResponseSchema = z
  .object({
    message: z.string().trim().min(10).max(2000),
  })
  .strict();

export const acceptHelpResponseSchema = z
  .object({
    responseId: z.string().min(1).max(30).regex(/^[a-z0-9]+$/),
  })
  .strict();

export const closeHelpRequestSchema = z
  .object({
    status: z.enum(['COMPLETED', 'CLOSED']),
  })
  .strict();

export const createMessageSchema = z
  .object({
    content: z.string().trim().min(1).max(2000),
  })
  .strict();
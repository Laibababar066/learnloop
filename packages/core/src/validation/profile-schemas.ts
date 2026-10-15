import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).optional(),
    universityId: z.string().min(1).max(30).regex(/^[a-z0-9]+$/).optional(),
    programId: z.string().min(1).max(30).regex(/^[a-z0-9]+$/).optional(),
    semester: z.number().int().min(1).max(8).optional(),
    mode: z.enum(['LEARNING', 'TEACHING']).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0);

export const tutorProfileSchema = z
  .object({
    headline: z.string().trim().min(8).max(100),
    bio: z.string().trim().min(30).max(1500),
    hourlyRateMinor: z.number().int().min(0).max(10000000),
    courseIds: z.array(z.string().min(1).max(30).regex(/^[a-z0-9]+$/)).min(1).max(12),
    isAvailable: z.boolean(),
  })
  .strict();

export const tutorBookingSchema = z
  .object({
    scheduledAt: z.string().datetime(),
    durationMinutes: z.number().int().min(30).max(120),
  })
  .strict();

export const reportSchema = z
  .object({
    targetType: z.enum(['USER', 'RESOURCE', 'MESSAGE', 'REVIEW']),
    targetId: z.string().min(1).max(30).regex(/^[a-z0-9]+$/i),
    reason: z.enum(['unsafe', 'harassment', 'copyright', 'spam', 'other']),
    details: z.string().trim().max(1000).optional().default(''),
  })
  .strict();

export const reportResolutionSchema = z
  .object({
    status: z.enum(['RESOLVED', 'DISMISSED']),
    resolutionNotes: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const verificationDecisionSchema = z
  .object({
    status: z.enum(['VERIFIED', 'REJECTED']),
    rejectionReason: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const bookingStatusSchema = z
  .object({
    status: z.enum(['ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED']),
  })
  .strict();

export const reviewCreateSchema = z
  .object({
    interactionType: z.enum(['TUTOR_SESSION', 'HELP_REQUEST', 'RESOURCE_PURCHASE']),
    interactionId: z.string().min(1).max(30).regex(/^[a-z0-9]+$/i),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(5).max(1000),
  })
  .strict();
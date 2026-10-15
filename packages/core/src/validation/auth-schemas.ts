import { z } from 'zod';

/**
 * SR-09: Zod validation schemas for all auth endpoints.
 * All schemas use .strict() to reject unknown fields.
 */

export const signupSchema = z
  .object({
    email: z
      .string()
      .email('Please enter a valid email address.')
      .max(255)
      .transform((v) => v.toLowerCase().trim()),
    password: z
      .string()
      .min(10, 'Password must be at least 10 characters.')
      .max(128, 'Password must be at most 128 characters.'),
    fullName: z
      .string()
      .min(2, 'Name must be at least 2 characters.')
      .max(100, 'Name must be at most 100 characters.')
      .trim(),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z
      .string()
      .email('Please enter a valid email address.')
      .max(255)
      .transform((v) => v.toLowerCase().trim()),
    password: z.string().min(1, 'Password is required.').max(128),
  })
  .strict();

export const adminLoginSchema = loginSchema
  .extend({
    totpCode: z.string().regex(/^\d{6}$/).optional(),
  })
  .strict();

export const adminTotpSetupSchema = loginSchema
  .extend({
    secret: z.string().regex(/^[A-Z2-7]{16,64}$/),
    totpCode: z.string().regex(/^\d{6}$/),
  })
  .strict();

export const verifyOtpSchema = z
  .object({
    email: z
      .string()
      .email()
      .max(255)
      .transform((v) => v.toLowerCase().trim()),
    otp: z
      .string()
      .length(6, 'Verification code must be 6 digits.')
      .regex(/^\d{6}$/, 'Verification code must be 6 digits.'),
  })
  .strict();

export const resendOtpSchema = z
  .object({
    email: z
      .string()
      .email()
      .max(255)
      .transform((v) => v.toLowerCase().trim()),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z
      .string()
      .email('Please enter a valid email address.')
      .max(255)
      .transform((v) => v.toLowerCase().trim()),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().min(32, 'Invalid reset link.'),
    password: z.string().min(10, 'Password must be at least 10 characters.').max(128),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z.string().min(10, 'Password must be at least 10 characters.').max(128),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

import crypto from 'crypto';
import { prisma } from '../db/client';
import { hashPassword, validatePasswordStrength } from './password';
import { sendEmail } from '../mail/transport';
import { revokeAllUserSessions } from './session';
import { logAuditEvent } from '../audit/chain';

/**
 * SR-04: Secure Password Reset
 * - Single-use hashed reset token (SHA-256)
 * - 30-minute expiry
 * - Generic responses (enumeration resistant)
 * - Invalidates all active user sessions on password update
 * - Sends "Your password has changed" security notification email
 */

function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function requestPasswordReset(
  email: string,
  appOrigin: string = process.env.APP_ORIGIN ?? 'http://localhost:3000',
): Promise<{ message: string }> {
  const normalizedEmail = email.toLowerCase().trim();
  const genericMessage =
    'If an account exists for that email, password reset instructions have been sent.';

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user || user.deletedAt) {
    await logAuditEvent({
      action: 'reset_requested_unknown_email',
      metadata: { email: normalizedEmail },
    });
    return { message: genericMessage };
  }

  // Generate 256-bit random reset token
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 mins

  // Invalidate any existing unused reset tokens for this user
  await prisma.passwordReset.deleteMany({
    where: { userId: user.id },
  });

  await prisma.passwordReset.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const resetUrl = `${appOrigin}/auth/reset-password/${rawToken}`;

  await sendEmail({
    to: user.email,
    subject: 'Reset Your LearnLoop Password',
    text: `Reset your LearnLoop password using this link: ${resetUrl}\nLink expires in 30 minutes.`,
    html: `
      <div style="font-family: sans-serif; background-color: #FAF7F2; padding: 24px; color: #16140F;">
        <h2 style="font-family: serif; color: #16140F;">Password Reset Request</h2>
        <p style="font-size: 14px; color: #6B655A;">You requested to reset your LearnLoop password. Click the link below to set a new password:</p>
        <div style="margin: 20px 0;">
          <a href="${resetUrl}" style="background-color: #16140F; color: #FAF7F2; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Reset Password</a>
        </div>
        <p style="font-size: 12px; color: #6B655A;">This link expires in 30 minutes. If you did not request this, please ignore this email.</p>
      </div>
    `,
  });

  await logAuditEvent({
    userId: user.id,
    action: 'reset_requested',
  });

  return { message: genericMessage };
}

export interface ConfirmResetResult {
  success: boolean;
  error?: string;
}

export async function confirmPasswordReset(
  rawToken: string,
  newPassword: string,
): Promise<ConfirmResetResult> {
  if (!rawToken || rawToken.length < 32) {
    return { success: false, error: 'Invalid or expired password reset link.' };
  }

  const tokenHash = hashResetToken(rawToken);

  const resetRecord = await prisma.passwordReset.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!resetRecord || resetRecord.consumedAt || resetRecord.expiresAt < new Date()) {
    return { success: false, error: 'Invalid or expired password reset link.' };
  }

  // Validate new password strength rules
  const validation = validatePasswordStrength(
    newPassword,
    resetRecord.user.fullName,
    resetRecord.user.email,
  );

  if (!validation.isValid) {
    return { success: false, error: validation.error };
  }

  const newHash = await hashPassword(newPassword);

  // Update password and consume reset token
  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetRecord.userId },
      data: {
        passwordHash: newHash,
        failedLogins: 0,
        lockedUntil: null,
      },
    }),
    prisma.passwordReset.update({
      where: { id: resetRecord.id },
      data: { consumedAt: new Date() },
    }),
  ]);

  // SR-04 requirement: Invalidate ALL active sessions for this user upon password reset
  await revokeAllUserSessions(resetRecord.userId);

  // Send security notification email
  await sendEmail({
    to: resetRecord.user.email,
    subject: 'Security Alert: Your LearnLoop password was changed',
    text: `Your LearnLoop account password was successfully updated. If you did not make this change, please contact support immediately.`,
    html: `
      <div style="font-family: sans-serif; background-color: #FAF7F2; padding: 24px; color: #16140F;">
        <h2 style="font-family: serif; color: #16140F;">Password Changed</h2>
        <p style="font-size: 14px; color: #6B655A;">Your password was updated successfully. All active sessions have been logged out for security.</p>
        <p style="font-size: 12px; color: #C2372B;">If you did not perform this change, please contact support immediately.</p>
      </div>
    `,
  });

  await logAuditEvent({
    userId: resetRecord.userId,
    action: 'reset_done',
  });

  return { success: true };
}

import crypto from 'crypto';
import { prisma } from '../db/client';
import { OtpPurpose, VerificationStatus } from '@prisma/client';
import { sendEmail, buildOtpEmailHtml } from '../mail/transport';
import { logAuditEvent } from '../audit/chain';

/**
 * SR-02 & SR-32: Email OTP Verification Engine
 * - 6-digit cryptographically random OTP
 * - Stored hashed with per-record salt (SHA256(email:otp:salt))
 * - 10 min expiry, 60s resend cooldown, 5 max attempts, single-use
 * - Auto-verifies university-domain emails
 */

function generateRandomOtp(): string {
  const bytes = crypto.randomBytes(3);
  const num = (bytes.readUIntBE(0, 3) % 900000) + 100000;
  return num.toString();
}

function hashOtp(email: string, otp: string, salt: string): string {
  return crypto.createHash('sha256').update(`${email.toLowerCase()}:${otp}:${salt}`).digest('hex');
}

export interface SendOtpResult {
  success: boolean;
  error?: string;
  cooldownRemainingSeconds?: number;
}

export async function sendEmailOtp(
  email: string,
  purpose: OtpPurpose = OtpPurpose.SIGNUP,
): Promise<SendOtpResult> {
  const normalizedEmail = email.toLowerCase().trim();

  // Check 60-second resend cooldown
  const recentOtp = await prisma.emailOtp.findFirst({
    where: {
      email: normalizedEmail,
      purpose,
      createdAt: {
        gte: new Date(Date.now() - 60 * 1000),
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (recentOtp) {
    const elapsedMs = Date.now() - recentOtp.createdAt.getTime();
    const cooldownRemainingSeconds = Math.ceil((60000 - elapsedMs) / 1000);
    return {
      success: false,
      error: 'Please wait before requesting another verification code.',
      cooldownRemainingSeconds,
    };
  }

  const otp = generateRandomOtp();
  const salt = crypto.randomBytes(16).toString('hex');
  const otpHash = `${salt}:${hashOtp(normalizedEmail, otp, salt)}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await prisma.emailOtp.create({
    data: {
      email: normalizedEmail,
      otpHash,
      purpose,
      expiresAt,
      maxAttempts: 5,
    },
  });

  // Output clear console banner in development so testers without MailHog immediately see the code
  console.log('\n========================================');
  console.log(`[LEARNLOOP DEV OTP]`);
  console.log(`To:      ${normalizedEmail}`);
  console.log(`Purpose: ${purpose}`);
  console.log(`CODE:    >>> ${otp} <<<`);
  console.log(`Expires: 10 minutes`);
  console.log('========================================\n');

  // Send via MailHog / SMTP
  await sendEmail({
    to: normalizedEmail,
    subject: 'Your LearnLoop Verification Code',
    text: `Your verification code is ${otp}. It expires in 10 minutes.`,
    html: buildOtpEmailHtml(otp),
  });

  await logAuditEvent({
    action: 'otp_sent',
    metadata: { email: normalizedEmail, purpose },
  });

  return { success: true };
}

export interface VerifyOtpResult {
  success: boolean;
  error?: string;
  isUniversityVerified?: boolean;
}

export async function verifyEmailOtp(
  email: string,
  otp: string,
  purpose: OtpPurpose = OtpPurpose.SIGNUP,
): Promise<VerifyOtpResult> {
  const normalizedEmail = email.toLowerCase().trim();

  // Find active, unconsumed OTP
  const record = await prisma.emailOtp.findFirst({
    where: {
      email: normalizedEmail,
      purpose,
      consumedAt: null,
      expiresAt: { gte: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) {
    await logAuditEvent({
      action: 'otp_failed',
      metadata: { email: normalizedEmail, reason: 'no_valid_otp_found' },
    });
    return {
      success: false,
      error: 'Invalid or expired verification code.',
    };
  }

  if (record.attempts >= record.maxAttempts) {
    // Burn OTP on max attempts
    await prisma.emailOtp.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });

    await logAuditEvent({
      action: 'otp_failed',
      metadata: { email: normalizedEmail, reason: 'max_attempts_exceeded' },
    });

    return {
      success: false,
      error: 'Maximum verification attempts exceeded. Please request a new code.',
    };
  }

  // Validate OTP hash
  const [salt, expectedHash] = record.otpHash.split(':');
  if (!salt || !expectedHash) {
    return { success: false, error: 'Malformed OTP record.' };
  }

  const computedHash = hashOtp(normalizedEmail, otp, salt);

  if (computedHash !== expectedHash) {
    // Increment attempts
    await prisma.emailOtp.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });

    await logAuditEvent({
      action: 'otp_failed',
      metadata: { email: normalizedEmail, attempts: record.attempts + 1 },
    });

    return {
      success: false,
      error: 'Invalid verification code.',
    };
  }

  // Mark OTP consumed (single use)
  await prisma.emailOtp.update({
    where: { id: record.id },
    data: { consumedAt: new Date() },
  });

  // Perform Student Verification Domain Mapping (SR-32)
  const domain = normalizedEmail.split('@')[1]?.toLowerCase();
  let isUniversityVerified = false;

  const matchedUniversity = domain
    ? await prisma.university.findFirst({
        where: {
          OR: [
            { domain },
            { domain: domain.split('.').slice(-3).join('.') },
            { domain: domain.split('.').slice(-2).join('.') },
          ],
        },
      })
    : null;

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (user) {
    if (matchedUniversity) {
      isUniversityVerified = true;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          verificationStatus: VerificationStatus.VERIFIED,
          universityId: matchedUniversity.id,
        },
      });
    } else {
      // Non-university domain: leave UNVERIFIED & create StudentVerificationRequest
      await prisma.user.update({
        where: { id: user.id },
        data: { verificationStatus: VerificationStatus.UNVERIFIED },
      });

      await prisma.studentVerificationRequest.create({
        data: {
          userId: user.id,
          universityEmail: normalizedEmail,
          status: VerificationStatus.PENDING,
        },
      });
    }
  }

  return { success: true, isUniversityVerified };
}

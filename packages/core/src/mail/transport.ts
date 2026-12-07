import nodemailer from 'nodemailer';

const smtpHost = process.env.SMTP_HOST ?? 'localhost';
const smtpPort = parseInt(process.env.SMTP_PORT ?? '1025', 10);
const smtpSecure = (process.env.SMTP_SECURE ?? String(smtpPort === 465)) === 'true';
const smtpUser = process.env.SMTP_USER;
const smtpPassword = process.env.SMTP_PASSWORD;

export const mailer = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure,
  requireTLS: process.env.NODE_ENV === 'production' && !smtpSecure,
  auth: smtpUser && smtpPassword ? { user: smtpUser, pass: smtpPassword } : undefined,
});

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
}) {
  const from = process.env.SMTP_FROM ?? 'LearnLoop <noreply@learnloop.pk>';
  try {
    return await mailer.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
  } catch {
    console.warn('[Mailer] Email delivery failed.');
    return null;
  }
}

export function buildOtpEmailHtml(otp: string): string {
  return `
    <div style="font-family: sans-serif; background-color: #FAF7F2; padding: 24px; color: #16140F;">
      <h2 style="font-family: serif; color: #16140F;">LearnLoop Verification</h2>
      <p style="font-size: 14px; color: #6B655A;">Use the following 6-digit verification code to complete your signup:</p>
      <div style="background-color: #FFE3D6; border: 1px solid #FF6B35; border-radius: 8px; padding: 16px; font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; margin: 20px 0; color: #16140F;">
        ${otp}
      </div>
      <p style="font-size: 12px; color: #6B655A;">This code will expire in 10 minutes. If you did not request this, please ignore this email.</p>
    </div>
  `;
}

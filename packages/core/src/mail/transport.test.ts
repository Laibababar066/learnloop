import nodemailer from 'nodemailer';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('nodemailer', () => ({ default: { createTransport: vi.fn() } }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.clearAllMocks();
});

it('uses the configured SMTP credentials and requires STARTTLS in production', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('SMTP_HOST', 'smtp.example.test');
  vi.stubEnv('SMTP_PORT', '587');
  vi.stubEnv('SMTP_SECURE', 'false');
  vi.stubEnv('SMTP_USER', 'test-mailer');
  vi.stubEnv('SMTP_PASSWORD', 'test-password');

  await import('./transport');

  expect(nodemailer.createTransport).toHaveBeenCalledWith({
    host: 'smtp.example.test',
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user: 'test-mailer', pass: 'test-password' },
  });
});

it('uses the default local MailHog transport during development', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('SMTP_HOST', undefined);
  vi.stubEnv('SMTP_PORT', undefined);
  vi.stubEnv('SMTP_SECURE', undefined);
  vi.stubEnv('SMTP_USER', undefined);
  vi.stubEnv('SMTP_PASSWORD', undefined);

  await import('./transport');

  expect(nodemailer.createTransport).toHaveBeenCalledWith({
    host: 'localhost',
    port: 1025,
    secure: false,
    requireTLS: false,
    auth: undefined,
  });
});

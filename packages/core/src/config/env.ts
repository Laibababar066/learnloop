import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

// Load .env file from root if not already loaded
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const WEAK_SECRET_PATTERNS = [
  'dev_',
  'insecure',
  'change_me',
  'default',
  'password',
  '123456',
  'secret',
];

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().url(),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters long'),
  FILE_SIGNING_SECRET: z
    .string()
    .min(32, 'FILE_SIGNING_SECRET must be at least 32 characters long'),
  APP_PORT: z.coerce.number().default(3000),
  APP_ORIGIN: z.string().url().default('http://localhost:3000'),
  ADMIN_PORT: z.coerce.number().default(3001),
  ADMIN_ORIGIN: z.string().url().default('http://localhost:3001'),
  STORAGE_DIR: z.string().default('./storage'),
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().default(1025),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASSWORD: z.string().optional().default(''),
  SMTP_FROM: z.string().default('LearnLoop <noreply@learnloop.pk>'),
  SMTP_SECURE: z.coerce.boolean().default(false),
  CLAMAV_HOST: z.string().default('localhost'),
  CLAMAV_PORT: z.coerce.number().default(3310),
  CLAMAV_ENABLED: z.coerce.boolean().default(false),
  DEV_SEED_STUDENT_PASSWORD: z.string().default('Password123!'),
  DEV_SEED_ADMIN_PASSWORD: z.string().default('AdminPassword123!'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(rawEnv: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(rawEnv);

  if (!result.success) {
    const errorDetails = result.error.errors
      .map((e) => `${e.path.join('.')}: ${e.message}`)
      .join('\n');
    throw new Error(`[CRITICAL] Environment validation failed:\n${errorDetails}`);
  }

  const env = result.data;

  // Strict Production Invariant Checks (SR-29)
  if (env.NODE_ENV === 'production') {
    const secrets = [
      { name: 'SESSION_SECRET', value: env.SESSION_SECRET },
      { name: 'FILE_SIGNING_SECRET', value: env.FILE_SIGNING_SECRET },
    ];

    for (const secret of secrets) {
      const lower = secret.value.toLowerCase();
      const hasWeakPattern = WEAK_SECRET_PATTERNS.some((pattern) => lower.includes(pattern));
      if (hasWeakPattern || secret.value.length < 32) {
        throw new Error(
          `[CRITICAL SECURITY VIOLATION] ${secret.name} is using a weak or default value in production. LearnLoop will not boot.`,
        );
      }
    }

    if (env.APP_ORIGIN.startsWith('http://localhost')) {
      throw new Error('[CRITICAL] APP_ORIGIN cannot be localhost in production mode.');
    }
  }

  return env;
}

export const env = validateEnv();

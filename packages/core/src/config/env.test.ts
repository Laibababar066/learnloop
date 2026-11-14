import { describe, it, expect } from 'vitest';
import { validateEnv } from './env';

describe('Environment Validator & Production Secret Guard (SR-29)', () => {
  it('should accept valid development configuration with default secrets', () => {
    const rawEnv = {
      NODE_ENV: 'development',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
      SESSION_SECRET: 'dev_insecure_session_secret_learnloop_min_32_chars_long!',
      FILE_SIGNING_SECRET: 'dev_insecure_file_signing_secret_learnloop_min_32_chars_long!',
      APP_ORIGIN: 'http://localhost:3000',
      ADMIN_ORIGIN: 'http://localhost:3001',
    };

    const parsed = validateEnv(rawEnv);
    expect(parsed.NODE_ENV).toBe('development');
    expect(parsed.SESSION_SECRET).toBe(rawEnv.SESSION_SECRET);
  });

  it('should reject when SESSION_SECRET is shorter than 32 characters', () => {
    const rawEnv = {
      NODE_ENV: 'development',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
      SESSION_SECRET: 'short_secret',
      FILE_SIGNING_SECRET: 'dev_insecure_file_signing_secret_learnloop_min_32_chars_long!',
    };

    expect(() => validateEnv(rawEnv)).toThrow(/SESSION_SECRET must be at least 32 characters long/);
  });

  it('should refuse to boot in production if secrets contain weak or dev patterns', () => {
    const rawEnv = {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://user:pass@db.example.com:5432/proddb',
      SESSION_SECRET: 'dev_insecure_session_secret_learnloop_min_32_chars_long!',
      FILE_SIGNING_SECRET: 'super_secure_random_production_secret_key_1234567890!',
      APP_ORIGIN: 'https://learnloop.pk',
      ADMIN_ORIGIN: 'https://admin.learnloop.pk',
    };

    expect(() => validateEnv(rawEnv)).toThrow(
      /\[CRITICAL SECURITY VIOLATION\] SESSION_SECRET is using a weak or default value in production/,
    );
  });

  it('should successfully boot in production with strong, non-weak secrets', () => {
    const rawEnv = {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://user:pass@db.example.com:5432/proddb',
      SESSION_SECRET: 'k8F9_bX7#mQ2$zL5*vN1@wP4^yR8&jT0~uE3+hA6=',
      FILE_SIGNING_SECRET: 'p4W9_vX2#yZ8$bC5*qN7@mR3^tK1&lH6~eG0+jD9=',
      APP_ORIGIN: 'https://learnloop.pk',
      ADMIN_ORIGIN: 'https://admin.learnloop.pk',
    };

    const parsed = validateEnv(rawEnv);
    expect(parsed.NODE_ENV).toBe('production');
    expect(parsed.SESSION_SECRET).toBe(rawEnv.SESSION_SECRET);
  });
});

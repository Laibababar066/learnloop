import { hash, verify } from '@node-rs/argon2';
import { COMMON_PASSWORDS } from './common-passwords';

/**
 * SR-01: Password Hashing & Strength Rules
 * - Hash with Argon2id (memoryCost: 65536 = 64MB, timeCost: 3, parallelism: 4)
 * - Min 10 characters
 * - Reject top common passwords
 * - Reject if contains email prefix or user's name
 */

export interface PasswordValidationResult {
  isValid: boolean;
  error?: string;
}

export function validatePasswordStrength(
  password: string,
  fullName?: string,
  email?: string,
): PasswordValidationResult {
  if (password.length < 10) {
    return {
      isValid: false,
      error: 'Password must be at least 10 characters long.',
    };
  }

  const lowerPass = password.toLowerCase();

  if (COMMON_PASSWORDS.has(lowerPass)) {
    return {
      isValid: false,
      error: 'Password is too common or easily guessable.',
    };
  }

  if (email) {
    const emailPrefix = email.split('@')[0]?.toLowerCase();
    if (emailPrefix && emailPrefix.length >= 3 && lowerPass.includes(emailPrefix)) {
      return {
        isValid: false,
        error: 'Password cannot contain your email username.',
      };
    }
  }

  if (fullName) {
    const nameParts = fullName
      .toLowerCase()
      .split(/\s+/)
      .filter((part) => part.length >= 3);
    for (const part of nameParts) {
      if (lowerPass.includes(part)) {
        return {
          isValid: false,
          error: 'Password cannot contain parts of your name.',
        };
      }
    }
  }

  return { isValid: true };
}

/**
 * Hash password using Argon2id with OWASP-recommended parameters
 */
export async function hashPassword(password: string): Promise<string> {
  return hash(password, {
    memoryCost: 65536, // 64 MB
    timeCost: 3,
    outputLen: 32,
    parallelism: 4,
  });
}

/**
 * Verify password against Argon2id hash
 */
export async function verifyPassword(hashString: string, password: string): Promise<boolean> {
  try {
    return await verify(hashString, password);
  } catch {
    return false;
  }
}

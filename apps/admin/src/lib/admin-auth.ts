import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE_NAME,
  generateCsrfToken,
  validateAdminSession,
  verifyCsrfToken,
} from '@learnloop/core';

export const ADMIN_ORIGIN = process.env.ADMIN_ORIGIN ?? 'http://localhost:3001';

export async function getAdminRequestSession(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const session = await validateAdminSession(token);
  return session ? { token, session } : null;
}

export function hasTrustedAdminOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin') ?? req.headers.get('referer');
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(ADMIN_ORIGIN).origin;
  } catch {
    return false;
  }
}

export async function getAdminMutationSession(req: NextRequest) {
  if (!hasTrustedAdminOrigin(req)) return null;
  const current = await getAdminRequestSession(req);
  const token = req.headers.get('x-csrf-token') ?? '';
  if (!current || !verifyCsrfToken(current.token, token)) return null;
  return current;
}

export function adminSessionResponse(response: NextResponse, token: string): NextResponse {
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return response;
}

export function clearAdminSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}

export function getAdminCsrfToken(token: string): string {
  return generateCsrfToken(token);
}
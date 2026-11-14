import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME, validateSession } from '@learnloop/core/auth/session';
import { generateCsrfToken } from '@learnloop/core/security/csrf';

/**
 * GET /api/auth/csrf
 *
 * Issues a CSRF token bound to the current active session.
 * Used by client contexts and forms before submitting state-changing requests.
 */
export async function GET() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return NextResponse.json({ csrfToken: null }, { status: 200 });
  }

  const session = await validateSession(sessionToken);
  if (!session) {
    return NextResponse.json({ csrfToken: null }, { status: 200 });
  }

  const csrfToken = generateCsrfToken(sessionToken);
  return NextResponse.json({ csrfToken }, { status: 200 });
}


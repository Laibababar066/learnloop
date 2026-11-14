import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { ZodSchema, ZodError } from 'zod';
import { validateSession, SESSION_COOKIE_NAME, type SessionData } from '../auth/session';
import { verifyCsrfToken, validateCsrfHeaders } from '../security/csrf';
import { checkRateLimit } from '../security/rate-limit';
import { logAuditEvent } from '../audit/chain';

/**
 * Central Request Pipeline (Chunk 3)
 *
 * Composable middleware wrappers for Next.js App Router route handlers.
 * Every state-changing route MUST use these guards. An ESLint rule or
 * test should verify no route bypasses the pipeline.
 *
 * Usage:
 *   export const POST = pipeline(
 *     withRateLimit('signup', 5, 60),
 *     withValidation(signupSchema),
 *   )(async (req, ctx) => { ... });
 */

// ─── Types ────────────────────────────────────────────────────────

export interface PipelineContext {
  session?: SessionData;
  body?: unknown;
  ip: string;
  userAgent: string;
}

export type PipelineHandler = (req: NextRequest, ctx: PipelineContext) => Promise<NextResponse>;

export type Middleware = (next: PipelineHandler) => PipelineHandler;

// ─── Helpers ──────────────────────────────────────────────────────

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1'
  );
}

function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

// ─── Session helper for Server Components ─────────────────────────

export async function getSessionFromCookies(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return validateSession(token);
}

// ─── Cookie helpers ───────────────────────────────────────────────

const isDev =
  process.env.NODE_ENV !== 'production' && process.env.ALLOW_INSECURE_DEV_COOKIES === 'true';

export function setSessionCookie(response: NextResponse, token: string): void {
  const maxAge = 7 * 24 * 60 * 60; // 7 days
  const cookieName = isDev ? 'll_session' : '__Host-ll_session';

  response.cookies.set(cookieName, token, {
    httpOnly: true,
    secure: !isDev,
    sameSite: 'lax',
    path: '/',
    maxAge,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  const cookieName = isDev ? 'll_session' : '__Host-ll_session';

  response.cookies.set(cookieName, '', {
    httpOnly: true,
    secure: !isDev,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

// ─── Middleware: withAuth ──────────────────────────────────────────

/**
 * Requires a valid session. Injects ctx.session.
 * Returns 401 if no valid session found.
 */
export function withAuth(next: PipelineHandler): PipelineHandler {
  return async (req, ctx) => {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!token) {
      return jsonError('Authentication required.', 401);
    }

    const session = await validateSession(token);
    if (!session) {
      return jsonError('Session expired or invalid.', 401);
    }

    ctx.session = session;
    return next(req, ctx);
  };
}

// ─── Middleware: withCsrf ─────────────────────────────────────────

/**
 * Validates CSRF token on state-changing requests.
 * Checks both the x-csrf-token header (double-submit) AND Origin/Referer.
 * Returns 403 on failure.
 */
export function withCsrf(next: PipelineHandler): PipelineHandler {
  return async (req, ctx) => {
    const method = req.method.toUpperCase();

    // Safe methods skip CSRF
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      return next(req, ctx);
    }

    // 1. Origin/Referer verification
    const allowedOrigins = [process.env.APP_ORIGIN ?? 'http://localhost:3000'];
    const originCheck = validateCsrfHeaders({
      method,
      origin: req.headers.get('origin'),
      referer: req.headers.get('referer'),
      allowedOrigins,
    });

    if (!originCheck.isValid) {
      return jsonError(originCheck.error ?? 'CSRF check failed.', 403);
    }

    // 2. Token verification (requires session)
    if (ctx.session) {
      const cookieStore = await cookies();
      const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
      const csrfToken = req.headers.get('x-csrf-token');

      if (!sessionToken || !csrfToken) {
        return jsonError('CSRF token missing.', 403);
      }

      if (!verifyCsrfToken(sessionToken, csrfToken)) {
        return jsonError('CSRF token invalid.', 403);
      }
    }

    return next(req, ctx);
  };
}

// ─── Middleware: withRateLimit ─────────────────────────────────────

/**
 * Applies sliding-window rate limiting per IP.
 * Returns 429 if exceeded.
 */
export function withRateLimit(
  prefix: string,
  maxRequests: number = 10,
  windowSeconds: number = 60,
): Middleware {
  return (next) => async (req, ctx) => {
    const key = `${prefix}:${ctx.ip}`;
    const result = checkRateLimit(key, maxRequests, windowSeconds);

    if (!result.isAllowed) {
      const response = jsonError('Too many requests. Please try again later.', 429);
      response.headers.set('Retry-After', result.resetSeconds.toString());
      return response;
    }

    return next(req, ctx);
  };
}

// ─── Middleware: withValidation ────────────────────────────────────

/**
 * Parses request body through a zod schema.
 * Injects ctx.body with the validated & typed result.
 * Returns 400 with field-level errors on failure.
 * SR-09: Rejects unknown fields by default.
 */
export function withValidation<T>(schema: ZodSchema<T>): Middleware {
  return (next) => async (req, ctx) => {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return jsonError('Invalid JSON body.', 400);
    }

    const result = schema.safeParse(rawBody);
    if (!result.success) {
      const fieldErrors = (result.error as ZodError).flatten().fieldErrors;
      return NextResponse.json(
        { error: 'Validation failed.', fields: fieldErrors },
        { status: 400 },
      );
    }

    ctx.body = result.data;
    return next(req, ctx);
  };
}

// ─── Middleware: withAudit ─────────────────────────────────────────

/**
 * Logs an audit event after the handler completes successfully.
 */
export function withAudit(action: string): Middleware {
  return (next) => async (req, ctx) => {
    const response = await next(req, ctx);

    // Only audit successful responses (2xx)
    if (response.status >= 200 && response.status < 300) {
      await logAuditEvent({
        userId: ctx.session?.userId,
        action,
        ipAddress: ctx.ip,
        userAgent: ctx.userAgent,
      }).catch((err) => {
        console.error('[Audit] Failed to log event:', err);
      });
    }

    return response;
  };
}

// ─── Pipeline Composer ────────────────────────────────────────────

/**
 * Composes middlewares left-to-right around a final handler.
 *
 * Example:
 *   export const POST = pipeline(
 *     withRateLimit('login', 10, 60),
 *     withValidation(loginSchema),
 *   )(async (req, ctx) => { ... });
 */
export function pipeline(...middlewares: Middleware[]) {
  return (handler: PipelineHandler) => {
    // Apply middlewares right-to-left so they execute left-to-right
    const composed = middlewares.reduceRight<PipelineHandler>((next, mw) => mw(next), handler);

    // Return a standard Next.js route handler
    return async (req: NextRequest): Promise<NextResponse> => {
      const ctx: PipelineContext = {
        ip: getClientIp(req),
        userAgent: req.headers.get('user-agent') ?? '',
      };
      return composed(req, ctx);
    };
  };
}

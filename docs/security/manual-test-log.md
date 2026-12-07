# Manual Security Test Log

## Chunk 15 Vercel Backend Runtime (2026-12-07)

- Before the fix, production `/` and `/admin` returned HTTP 200, but `GET /api/search?q=DSA%20NUST` returned HTTP 500. Empty requests to `/api/auth/signup`, `/api/auth/login`, and `/admin/api/auth/login` also returned HTTP 500 before input validation.
- After the fix, both production builds completed with process-local settings. The affected `.nft.json` manifests list `libquery_engine-rhel-openssl-3.0.x.so.node`. All three auth route manifests also list Argon2 and the native binding selected for this Windows build.
- Native Argon2id verification was exercised from each app's dependency tree. Matching input passed and different input was rejected. The SMTP regression tests confirmed authenticated STARTTLS in production and MailHog defaults in development. Real SMTP delivery needs a deployed provider and an authorized test mailbox.
- The Vitest suite passed 83 tests in 19 files. Playwright listed zero configured test files. The production HTTP checks exercise route startup without creating an account or sending an email.

## CSP Static Rendering Correction (2026-12-07)

- **Method**: After forwarding CSP to the internal request, rechecked production HTML and found 0/25 scripts still carried a nonce. Compared this with Next.js's CSP documentation: nonce injection requires dynamic rendering, while `/` was statically prerendered.
- **Correction**: Forced dynamic rendering at the web root layout while preserving the strict nonce policy.
- **Observed Result**: Local optimized web build passed; route output marks `/` and student routes as dynamically server-rendered. Deployment `learnlooop-px875ffdy` is Ready; live HTML has 27 script tags and all 27 nonce attributes match the response CSP.

## Student UI Hydration Diagnosis (2026-12-07)

- **Method**: Inspected the production response's CSP and rendered script tags after the student page flashed and became blank.
- **Observed Result**: CSP contained a fresh nonce in `script-src`, but none of 25 script tags had a nonce; 18 were inline. Such scripts are rejected by the policy, preventing Next.js client hydration. The admin path rendered independently.
- **Correction**: Middleware now forwards the nonce-bearing CSP as an internal request header so Next can emit matching script nonces. The same strict CSP remains on the response.
- **Result**: Web production build passed; refreshed deployment's CSP nonce and all script nonce attributes match exactly.

## Production UI Smoke Check (2026-12-07)

- **Method**: Requested the production student route and admin route on the Ready deployment alias, then requested the URL shown in the user's browser screenshot.
- **Expected Result**: Both LearnLoop routes return the deployed Next.js UI; the browser's URL should resolve to that same deployment.
- **Observed Result**: `learnlooop-psi.vercel.app/` and `/admin` returned HTTP 200 with LearnLoop page titles and Next.js assets. `learnlooop.vercel.app/` returned a small Vite starter document (`/vite.svg`, no Next.js markers), and `/admin` returned 404.
- **Result**: Current app is live at the `-psi` alias. After aligning production origin variables, deployment `dpl_dTiGjaPQ6z9UrNutJovnB5NoGKE2` is Ready and both routes still return 200. The screenshot alias is attached to a different Vercel owner/project and cannot be changed by this CLI account.

## Vercel Production Retry (2026-12-07)

- **Method**: Inspected Vercel logs; corrected production secrets and origins using the authenticated CLI; changed the middleware runtime to Node.js; ran the web production build locally.
- **Observed Result**: Previous Vercel failure was due to weak/default `SESSION_SECRET`, then localhost `APP_ORIGIN`, followed by the platform rejecting Edge middleware in Services. Strong sensitive secrets and production origins are now set in Vercel; local optimized web build passes with Node middleware.
- **Secret handling**: Values were generated locally and sent to Vercel through stdin; they were not printed, committed, or added to `.env`.
- **Result**: Local build PASS; Vercel production result is pending the push-triggered redeployment. No test suite was run for this urgent deploy attempt.

## Deployment Build Regression (2026-12-07)

- **Method**: Ran TypeScript checking, Prisma Client generation, both Next.js production builds, the full Vitest suite and ESLint after the Vercel `sessions` route reported an implicit-`any` failure.
- **Expected Result**: Session list entries have an explicit type and both app builds can generate and consume Prisma Client.
- **Observed Result**: Typecheck passed; Prisma generation passed after stopping local dev servers; web and admin production builds passed; 81 tests passed; lint had 0 errors and 8 existing warnings. The package build wrapper's repeated Prisma generation encountered a Windows DLL lock, so the optimized Next builds were run directly after successful generation.
- **Result**: PASS for code/type/build checks. Vercel-hosted deployment status remains pending; no browser/device test was performed.

## Vercel Deployment Attempt (2026-12-07)

- **Method**: Checked Vercel CLI authentication with `vercel whoami`, then attempted device login with `vercel login`.
- **Expected Result**: Authenticate the CLI, link the repository to the configured Vercel project, and continue to a preview deployment.
- **Observed Result**: The stored token was rejected as invalid. Device login did not complete because Vercel endpoint requests timed out. No project was linked and no build or deployment was created.
- **Result**: BLOCKED by authentication/network access; no production environment values were transferred.

## Presentation Notes Update

- **Review**: Compared the speaker notes with the authentication/session, request pipeline, resource policy, Prisma search, upload storage and security test evidence.
- **Observed Result**: Notes distinguish implemented behavior from unit/mocked evidence and pending live checks. The deck regenerated with 16 slides and the audit count corrected to 51, matching the latest recorded audit.
- **Attack performed**: None. This documentation update changed no application security controls and adds no test result.
- **Result**: Documentation consistency review only; existing requirement statuses remain unchanged.

## Chunk 13: Vercel Deployment Configuration

### Test 1: Service Path and API Routing

- **Method**: Validated the root `vercel.json` service names, service roots, rewrite order, and admin `/admin` base-path configuration. Searched admin source for unprefixed root-relative API and navigation paths.
- **Expected Result**: `/admin` and `/admin/...` route to the admin service; other paths route to web; admin client requests remain under `/admin`; no internal bindings exist because neither app calls the other over HTTP.
- **Observed Result**: Config and admin URL checks passed. Admin TypeScript check passed. Admin production build passed with temporary process-only production-valid secrets. The web build was blocked by `ENOSPC` on C:. No live Vercel deployment or attack test was performed.
- **Result**: PARTIAL; deployment behavior remains unverified on Vercel.

### Test 2: Production Dependency and Disk Checks

- **Method**: Ran the project security audit and attempted to save its output under `docs/security/tool-output/`.
- **Expected Result**: Dependency and static-analysis output is saved for review.
- **Observed Result**: The audit reported 51 dependency advisories (including 4 critical and 13 high) and ESLint findings. Writing the generated report failed because C: had no free space. Existing reports were not modified.
- **Result**: BLOCKED by disk capacity; no dependency findings were marked fixed.

## Chunk 0: Project Rules and Handoff

- Repository structure, handoff log, and rules initialized.

---

## Chunk 1: Foundation Baseline

### Test 1: Production Startup Guard against Weak Secrets (SR-29)

- **Method**: Set `NODE_ENV=production` and `SESSION_SECRET=dev_insecure_session_secret_learnloop_min_32_chars_long!`. Attempted to initialize configuration module.
- **Expected Result**: System throws `[CRITICAL SECURITY VIOLATION]` and refuses to boot.
- **Observed Result**: Verified by Vitest test in `packages/core/src/config/env.test.ts` throwing expected exception: `[CRITICAL SECURITY VIOLATION] SESSION_SECRET is using a weak or default value in production. LearnLoop will not boot.`
- **Result**: PASS.

### Test 2: Short Secret Rejection (< 32 characters)

- **Method**: Provided `SESSION_SECRET=short_secret` (12 characters).
- **Expected Result**: Zod schema validation failure.
- **Observed Result**: Caught validation exception: `SESSION_SECRET must be at least 32 characters long`.
- **Result**: PASS.

### Test 3: Admin vs Web Port Separation (SR-28)

- **Method**: Verified `apps/web/package.json` specifies port 3000 and `apps/admin/package.json` specifies port 3001.
- **Expected Result**: Distinct origins for web client and admin moderation console.
- **Observed Result**: Web operates on `http://localhost:3000`; Admin operates on `http://localhost:3001`.
- **Result**: PASS.

---

## Chunk 2: Design System & Security Headers

### Test 1: Clickjacking & Frame Ancestor Defense (SR-12)

- **Method**: Inspected middleware response headers for `X-Frame-Options` and `Content-Security-Policy`.
- **Expected Result**: `X-Frame-Options: DENY` and `frame-ancestors 'none'` present on all routes.
- **Observed Result**: Response headers verified by `tests/security/headers.test.ts`.
- **Result**: PASS.

### Test 2: Nonce-Based Content Security Policy (SR-10)

- **Method**: Evaluated `Content-Security-Policy` header emitted by `apps/web/src/middleware.ts`.
- **Expected Result**: Header contains `script-src 'self' 'nonce-<base64>'` and blocks unauthorized inline scripts.
- **Observed Result**: Base64 nonces correctly generated per request and asserted in automated Vitest suite.
- **Result**: PASS.

---

## Chunk 5: Home, Explore, Search & Resource Detail

### Test 1: Search Parameter Validation & Length Bounds (SR-09)

- **Method**: Passed queries of 201+ characters and negative price/semester filters to `searchQuerySchema`.
- **Expected Result**: Zod validation throws error rejecting query length and invalid numbers.
- **Observed Result**: Rejected with `Query must be at most 200 characters`. Verified in `tests/search/validation.test.ts`.
- **Result**: PASS.

### Test 2: SQL Injection String Handling (SR-11)

- **Method**: Submitted queries containing `' OR '1'='1`, `'; DROP TABLE "Resource";--`, and `UNION SELECT`.
- **Expected Result**: Parsed strictly as literal strings; parameterized query execution by Prisma ORM prevents SQL interpretation.
- **Observed Result**: Query parser and validation schema accept them safely as plain text without throwing or executing SQL. Verified in `tests/search/validation.test.ts` and `tests/search/query-parser.test.ts`.
- **Result**: PASS.

### Test 3: Draft Resource IDOR Containment & 404 Enumeration Resistance (SR-08, SR-31)

- **Method**: Attempted to access an unauthenticated/unauthorized student's draft resource using `canViewResource` / `getResourceDetail`.
- **Expected Result**: Access denied with `null` / `404 Not Found` (identical response to a non-existent resource ID).
- **Observed Result**: Anonymous and non-owner student requests returned `null` (404), while author and moderator/admin received the resource. Verified in `tests/search/resource-policy.test.ts`.
- **Result**: PASS.

### Test 4: Sliding-Window Rate Limiting (SR-03)

- **Method**: Fired rapid request bursts exceeding max threshold against discovery rate limiter.
- **Expected Result**: First N requests succeed with decrementing remaining counter; (N+1)th request returns `isAllowed: false` and integer `resetSeconds`.
- **Observed Result**: Accurately throttled with `isAllowed: false`. Verified in `tests/search/rate-limit.test.ts`.
- **Result**: PASS.

### Test 5: Output Encoding & Stored XSS Mitigation (SR-10)

- **Method**: Scanned JSX codebase for `dangerouslySetInnerHTML` on user content, and tested entity encoding on `<script>`, `onerror=`, `<iframe>` tags.
- **Expected Result**: Zero instances of `dangerouslySetInnerHTML` on user data; all probe tags rendered harmlessly escaped.
- **Observed Result**: Verified in `tests/security/xss-output.test.ts`.
- **Result**: PASS.

### Test 6: SQL Injection at Prisma Query Construction (SR-11)

- **Method**: Sent `x%' OR 1=1; DROP TABLE Resource; --` through `searchQuerySchema` and `searchResources`, with Prisma mocked at the database client boundary.
- **Expected Result**: The payload remains a scalar search value inside Prisma's structured `contains` filters; it does not become raw SQL or query operators.
- **Observed Result**: `tests/search/prisma-search.test.ts` asserts the count and result queries use the expected structured filter and passes. PostgreSQL execution was not exercised because no database is running.
- **Result**: PASS (service query construction; database integration unverified).

---

## Chunk 6: Secure Upload, Review Queue & My Library

### Test 1: Upload Type Confusion and Active Content (SR-13)

- **Method**: Submitted executable/double-extension names, incorrect MIME, non-PDF magic bytes, an oversized payload, encrypted PDF markers, and JavaScript/launch markers to the upload validator.
- **Expected Result**: Every malicious or unsupported file is rejected before storage.
- **Observed Result**: All attack cases rejected by `tests/security/upload-validation.test.ts`; valid single-extension PDF accepted.
- **Result**: PASS.

### Test 2: Direct Storage and Traversal (SR-14)

- **Method**: Attempted a storage root under the web public directory and keys containing `../` and Windows traversal separators.
- **Expected Result**: Public roots and traversal keys are rejected; generated storage keys are randomized and private.
- **Observed Result**: `packages/core/src/storage/local-storage.test.ts` verifies root rejection, key format, byte retrieval, and traversal rejection.
- **Result**: PASS.

### Test 3: Scanner Failure and Quarantine (SR-15)

- **Method**: Simulated ClamAV unavailable and infected outcomes through the admin rescan route.
- **Expected Result**: Unavailable scanner leaves records unchanged in quarantine; infected files become rejected and are never published.
- **Observed Result**: `tests/security/admin-scan.test.ts` passed both cases. Live ClamAV protocol integration was not run.
- **Result**: PASS (route behavior under mocked scanner; live scanner unverified).

### Test 4: Moderator Approval Gate (SR-07, SR-15)

- **Method**: Attempted approval without an admin session and approval of a quarantined file.
- **Expected Result**: Both attempts are denied without database update; a clean pending file can be approved and audited.
- **Observed Result**: `tests/security/admin-review.test.ts` passed these attempts and the valid review case.
- **Result**: PASS.

### Test 5: Admin Session and TOTP Enrollment Gate (SR-28)

- **Method**: Presented a student session and a moderator session without TOTP enrollment to the admin validator.
- **Expected Result**: Both sessions are denied; an enrolled moderator session is accepted.
- **Observed Result**: `packages/core/src/auth/admin-session.test.ts` passed all cases. Full login enrollment flow still needs end-to-end verification.
- **Result**: PASS (session policy unit tests; browser login unverified).

### Test 6: Signed Download Token (SR-16)

- **Method**: Modified token payload/signature and replayed an expired token.
- **Expected Result**: Tampered, malformed, and expired tokens are rejected.
- **Observed Result**: `packages/core/src/storage/signed-download.test.ts` passed. Download route entitlement rechecks are implemented but do not yet have route-level tests.
- **Result**: PASS (token primitive; route authorization unverified).

---

## Final Activity 8: Completion and Security Validation

### Test 1: Exact CSRF Origin and Deceptive Prefix (SR-06)

- **Method**: Submitted missing, malformed, exact, and prefix-sharing origins to `validateCsrfHeaders`; generated and tampered with session-bound HMAC CSRF tokens.
- **Expected Result**: Missing/malformed/deceptive origins and mismatched/tampered tokens are rejected; exact origin and matching token are accepted.
- **Observed Result**: The expanded `tests/security/headers.test.ts` suite passed all CSRF cases.
- **Result**: PASS.

### Test 2: Malicious Upload and Active Content (SR-13)

- **Method**: Submitted double-extension executable, encrypted PDF marker and JavaScript PDF marker to `validatePdfUpload`.
- **Expected Result**: Every probe throws `UploadValidationError` and no storage operation occurs.
- **Observed Result**: All three probes passed and the valid PDF fixture passed in `tests/security/headers.test.ts`.
- **Result**: PASS.

### Test 3: Security Header Regression (SR-10, SR-12)

- **Method**: Ran CSP/frame/MIME/referrer/permissions/DNS-prefetch header assertions.
- **Expected Result**: `DENY`, `nosniff`, strict CSP and restrictive permissions remain present.
- **Observed Result**: All 15 tests in `tests/security/headers.test.ts` passed.
- **Result**: PASS.

### Test 4: WSES Dashboard Calculation (Activity 5)

- **Method**: Calculated the 32 SR statuses with weighted status scores and ranked components by descending weighted score.
- **Expected Result**: Total score remains between 0 and 100, 32 requirements are counted, and component ranking is descending.
- **Observed Result**: Automated calculation returned 80/100; `packages/core/src/security/wses.test.ts` passed 3/3 tests.
- **Result**: PASS.

### Remaining Controlled-Environment Evidence

- Live logout/session reuse, Neon-backed object-IDOR, cross-role admin access and end-to-end upload/booking/checkout flows still require screenshots and HTTP results in this controlled environment. They are not recorded as passing based only on static analysis or unit tests.


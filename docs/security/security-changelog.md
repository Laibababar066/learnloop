# Security Changelog

## Chunk 15 Vercel Backend Runtime (2026-12-07)

- The deployed search and auth functions previously returned HTTP 500 while loading Prisma's Linux query engine and the native Argon2 package.
- Both Next.js apps now declare Argon2 as a runtime dependency and trace files from the workspace. Prisma generates both the platform-native and Vercel engines, and the Node.js route traces explicitly include the Vercel engine.
- The mail transport previously ignored configured credentials and disabled TLS. It now uses production SMTP authentication and requires encryption. Verification codes and recipient addresses are excluded from mail and OTP console logs.
- Both production builds, typecheck, and all 83 Vitest tests passed. Lint reported 8 existing warnings and zero errors. The dependency audit reported 53 advisories. See `tool-output/chunk-15-dependency-audit.txt` and `tool-output/chunk-15-eslint.txt`.

## CSP Nonce Rendering Follow-up (2026-12-07)

- **What changed**: Set the web root layout to `force-dynamic`. Next.js only injects CSP nonces during request-time rendering; prebuilt static HTML cannot carry a per-request nonce. Middleware forwards the same nonce-bearing CSP to Next and to the response.
- **Security impact**: Keeps strict nonce-based `script-src`; no `unsafe-inline` exception was added. Dynamic rendering trades static caching for correct per-request CSP and hydration.
- **Verification**: Optimized web production build passed and reports `/` and all app routes as dynamically rendered. Deployment `learnlooop-px875ffdy` is Ready; live response has 27/27 script nonce values matching the CSP header. Student and admin routes return HTTP 200.

## Student UI CSP Hydration Fix (2026-12-07)

- **What changed**: Forwarded the nonce-bearing CSP header from web middleware to the Next.js request, in addition to the existing response header, so Next can attach the nonce to inline hydration scripts.
- **Security impact**: Preserves strict `script-src` nonce enforcement; no unsafe-inline exception was added. This fixes client hydration being blocked by the CSP.
- **Verification**: Before the fix, the live response showed a CSP nonce but 0 nonce attributes among 25 script tags (18 inline). After forwarding CSP and enabling dynamic rendering, deployment `learnlooop-px875ffdy` is Ready and all 27 script tags carry a nonce matching the CSP.

## Production UI Deployment Verification (2026-12-07)

- **What changed**: Deployed the current LearnLoop app to the accessible Vercel project alias `learnlooop-psi.vercel.app`; the existing screenshot alias `learnlooop.vercel.app` remains bound to a different Vercel project outside the authorized team.
- **Security impact**: Production secrets remain stored as sensitive Vercel variables. The screenshot alias is not changed because this team lacks ownership; the active app uses its own configured production origin.
- **Verification**: Latest origin-aligned Vercel deployment `dpl_dTiGjaPQ6z9UrNutJovnB5NoGKE2` is Ready. HTTP GET returned 200 and a LearnLoop Next.js title for `/` and `/admin` on the working alias. The old alias returns a 1.4 KB Vite starter document and `/admin` 404.

## Vercel Production Compatibility (2026-12-07)

- **What changed**: Set the web security middleware runtime to Next.js 15.5's Node.js runtime because Vercel Services rejects Edge Function output. Rotated `SESSION_SECRET` and `FILE_SIGNING_SECRET` and corrected `APP_ORIGIN` / `ADMIN_ORIGIN` in Vercel Production settings; secret values remain only in Vercel.
- **Security impact**: The same CSP nonce and response security headers remain enforced by the middleware; production secret checks remain enabled. The admin and web still share one origin under `/admin`, so this does not restore SR-28 origin isolation.
- **Verification**: Local optimized web build passed with temporary process-only secrets. No test suite was run for this urgent deployment attempt. Vercel redeployment after the Node-runtime change is pending.

## Vercel Typecheck Build Fix (2026-12-07)

- **What changed**: Added the explicit `UserSessionSummary` type to the session-listing helper and API map callback. Added Prisma Client generation during install and app builds so deployment type generation does not depend on a pre-generated local client.
- **Security impact**: Type/build reliability only; no authorization or session behavior changed.
- **Verification**: `pnpm typecheck`, web and admin optimized builds, and all 81 tests passed. Builds used temporary process-only secrets; no secrets were committed. Lint has 0 errors and 8 existing warnings.

## Vercel Deployment Attempt (2026-12-07)

- **What changed**: No application or deployment configuration changed. The deployment attempt stopped before project linking because the saved Vercel CLI token was invalid and the device-login flow timed out reaching Vercel.
- **Security impact**: No production deployment was created. Existing caveats remain: `/admin` shares the student origin in the current routing configuration, and local-disk uploads are not durable on Vercel Functions.
- **Verification**: `vercel whoami` rejected the saved token; `vercel login` did not complete. No build or remote deployment was run.

## Presentation Notes Update

- **What changed**: Added a slide-by-slide class script explaining authentication and logout, role/object authorization, server-side validation, parameterized Prisma access, XSS protections, sensitive information and private file handling. Corrected the deck's dependency-audit figure to the latest recorded count of 51 advisories.
- **Security impact**: Documentation only; no application security behavior or requirement status changed. The notes distinguish automated/mocked tests from live integration evidence and retain known limitations.
- **Verification**: Regenerated the 16-slide PowerPoint successfully. No new attack test was performed or claimed.

## Chunk 13: Vercel Single-Deployment Routing

- **What changed**: Added a single Vercel Services deployment with `admin` under `/admin` and `web` at `/`; configured the admin Next.js `basePath` and prefixed its client API and navigation paths.
- **Security impact**: Admin and web now share an origin in the requested path-based setup. The separate admin cookie and TOTP remain, but same-origin routing does not satisfy SR-28 origin isolation. A separate admin hostname is required to restore that boundary.
- **Runtime limitation**: The local-disk storage adapter is not durable in Vercel serverless functions. Persistent object storage remains required for production uploads/downloads.
- **Verification**: Admin typecheck passed. No deployed Vercel preview or manual attack test was performed; SR-28 is not marked Verified.

## Chunk 0: Project Rules and Handoff

- Initialized repository structure, AGENTS.md project rules, and STATE.md handoff tracking.

---

## Chunk 1: Foundation (Scaffolding & Security Architecture Baseline)

### 1. Monorepo Isolation & Port Separation

- **What was hardened**: Separated student application (`apps/web`, port 3000) and administrative console (`apps/admin`, port 3001) at the workspace level.
- **Why**: Eliminates shared session cookie leakage and prevents horizontal privilege escalation where standard students try to access admin routes (SR-28).
- **Before / After**:
  - _Before_: No monorepo structure.
  - _After_: Separate application packages with dedicated ports, discrete cookie scopes, and independent build boundaries.

### 2. Environment Startup Guard (SR-29)

- **What was hardened**: Created Zod-based environment validator (`packages/core/src/config/env.ts`) that enforces minimum 32-character secrets and actively rejects default, insecure, or development secret strings when `NODE_ENV === 'production'`.
- **Why**: Prevents accidental deployment with vulnerable placeholder secrets (e.g., `dev_insecure_...`).
- **Before / After**:
  - _Before_: No environment validation.
  - _After_: Process immediately throws a critical security error and refuses to boot if weak secrets or localhost origins are detected in production. Verified by automated tests.

### 3. Comprehensive Relational Security Schema

- **What was hardened**: Designed complete Prisma schema covering all MVP entities with foreign key constraints, unique indexes, and security audit fields.
- **Why**:
  - `AuditLog` stores `prevHash` and `hash` to support tamper-evident cryptographic hash chaining (SR-27).
  - `ResourceFile` enforces `storageKey` outside web root and tracks `scanStatus` defaulting to `QUARANTINED` (SR-14, SR-15).
  - `Transaction` enforces unique `idempotencyKey` preventing duplicate charges (SR-19).
  - `Review` enforces compound unique constraint on `(interactionType, interactionId, authorId)` guaranteeing strictly one review per interaction (SR-22).
  - `User` includes lockout tracking (`failedLogins`, `lockedUntil`) and soft deletion support (`deletedAt`) (SR-03, SR-26).
- **Before / After**:
  - _Before_: No schema.
  - _After_: Complete production-grade data model preventing schema migrations in later chunks.

### 4. Static Analysis & Security Auditing (SR-30)

- **What was hardened**: Integrated `eslint-plugin-security` into the root ESLint configuration and created `scripts/audit.mjs` which runs both `pnpm audit` and static security checks, outputting logs into `docs/security/tool-output/`.
- **Why**: Provides automated CI and local pre-commit defense against known dependency CVEs and unsafe JavaScript patterns.
- **Before / After**:
  - _Before_: No security linting or dependency auditing script.
  - _After_: Single command `pnpm audit` runs dependency and AST security checks.

---

## Chunk 2: Design System & Landing Page (Content Security & Security Headers)

### 1. HTTP Security Headers & Clickjacking Protection (SR-12)

- **What was hardened**: Implemented Next.js edge middleware (`apps/web/src/middleware.ts`) enforcing `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-DNS-Prefetch-Control: off`, and HSTS headers.
- **Why**: Prevents clickjacking, MIME-sniffing exploits, domain prefetching tracking, and HTTP protocol downgrade.
- **Before / After**:
  - _Before_: Unprotected raw HTTP responses.
  - _After_: Every HTTP response emitted by the web app includes standard security headers. Tested via `tests/security/headers.test.ts`.

### 2. Strict Content Security Policy with Per-Request Nonces (SR-10)

- **What was hardened**: Configured per-request base64 cryptographic nonces injected into Content-Security-Policy `script-src` header and passed to components via request context header `x-nonce`. Restricted `frame-ancestors` to `'none'`, `object-src` to `'none'`, and `base-uri` to `'self'`.
- **Why**: Mitigates Cross-Site Scripting (XSS) attacks by rejecting execution of unauthorized inline scripts.
- **Before / After**:
  - _Before_: No Content-Security-Policy header.
  - _After_: Strict nonce-based CSP active on all web routes. Verified by automated tests.

---

## Chunk 5: Home, Explore, Search & Resource Detail (Discovery & Authorization Hardening)

### 1. Object-Level Authorization & Enumeration Resistance (SR-08, SR-31)

- **What was hardened**: Created centralized policy module (`packages/core/src/policy/resource-policy.ts`) enforcing deny-by-default on all resource queries. Resources with `DRAFT`, `PENDING_SCAN`, `PENDING_REVIEW`, `QUARANTINED`, or `REJECTED` status are only viewable by their owner or moderators/admins. Unauthenticated visitors or other students attempting to access unauthorized resources receive a `404 Not Found` (returning `null`) rather than `403 Forbidden`, preventing resource ID enumeration.
- **Why**: Prevents IDOR exploits where malicious users cycle cuid identifiers to scrape draft or quarantined malware uploads.
- **Before / After**:
  - _Before_: No resource policy checks.
  - _After_: Central policy module validates all resource requests before data leaves the server; tested in `tests/search/resource-policy.test.ts`.

### 2. Strict Search Parameter Validation & Parameterized Queries (SR-09, SR-11)

- **What was hardened**: Created Zod validation schemas (`packages/core/src/search/search-schemas.ts`) enforcing maximum query length of 200 characters, valid tab enums (`notes`, `tutors`, `skills`), clamped integer limits (1 to 50), and semester ranges (1 to 8). All database search operations are executed through Prisma's parameterized query builder with zero string concatenation.
- **Why**: Protects the database against denial-of-service via huge search strings, full-table scan crashes, and SQL injection payloads (`' OR 1=1--`).
- **Before / After**:
  - _Before_: No search parsing or validation.
  - _After_: All query parameters validated and coerced at the boundary before passing to Prisma; tested in `tests/search/validation.test.ts` and `tests/search/query-parser.test.ts`.

### 3. Output Encoding on User Content (SR-10)

- **What was hardened**: Ensured all user-submitted text fields (resource title, description, topics, author names) render exclusively through React JSX text interpolation with zero use of `dangerouslySetInnerHTML`. Seed data updated with active XSS probe payloads (`<script>`, `onerror=`, `<iframe>`) to continuously verify escaping.
- **Why**: Prevents stored XSS attacks if an author uploads notes with script tags or malicious HTML in titles or descriptions.
- **Before / After**:
  - _Before_: No resource detail rendering.
  - _After_: All rendering uses default HTML escaping; verified by automated tests in `tests/security/xss-output.test.ts`.

### 4. Search & Save Rate Limiting (SR-03)

- **What was hardened**: Applied sliding-window rate limiting on `/api/search` (30 req/min), `/api/search/suggestions` (60 req/min), and `/api/resources/[id]/save` (20 req/min).
- **Why**: Protects the discovery engine against bot scraping, database connection exhaustion, and bookmark spamming.
- **Before / After**:
  - _Before_: Unprotected endpoints.
  - _After_: In-memory sliding window tracks requests per IP/user identifier, returning `429 Too Many Requests` when limits are exceeded. Tested in `tests/search/rate-limit.test.ts`.

### 5. Search SQL Injection Regression Test (SR-11)

- **What was hardened**: Added `tests/search/prisma-search.test.ts`, which sends a SQL injection payload through the search service and asserts it remains a literal value in the Prisma `contains` filters used by both count and result queries.
- **Why**: The prior tests covered validation and token parsing but did not exercise the service's database-query construction boundary.
- **Before / After**:
  - _Before_: SQL payloads were accepted as search text by the schema, but no test checked the resulting Prisma filter.
  - _After_: A passing attack-oriented test verifies the Prisma query structure. It mocks Prisma and does not claim to exercise PostgreSQL wire-level binding or query plans.

---

## Chunk 6: Secure Upload, Review Queue & My Library

### 1. PDF Validation and Private Storage (SR-13, SR-14)

- **What was hardened**: Added PDF-only validation for extension, MIME, size, magic bytes, encryption, and active-content markers. Files are stored under random UUID names outside all public roots with owner-only permissions.
- **Why**: Prevents common disguised-file uploads and direct path access to user files.
- **Before / After**:
  - _Before_: No upload storage boundary or file validation existed.
  - _After_: Upload metadata and bytes are validated before private storage; attack tests cover double extensions, MIME spoofing, invalid signatures, oversize files, encryption, active content, public roots, and traversal keys.

### 2. Quarantine, Malware Scan and Moderation (SR-15)

- **What was hardened**: New uploads begin `QUARANTINED`. An optional ClamAV INSTREAM adapter and opt-in Compose profile scan files; scanner outages fail closed. The admin queue allows rescan and review, and approval requires a clean scan.
- **Why**: Prevents files that have not passed malware scanning and moderation from being published or downloaded.
- **Before / After**:
  - _Before_: Resource files had no upload, scanner, or review workflow.
  - _After_: Uploads remain private and quarantined until scan plus moderator approval. No live ClamAV server was available for integration verification.

### 3. Admin TOTP Boundary (SR-28)

- **What was hardened**: Replaced the static admin identity with password/TOTP enrollment and verification, a distinct `__Host-ll_admin_session` cookie, exact admin-origin checks, and CSRF protection on writes.
- **Why**: Keeps the moderation surface separate from student sessions and prevents unauthenticated publication actions.
- **Before / After**:
  - _Before_: Admin UI displayed a fake identity and queue counts.
  - _After_: Admin access is backed by a role-checked database session and TOTP enrollment; route tests attack unauthorized and quarantined approval attempts.

### 4. Entitled Resource Downloads (SR-16)

- **What was hardened**: Added five-minute HMAC-signed tokens bound to a user, resource, and file, with entitlement and clean-scan rechecks at delivery time.
- **Why**: Prevents direct storage-path access and stale/shared link use after entitlement changes.
- **Before / After**:
  - _Before_: The library and resource detail did not deliver stored files.
  - _After_: Authorized students request a short-lived link; storage keys remain server-side. Route-level authorization tests remain to be added.

---

## Final Activity 8: Security Validation and Submission Completion

### 1. Exact-Origin CSRF Matching (SR-06)

- **What was hardened**: Replaced prefix-based Origin/Referer matching in `packages/core/src/security/csrf.ts` with parsed exact `URL.origin` comparison and malformed-origin rejection.
- **Why**: Prevent a cross-origin host that shares the configured localhost or production origin prefix from passing the CSRF origin check.
- **Before / After**:
  - _Before_: `targetHeader.startsWith(allowed)` could accept deceptive prefixes.
  - _After_: only an exact parsed origin is accepted; missing or malformed headers are rejected.

### 2. Final Activity Attack Regression Suite

- **What was hardened**: Added Final Activity coverage in `tests/security/headers.test.ts` and `tests/security/final-activity-validation.test.ts` for missing/malformed CSRF headers, deceptive origin prefixes, session-token tampering, draft-resource object authorization, and malicious PDF uploads.
- **Why**: Converts the final security review from documentation-only claims into repeatable automated attacks.
- **Before / After**:
  - _Before_: several final controls lacked a single repeatable Final Activity test suite.
  - _After_: at least five independent security attack categories have executable automated evidence.

### 3. Evidence Honesty and Remaining Live Verification

- **What was documented**: `docs/final-activity-8.md` separates passing unit tests from database-backed and browser checks that still require a live environment.
- **Why**: The final project rules prohibit falsely marking a security requirement Verified without an attack test.
- **Before / After**:
  - _Before_: build success and mocked query tests were sometimes presented as broad security evidence.
  - _After_: live logout, database authorization and admin/browser flows are listed for controlled Neon/Docker recheck rather than overstated.

---

## Development Activities 5 and 7 Evidence Completion

- Added a reproducible WSES assessment module (`packages/core/src/security/wses.ts`) with a 32-SR weighted formula, descending component rankings and unit tests.
- Added the protected admin WSES dashboard at `apps/admin/src/app/wses/page.tsx` and API at `apps/admin/src/app/api/wses/route.ts`.
- Added `pnpm db:backup` using `scripts/backup-db.mjs` to support database setup/backup evidence.
- Added Activity 5 and Activity 6/7 deliverables under `docs/development-activity-5-wses.md` and `docs/development-activity-6-7.md`.

---


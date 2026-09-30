# Security Changelog

## Chunk 0: Project Rules and Handoff
- Initialized repository structure, AGENTS.md project rules, and STATE.md handoff tracking.

---

## Chunk 1: Foundation (Scaffolding & Security Architecture Baseline)

### 1. Monorepo Isolation & Port Separation
- **What was hardened**: Separated student application (`apps/web`, port 3000) and administrative console (`apps/admin`, port 3001) at the workspace level.
- **Why**: Eliminates shared session cookie leakage and prevents horizontal privilege escalation where standard students try to access admin routes (SR-28).
- **Before / After**:
  - *Before*: No monorepo structure.
  - *After*: Separate application packages with dedicated ports, discrete cookie scopes, and independent build boundaries.

### 2. Environment Startup Guard (SR-29)
- **What was hardened**: Created Zod-based environment validator (`packages/core/src/config/env.ts`) that enforces minimum 32-character secrets and actively rejects default, insecure, or development secret strings when `NODE_ENV === 'production'`.
- **Why**: Prevents accidental deployment with vulnerable placeholder secrets (e.g., `dev_insecure_...`).
- **Before / After**:
  - *Before*: No environment validation.
  - *After*: Process immediately throws a critical security error and refuses to boot if weak secrets or localhost origins are detected in production. Verified by automated tests.

### 3. Comprehensive Relational Security Schema
- **What was hardened**: Designed complete Prisma schema covering all MVP entities with foreign key constraints, unique indexes, and security audit fields.
- **Why**:
  - `AuditLog` stores `prevHash` and `hash` to support tamper-evident cryptographic hash chaining (SR-27).
  - `ResourceFile` enforces `storageKey` outside web root and tracks `scanStatus` defaulting to `QUARANTINED` (SR-14, SR-15).
  - `Transaction` enforces unique `idempotencyKey` preventing duplicate charges (SR-19).
  - `Review` enforces compound unique constraint on `(interactionType, interactionId, authorId)` guaranteeing strictly one review per interaction (SR-22).
  - `User` includes lockout tracking (`failedLogins`, `lockedUntil`) and soft deletion support (`deletedAt`) (SR-03, SR-26).
- **Before / After**:
  - *Before*: No schema.
  - *After*: Complete production-grade data model preventing schema migrations in later chunks.

### 4. Static Analysis & Security Auditing (SR-30)
- **What was hardened**: Integrated `eslint-plugin-security` into the root ESLint configuration and created `scripts/audit.mjs` which runs both `pnpm audit` and static security checks, outputting logs into `docs/security/tool-output/`.
- **Why**: Provides automated CI and local pre-commit defense against known dependency CVEs and unsafe JavaScript patterns.
- **Before / After**:
  - *Before*: No security linting or dependency auditing script.
  - *After*: Single command `pnpm audit` runs dependency and AST security checks.

---

## Chunk 2: Design System & Landing Page (Content Security & Security Headers)

### 1. HTTP Security Headers & Clickjacking Protection (SR-12)
- **What was hardened**: Implemented Next.js edge middleware (`apps/web/src/middleware.ts`) enforcing `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-DNS-Prefetch-Control: off`, and HSTS headers.
- **Why**: Prevents clickjacking, MIME-sniffing exploits, domain prefetching tracking, and HTTP protocol downgrade.
- **Before / After**:
  - *Before*: Unprotected raw HTTP responses.
  - *After*: Every HTTP response emitted by the web app includes standard security headers. Tested via `tests/security/headers.test.ts`.

### 2. Strict Content Security Policy with Per-Request Nonces (SR-10)
- **What was hardened**: Configured per-request base64 cryptographic nonces injected into Content-Security-Policy `script-src` header and passed to components via request context header `x-nonce`. Restricted `frame-ancestors` to `'none'`, `object-src` to `'none'`, and `base-uri` to `'self'`.
- **Why**: Mitigates Cross-Site Scripting (XSS) attacks by rejecting execution of unauthorized inline scripts.
- **Before / After**:
  - *Before*: No Content-Security-Policy header.
  - *After*: Strict nonce-based CSP active on all web routes. Verified by automated tests.


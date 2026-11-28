# Development Activities 6 and 7 — Secure Backend and Evidence

## Development Activity 6 — Secure coding

The implementation includes:

- Zod validation at API boundaries.
- Argon2id password hashing.
- DB-backed opaque sessions instead of browser-stored tokens.
- CSRF origin and HMAC token checks on mutations.
- Separate student and admin origins/cookies/TOTP.
- Object-level authorization for resources and private conversations.
- Parameterized Prisma database access.
- Private UUID storage, upload validation, scan quarantine and signed downloads.
- Security headers and nonce-based CSP.
- Audit chaining and append-only ledger models.

Automated security evidence: `tests/security/*.test.ts`, `packages/core/src/**/*.test.ts`, and `docs/security/manual-test-log.md`.

## Development Activity 7 — Backend, database and authentication

- Backend: Next.js App Router route handlers.
- Database: PostgreSQL through Prisma.
- Schema: `packages/core/prisma/schema.prisma`
- Seed: `packages/core/prisma/seed.ts`
- Setup/migrate/seed: `scripts/setup.mjs` and `pnpm --filter @learnloop/core db:push`
- Database backup: `pnpm db:backup` using `scripts/backup-db.mjs` (requires PostgreSQL `pg_dump` on PATH; the current Windows environment does not report `pg_dump`, so backup execution remains an environment-dependent test)
- Technical architecture: `docs/architecture.md`
- Database backup output location: `docs/security/tool-output/backups/`

## Authentication design

Activity 7 is explicitly documented as JWT, but the project rules for this repository state: “Sessions: our own DB-backed sessions in cookies (no JWT in localStorage).” LearnLoop follows that higher-priority project rule:

- Random opaque 256-bit session token.
- SHA-256 hash stored in PostgreSQL.
- HttpOnly `__Host-ll_session`/admin cookies.
- Absolute and idle expiry.
- Rotation on login and logout everywhere.
- RBAC and object-level authorization in server routes.

JWT was therefore not used as a browser credential. This is an implementation decision, not an omitted security control.

## Final security test cases

| ID | Test | Expected | Actual |
|---|---|---|---|
| ST-01 | Production weak secret | Refuse startup | PASS — env guard test |
| ST-02 | Other student opens draft resource | 404/null/no edit | PASS — resource policy tests |
| ST-03 | SQL injection search string | Literal Prisma filter, no SQL execution | PASS — Prisma construction test |
| ST-04 | Malicious/double-extension upload | Reject before storage | PASS — upload tests |
| ST-05 | Prefix-sharing or malformed CSRF Origin | 403/rejected | PASS — WSES and header suite |
| ST-06 | Tampered/expired signed download token | Rejected | PASS — signed-download tests |
| ST-07 | Unauthorized admin action | 401/403 | PASS — admin session/review tests |
| ST-08 | XSS stored text | React escaped/no inline HTML | PASS — XSS tests |

## Weaknesses and corrective actions

| Weakness | Discovery | Impact | Correction | Verification |
|---|---|---|---|---|
| Prefix-based CSRF origin matching | Code review | Prefix-sharing host could pass origin check | Exact parsed `URL.origin` comparison | PASS — header security suite |
| Premium preview pipeline incomplete | Implementation audit | Paid content could exceed intended preview | Preview status remains Partial; implementation/test must be completed before Verified | Documented honestly |
| Review anomaly detection incomplete | Schema/API audit | Sybil/review rings could remain undetected | Keep SR-23 Planned until automated anomaly controls exist | Documented honestly |
| Live database/browser authorization evidence incomplete | Existing handoff review | Unit tests alone do not prove route integration | Add controlled HTTP/browser evidence to tool-output | Partially pending |
| Legacy dependency vulnerabilities | `pnpm audit` | Exploitable packages in development/toolchain or runtime | Update Next, Vitest, Nodemailer, PostCSS and other patched versions; rerun audit | Pending remediation |

# Final Activity 8 — Completion, Security Testing and Validation

## Scope and module allocation

Because the prior activity submissions did not name individual owners in this repository, the independent workstreams are recorded as accountable module areas:

- **Member 1 — Student learning and sharing module:** profile/onboarding, cross-university search, resource discovery/upload/library, help requests and private interaction flows.
- **Member 2 — Trust, tutoring and administration module:** tutor profiles/bookings/reviews, reporting, transactions/ledger, moderator review, student verification and admin TOTP.

Replace the workstream labels with real names before printing/submitting, if required.

## Part A: module completion review

| Area | Intended operations | Result | Evidence |
|---|---|---|---|
| Authentication | Signup, OTP, login, logout, reset, sessions | Implemented | `packages/core/src/auth`, `apps/web/src/app/api/auth` |
| User/profile | Onboarding, profile update, verification state | Implemented | `apps/web/src/app/(app)/profile`, `/api/me/profile` |
| Resource module | Upload, list, detail, save, entitlement, download | Implemented | `apps/web/src/app/(app)/resources`, `/api/resources` |
| Help module | Create, respond, accept, status lifecycle, private chat | Implemented | `apps/web/src/app/(app)/help`, `/api/help-requests` |
| Tutor module | Profile, availability, booking, session status, review | Implemented | `apps/web/src/app/(app)/sessions`, `/api/tutors`, `/api/reviews` |
| Admin module | TOTP, verification, report resolution, resource scan/review | Implemented | `apps/admin`, `packages/core/src/auth/admin-session.ts` |
| Transactions | Server pricing, idempotency, sandbox state, ledger | Implemented with route-local code requiring future centralization | `apps/web/src/app/api/transactions/route.ts`, Prisma models |

### Identified and completed issues

1. CSRF origin checking used string-prefix matching. The final implementation now compares parsed URL origins exactly, preventing `trusted-origin.evil.test`-style bypasses.
2. Security traceability and manual evidence did not cover every later chunk. This document and the updated matrices add the missing Final Activity 8 accounting.
3. Attack-oriented tests did not cover final CSRF and malicious file cases in one repeatable suite. Added them to `tests/security/headers.test.ts`, alongside the existing header/XSS security coverage.
4. Browser/database evidence remains environment-dependent. Run it locally against Neon or Docker before the live demonstration; unit tests do not substitute for database-backed/Playwright evidence.

## Part B: final security test cases

| ID | Test | Expected | Actual/verification | Result |
|---|---|---|---|---|
| F8-01 | POST without Origin/Referer | 403 CSRF failure | Automated exact-origin test rejects missing header | PASS |
| F8-02 | POST from `localhost:3000.evil.test` | 403 cross-origin rejection | Prefix bypass is rejected by exact URL-origin comparison | PASS |
| F8-03 | Tamper or substitute CSRF/session token | 403 invalid or mismatched token | HMAC token and session-hash tests pass; tampered token rejected | PASS |
| F8-04 | Other student attempts to view/edit draft resource | 404/not visible; edit denied | Resource policy tests pass; owner/moderator allowed only | PASS |
| F8-05 | Upload `.exe`, double extension or active/encrypted PDF | Validation error, no storage | `validatePdfUpload` rejects each attack case | PASS |
| F8-06 | XSS and SQL payload in text/search input | Render safely or pass as literal parameter | Existing XSS and Prisma query-construction tests pass | PASS |
| F8-07 | Student calls moderator/admin route | 403 | Admin-session and admin-review tests pass | PASS |
| F8-08 | Logout/expired session reuse | Session deleted and further access denied | Session validator deletes expired/idle sessions; logout route revokes session | Needs live browser recheck |

## Identified weaknesses and corrections

### 1. Origin-prefix CSRF weakness

- **Affected:** all mutation routes using `withCsrf`.
- **Discovery:** code review of `validateCsrfHeaders`.
- **Impact:** a host sharing the configured origin prefix might bypass origin verification.
- **Correction:** exact parsed `URL.origin` comparison and malformed-origin rejection.
- **Verification:** `tests/security/headers.test.ts`.

### 2. Live database/browser evidence gap

- **Affected:** final authorization, logout, booking, messaging and admin demonstrations.
- **Discovery:** `STATE.md` recorded build/test success but called for live database-backed browser attacks.
- **Impact:** passing mocked/unit tests do not prove route integration.
- **Correction:** controlled live test run must be performed against Neon or Docker. Record request/response screenshots in `docs/security/tool-output/` and result in the manual test log.
- **Status:** documented remaining live verification, not falsely marked Verified.

### 3. Premium preview implementation gap

- **Affected:** SR-17 paid-resource previews.
- **Discovery:** implementation audit found preview metadata but no complete watermark/page-limited preview pipeline.
- **Impact:** paid content could be exposed beyond the intended preview.
- **Correction:** production completion work required before marking SR-17 Verified; keep it `Partially Implemented` until a generated preview is tested.

## Individual demonstration checklist

### Member 1

1. Signup/login and protected profile access.
2. Search, open a cross-university resource, save it and open library.
3. Upload valid and invalid files.
4. Create/respond/accept a help request and open private chat.
5. Demonstrate invalid input and unauthorized resource-ID access.

### Member 2

1. Become/verify tutor, create availability, book a session.
2. Change booking state and submit an eligible review.
3. Execute sandbox payment with idempotency and review ledger state.
4. Login to the separate admin origin with TOTP.
5. Resolve a report and review/quarantine a resource.

## Submission checklist

- Complete source code: repository root.
- Database setup: `docker-compose.yml`, `packages/core/prisma/schema.prisma`, `seed.ts`.
- Previous activities: architecture, IA, security evidence and this final report.
- Screenshots/evidence: place dated files under `docs/security/tool-output/`.
- Contribution details: fill real group-member names above before submission.

## Development Activities 5–7 verification

| Activity | Required evidence | Status | Location |
|---|---|---|---|
| Activity 5 | WSES calculation, dashboard, component rankings | Implemented | `docs/development-activity-5-wses.md`, `packages/core/src/security/wses.ts`, `apps/admin/src/app/wses/page.tsx`, `apps/admin/src/app/api/wses/route.ts` |
| Activity 6 | Secure coding, tests and improvements | Implemented with remaining documented gaps | `tests/security`, `packages/core/src/security`, `docs/development-activity-6-7.md` |
| Activity 7 | Backend, Prisma/PostgreSQL, authentication, authorization and documentation | Implemented | `apps/*/src/app/api`, `packages/core/prisma`, `docs/architecture.md`; database backup command is `pnpm db:backup` |

JWT is intentionally not used for browser authentication because project rules require DB-backed opaque session cookies. The submitted technical documentation records this design decision and its equivalent authorization controls.

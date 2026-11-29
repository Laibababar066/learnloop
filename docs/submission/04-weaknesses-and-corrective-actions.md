# Identified Security Weaknesses and Corrective Actions

This document records weaknesses found through code review and testing. Passing controls are included only as verification evidence, not as fake vulnerabilities.

| ID | Module/component | Weakness discovered | How discovered | Security impact | Corrective action | Status |
|---|---|---|---|---|---|---|
| SW-01 | Student mutations/CSRF | Origin matching used `startsWith`, so a host sharing the configured prefix could potentially match | Code review of `validateCsrfHeaders` | Cross-origin state-changing requests might bypass origin validation | Changed to exact `new URL(origin).origin` comparison and reject malformed/missing origins | **Corrected and tested** |
| SW-02 | Search | SQL-injection test evidence depended on mocked Prisma construction | Implementation/test review | Mocking did not prove live PostgreSQL behavior | Retained parameterized Prisma implementation and document live database test as remaining | **Partial/live test pending** |
| SW-03 | Paid previews | Preview metadata exists but no complete watermark or page-limit pipeline | Implementation audit | Paid document scraping or preview overexposure | Marked SR-17 Partially Implemented; production preview generation remains required | **Open** |
| SW-04 | Reviews | No automated review anomaly engine | Schema/API review | Burst, reciprocal or new-account review manipulation | SR-23 remains Planned; add burst, reciprocal and account-age rules before Verified | **Open** |
| SW-05 | Ledger | `LedgerEntry` has no database trigger/RLS preventing updates/deletes | Prisma schema review | Direct database access or a buggy route could alter append-only accounting | Add migration triggers or RLS and privileged-write-only policy; route operations remain transaction-based | **Open** |
| SW-06 | Download | Token primitive had tests, but delivery route lacked direct live entitlement test | Test inventory review | Revoked entitlement or canceled payment could appear authorized if route recheck failed | Existing route rechecks entitlement; add live route replay test | **Correction documented/live test pending** |
| SW-07 | Live authorization | No browser/database evidence for logout, cross-user chat and role boundaries | Handoff and test inventory review | Unit tests might pass while integrated route behavior is broken | Run HTTP/browser attacks against Neon/Docker and save screenshots/responses | **Live evidence pending** |
| SW-08 | Malware scanner | No live ClamAV service was available for integration validation | Environment/configuration review | Scanner protocol or scanner-failure behavior could differ from mocked behavior | Fail closed remains implemented; run Docker scan profile and infected/EICAR-style controlled fixture | **Live test pending** |
| SW-09 | Dependency supply chain | Fresh audit reports 49 vulnerabilities | `pnpm audit` | Known vulnerable dependencies can increase exploit or supply-chain risk | Upgrade Next.js, Vite/Vitest, Nodemailer, PostCSS, minimatch and transitive packages; rerun audit and static analysis | **Open** |
| SW-10 | Database backup | `pg_dump` is absent from the current Windows PATH | Backup script environment test | Backup cannot be produced on this host | Install PostgreSQL client tools or configure a Neon backup/export path; script has failure handling | **Environment pending** |
| SW-11 | Transaction implementation | Transaction and ledger behavior is partly route-local | Architecture review | State/price/idempotency rules may diverge across endpoints | Centralize state machine, pricing and idempotency into core domain services | **Planned centralization** |
| SW-12 | Account enumeration | Login/reset responses/timing need live comparison | Code review | Attackers may distinguish valid and invalid accounts | Existing generic error work should be measured at live endpoints and timing normalized | **Live verification pending** |

## Verified passing controls

| Control | Evidence |
|---|---|
| PDF upload validation | `tests/security/upload-validation.test.ts` |
| Private randomized storage and traversal rejection | `packages/core/src/storage/local-storage.test.ts` |
| XSS/output encoding | `tests/security/xss-output.test.ts` |
| Security headers and CSP | `tests/security/headers.test.ts` |
| Resource IDOR policy | `tests/search/resource-policy.test.ts` |
| Exact-origin CSRF and token binding | `tests/security/headers.test.ts` |
| Admin session and TOTP policy | `packages/core/src/auth/admin-session.test.ts`, `packages/core/src/auth/totp.test.ts` |
| Signed download token primitive | `packages/core/src/storage/signed-download.test.ts` |
| Malformed search and SQL injection construction | `tests/search/validation.test.ts`, `tests/search/prisma-search.test.ts` |

## Final verification rule

No remaining item in the open list is called `Verified`. It is listed as Partial, Pending, or Planned until a repeatable attack test and actual output are available.

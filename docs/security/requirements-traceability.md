# Security Requirements Traceability Matrix

This matrix maps every security requirement (SR-01 to SR-32) to its target threat, code implementation path, test path, and verification status.

| SR-ID     | Threat                                          | Planned Code Path                             | Planned Test Path                                  | Status       |
| --------- | ----------------------------------------------- | --------------------------------------------- | -------------------------------------------------- | ------------ |
| **SR-01** | Password cracking & credential stuffing         | `packages/core/src/auth/password.ts`, `apps/web/next.config.mjs`, `apps/admin/next.config.mjs` | `packages/core/src/auth/password.test.ts` (planned) | Implemented |
| **SR-02** | OTP brute forcing & replay                      | `packages/core/src/auth/otp.ts`               | `packages/core/src/auth/otp.test.ts`               | Planned      |
| **SR-03** | Brute force & DoS attacks                       | `packages/core/src/security/rate-limit.ts`    | `tests/search/rate-limit.test.ts`                  | **Verified** |
| **SR-04** | Session hijacking via stale reset tokens        | `packages/core/src/auth/reset.ts`             | `packages/core/src/auth/reset.test.ts`             | Planned      |
| **SR-05** | Cookie theft, session fixation, XSS hijacking   | `packages/core/src/auth/session.ts`           | `packages/core/src/auth/session.test.ts`           | Planned      |
| **SR-06** | Cross-Site Request Forgery (CSRF)               | `packages/core/src/security/csrf.ts`, `packages/core/src/pipeline/index.ts` | `tests/security/headers.test.ts` | **Verified** |
| **SR-07** | Unauthorized role escalation                    | `packages/core/src/policies/rbac.ts`          | `packages/core/src/policies/rbac.test.ts`          | Planned      |
| **SR-08** | Insecure Direct Object References (IDOR)        | `packages/core/src/policy/resource-policy.ts` | `tests/search/resource-policy.test.ts`             | **Verified** |
| **SR-09** | Malformed input & prototype pollution           | `packages/core/src/search/search-schemas.ts`  | `tests/search/validation.test.ts`                  | **Verified** |
| **SR-10** | Cross-Site Scripting (XSS)                      | `apps/web/src/middleware.ts`                  | `tests/security/headers.test.ts`, `tests/security/xss-output.test.ts` | **Verified** |
| **SR-11** | SQL Injection                                   | `packages/core/src/search/search-resources.ts`| `tests/search/validation.test.ts`, `tests/search/query-parser.test.ts`, `tests/search/prisma-search.test.ts` | **Verified** |
| **SR-12** | Clickjacking, MIME sniffing, protocol downgrade | `apps/web/src/middleware.ts`                  | `tests/security/headers.test.ts`                   | **Verified** |
| **SR-13** | Malicious file upload & RCE                     | `packages/core/src/storage/local-storage.ts` | `tests/security/upload-validation.test.ts`         | **Verified** |
| **SR-14** | Direct URL file harvesting                      | `packages/core/src/storage/local-storage.ts` | `packages/core/src/storage/local-storage.test.ts`  | **Verified** |
| **SR-15** | Delivery of unscanned infected files            | `packages/core/src/storage/clamav.ts`, web/admin upload and scan routes | `tests/security/malware-scan.test.ts`, `tests/security/admin-scan.test.ts` | Implemented |
| **SR-16** | Leaked/shared file download links               | `packages/core/src/storage/signed-download.ts`, web download routes | `packages/core/src/storage/signed-download.test.ts` | Implemented |
| **SR-17** | Scraping premium study content                  | `packages/core/src/storage/preview.ts`        | `packages/core/src/storage/preview.test.ts`        | **Partially Implemented** |
| **SR-18** | Client-side price tampering                     | `packages/core/src/ledger/pricing.ts`         | `packages/core/src/ledger/pricing.test.ts`         | Planned      |
| **SR-19** | Replay payment attacks & double spend           | `packages/core/src/ledger/idempotency.ts`     | `packages/core/src/ledger/idempotency.test.ts`     | Planned      |
| **SR-20** | Illegal transaction state progression           | `packages/core/src/ledger/state-machine.ts`   | `packages/core/src/ledger/state-machine.test.ts`   | Planned      |
| **SR-21** | Transaction tampering & balance inflation       | `packages/core/src/ledger/ledger.ts`          | `packages/core/src/ledger/ledger.test.ts`          | Planned      |
| **SR-22** | Fake reviews & reputation manipulation          | `packages/core/src/reviews/review-service.ts` | `packages/core/src/reviews/review-service.test.ts` | Planned      |
| **SR-23** | Sybil attack & review ring inflation            | `packages/core/src/reviews/anomaly.ts`        | `packages/core/src/reviews/anomaly.test.ts`        | Planned      |
| **SR-24** | Harassment, unsolicited DM spam                 | `packages/core/src/messaging/service.ts`      | `packages/core/src/messaging/service.test.ts`      | Planned      |
| **SR-25** | Unmoderated abusive content                     | `packages/core/src/reporting/service.ts`      | `packages/core/src/reporting/service.test.ts`      | Planned      |
| **SR-26** | Student privacy violation & GDPR breach         | `packages/core/src/privacy/privacy.ts`        | `packages/core/src/privacy/privacy.test.ts`        | Planned      |
| **SR-27** | Audit tampering & repudiation                   | `packages/core/src/audit/chain.ts`            | `packages/core/src/audit/chain.test.ts`            | Planned      |
| **SR-28** | Admin console compromise                        | `packages/core/src/auth/admin-session.ts`, `apps/admin/src/app/api/auth/*`, `vercel.json` | `packages/core/src/auth/admin-session.test.ts`, `packages/core/src/auth/totp.test.ts` | Implemented; Vercel `/admin` path routing does not preserve origin isolation |
| **SR-29** | Secret leakage & informative error traces       | `packages/core/src/config/env.ts`, `packages/core/src/auth/otp.ts`, `packages/core/src/mail/transport.ts` | `packages/core/src/config/env.test.ts`, `packages/core/src/mail/transport.test.ts` | **Verified** for production secret rejection; mail transport regression covered locally |
| **SR-30** | Vulnerable dependencies & insecure patterns     | `scripts/audit.mjs`                           | `scripts/audit.mjs`                                | Planned      |
| **SR-31** | Account enumeration via timing/messages         | `packages/core/src/auth/enumeration.ts`       | `packages/core/src/auth/enumeration.test.ts`       | Planned      |
| **SR-32** | Fake student accounts & degree mill fraud       | `packages/core/src/auth/student-verify.ts`    | `packages/core/src/auth/student-verify.test.ts`    | Planned      |

# Security Test Cases — Expected and Actual Results

All test commands use Vitest. The final validation run passed **81 tests across 18 files**.

| ID | Module | Attack or validation | Expected result | Actual result | Evidence |
|---|---|---|---|---|---|
| ST-01 | Environment configuration | Boot with weak 12-character or development production secret | Process rejects insecure configuration and does not start | PASS; Zod/env guard throws the expected validation/critical violation | `packages/core/src/config/env.test.ts` |
| ST-02 | Resource authorization | Non-owner student requests or edits another user's draft resource | Resource is hidden; edit is denied; response does not reveal existence | PASS; policy returns `null`/forbids edit for non-owner | `tests/search/resource-policy.test.ts`, `packages/core/src/policy/resource-policy.ts` |
| ST-03 | Search/database | Submit `' OR 1=1`, `DROP TABLE`, and `UNION SELECT` payloads | Payload remains a literal filter value; no raw SQL or second SQL statement | PASS; search remains parameterized through Prisma structured filters | `tests/search/prisma-search.test.ts`, `tests/search/validation.test.ts` |
| ST-04 | Upload validation | Upload `.exe`, `.pdf.exe`, MIME mismatch, oversized data or invalid PDF signature | Upload is rejected before storage; no resource file is written | PASS; malicious and unsupported cases rejected | `tests/security/upload-validation.test.ts`, `packages/core/src/storage/local-storage.ts` |
| ST-05 | Upload/scan | Submit encrypted PDF or PDF containing JavaScript/Launch/EmbeddedFile markers | Reject as unsupported or active-content PDF | PASS; `UploadValidationError` is thrown | `tests/security/headers.test.ts`, `tests/security/upload-validation.test.ts` |
| ST-06 | CSRF | POST with missing/malformed Origin or deceptive prefix host | Cross-origin or malformed request is rejected | PASS; exact parsed origin is required | `tests/security/headers.test.ts` |
| ST-07 | CSRF token | Substitute a different session token or tamper with the HMAC token | Token is rejected | PASS; HMAC mismatch returns false | `tests/security/headers.test.ts`, `packages/core/src/security/csrf.ts` |
| ST-08 | Session | Generate token and inspect database/session representation | Random 256-bit token is only represented by SHA-256 hash in session storage | PASS; raw token differs from hash | `packages/core/src/auth/session.ts` |
| ST-09 | Output encoding | Submit `<script>`, `onerror=`, and `<iframe>` content | React renders text safely; no `dangerouslySetInnerHTML` on user content | PASS | `tests/security/xss-output.test.ts` |
| ST-10 | Security headers | Inspect CSP, frame, MIME, referrer, permissions and DNS headers | Strict CSP, DENY framing, nosniff and restrictive policies are present | PASS; 15/15 security header tests pass | `tests/security/headers.test.ts` |
| ST-11 | Admin authorization | Student session or unauthenticated request attempts resource/report/moderator action | 401/403; no database update | PASS in admin session/review unit tests | `packages/core/src/auth/admin-session.test.ts`, `tests/security/admin-review.test.ts` |
| ST-12 | Malware quarantine | Scanner unavailable or scanner reports infected content | Quarantined/unpublished remains contained and infected file is rejected | PASS in mocked scanner tests; live ClamAV not run | `tests/security/admin-scan.test.ts`, `tests/security/malware-scan.test.ts` |
| ST-13 | Signed downloads | Modify signature/payload or replay expired token | Tampered, malformed or expired token is rejected | PASS for token primitive | `packages/core/src/storage/signed-download.test.ts` |
| ST-14 | WSES calculations | Change status distribution or component order | Weighted result remains 0–100 and component ranking is descending | PASS; current overall score is 80/100 | `packages/core/src/security/wses.test.ts` |

## Commands used

```powershell
pnpm test
pnpm typecheck
pnpm lint
pnpm test -- tests/security/headers.test.ts
pnpm test -- packages/core/src/security/wses.test.ts
```

## Controlled-environment tests still required

The following require browser/database screenshots and HTTP response records:

1. Anonymous protected-route access at 3000 and 3001.
2. Logout followed by protected API reuse.
3. Student reading or changing another student's help/chat record.
4. Cross-role admin/moderator route access.
5. Resource download after losing entitlement.
6. Live scanner success/failure behavior.

These items should be recorded under `docs/security/tool-output/` rather than represented as passing unit tests.

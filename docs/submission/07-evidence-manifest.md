# Evidence and Screenshot Manifest

## Automated evidence

- Full test suite: **81 tests across 18 files passed** in the latest complete Vitest run.
- Security headers/CSRF/upload suite: **15 tests passed**.
- WSES calculation: **3 tests passed**.
- Strict typecheck: passed.
- Lint: 0 errors; 8 existing warnings.
- Live Neon schema/seed: database state previously verified with 14 users, 8 universities, 200 courses, 22 resources and 8 help requests.




















ss
## Existing evidence files


s


- `docs/security/manual-test-log.md`
- `docs/security/requirements-traceability.md`
- `docs/security/threat-model.md`
- `docs/security/abuse-cases.md`
- `docs/security/security-changelog.md`
- `docs/security/tool-output/`
- `docs/final-activity-8.md`
- `docs/development-activity-5-wses.md`
- `docs/development-activity-6-7.md`

## Browser screenshots

The submission package includes a `evidence/screenshots/` folder. Capture and replace the baseline files with dated, visible screenshots before the final oral/live demonstration:

| Evidence file | Required action |
|---|---|
| `01-student-help.png` | Open the student help page showing live database records |
| `02-student-login.png` | Show student login or authenticated profile state |
| `03-resource-search.png` | Show cross-university search and origin metadata |
| `04-admin-login.png` | Show the separate admin origin and TOTP login |
| `05-wses-authenticated.png` | Login as moderator/admin and show WSES 80/100 |
| `06-security-header.png` | Show browser/network security response evidence if requested |
| `07-unauthorized-route.png` | Show anonymous or cross-role route denial |
| `08-live-test-results.png` | Show database-backed test/terminal result |

## Live test evidence limitation

Unit tests and route code do not prove every browser workflow. The existing repository does not falsely mark live logout, cross-user IDOR or live ClamAV tests as passed. Capture actual HTTP/browser results and add them to `docs/security/tool-output/` before submission.

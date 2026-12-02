# Individual Group Member Contributions

The repository and its commit history do not contain legal names for both group members. Add names and roll numbers to the first table before submission. The module allocation below is supported by implementation areas and repository files.

| Member | Name | Roll Number | Primary responsibility | Key evidence |
|---|---|---|---|---|
| Member 1 | **TBD — replace before submission** | **TBD** | Student learning and sharing module | Auth/UI integration, search, resources/library, help requests, private chat, profile/onboarding |
| Member 2 | **TBD — replace before submission** | **TBD** | Trust, tutoring and administration module | Tutor sessions, reviews, transactions/ledger, reporting, verification, admin TOTP, WSES dashboard |

## Member 1 contribution record

- Built and integrated the mobile-first student pages for home, explore, help, messages and profile.
- Integrated student signup/login/OTP/logout and profile/onboarding APIs.
- Implemented or verified cross-university search, resource detail/save/library and help request flows.
- Integrated resource upload, validation, quarantine and download interfaces.
- Tested search inputs, resource authorization, XSS escaping, upload validation and help request API behavior.
- Participated in the Final Activity 8 live testing checklist and evidence review.

Primary files:

- `apps/web/src/app/(app)/`.
- `apps/web/src/app/api/auth/`.
- `apps/web/src/app/api/help-requests/`.
- `apps/web/src/app/api/conversations/`.
- `apps/web/src/app/api/resources/`.
- `apps/web/src/app/api/search/`.
- `packages/core/src/search/` and `packages/core/src/storage/`.

## Member 2 contribution record

- Implemented/verified tutor profiles, availability and session bookings.
- Integrated review, report and moderator/admin workflows.
- Reviewed server-side transaction, idempotency and ledger behavior.
- Implemented and tested the separate admin TOTP/authentication boundary.
- Added exact-origin CSRF hardening and the WSES Activity 5 dashboard/calculation.
- Added database setup/backup automation and final submission evidence.
- Participated in Final Activity 8 security weakness review and validation.

Primary files:

- `apps/admin/src/app/`.
- `apps/web/src/app/api/tutors/`.
- `apps/web/src/app/api/reviews/`.
- `apps/web/src/app/api/reports/`.
- `apps/web/src/app/api/transactions/`.
- `packages/core/src/auth/admin-session.ts`, `totp.ts` and `security/wses.ts`.
- `scripts/backup-db.mjs`.

## Joint contribution record

Both members jointly:

- Reviewed integrated frontend/backend behavior.
- Ran automated security and functional tests.
- Reviewed security weaknesses and documented corrections.
- Prepared the database setup and submission package.
- Reviewed source, docs and final browser workflows.

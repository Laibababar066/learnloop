# LearnLoop Detailed Technical Documentation

## 1. Project overview

LearnLoop is a Pakistani cross-university student resource and peer-help platform implemented as a pnpm monorepo:

- `apps/web`: Next.js student application on port 3000.
- `apps/admin`: Next.js administrator/moderator application on port 3001.
- `packages/core`: database, authentication, policies, validation, storage, audit and shared domain code.
- `docker-compose.yml`: local PostgreSQL, MailHog and optional ClamAV.
- `docs/`: architecture and submission/security evidence.
- `tests/`: security and search test suites.

The core loop is Ask -> Learn -> Share -> Teach.

## 2. Technology stack

| Area | Technology |
|---|---|
| Frontend/backend framework | Next.js App Router, React, TypeScript |
| Styling | Tailwind CSS with project notebook visual tokens |
| Database | PostgreSQL |
| ORM | Prisma |
| Validation | Zod |
| Password hashing | @node-rs/argon2, Argon2id |
| Testing | Vitest, Playwright configuration |
| Email development | Nodemailer and MailHog |
| Malware interface | ClamAV adapter |
| Monorepo | pnpm workspaces |

## 3. Application architecture

```mermaid
flowchart LR
  Browser[Student Browser] --> Web[Next.js Web App :3000]
  AdminBrowser[Moderator Browser] --> Admin[Next.js Admin App :3001]
  Web --> Pipeline[Auth / CSRF / Zod / Rate Limit Pipeline]
  Admin --> AdminAuth[Separate TOTP Admin Session]
  Pipeline --> Policy[Policy and RBAC Modules]
  AdminAuth --> Policy
  Policy --> Prisma[Prisma ORM]
  Prisma --> Neon[(Neon PostgreSQL)]
  Web --> Disk[(Private Storage outside web root)]
  Web --> Mail[SMTP / MailHog]
  Web --> Scanner[ClamAV or Scanner Interface]
```

### Request lifecycle

1. Read a cookie or server session.
2. Validate Origin/Referer and CSRF token for mutations.
3. Validate input with Zod and reject unknown fields.
4. Apply authentication and role checks.
5. Apply object-level authorization.
6. Execute parameterized Prisma operations.
7. Return a minimal response DTO.
8. Append security-sensitive events to the audit chain where implemented.

## 4. Database design

The database is described in `packages/core/prisma/schema.prisma`.

Principal domains:

- **Identity:** `User`, `Session`, `EmailOtp`, `PasswordReset`, `StudentVerificationRequest`.
- **Academic:** `University`, `Program`, `Course`.
- **Resources:** `Resource`, `ResourceFile`, `SavedResource`.
- **Commerce:** `Order`, `Transaction`, `LedgerEntry`.
- **Help:** `HelpRequest`, `HelpResponse`, `Conversation`, `ConversationParticipant`, `Message`, `Block`.
- **Tutoring:** `TutorProfile`, `TutorSubject`, `Availability`, `SessionBooking`, `Review`.
- **Moderation:** `Report`, `AuditLog`.

Important schema protections:

- Unique user email.
- Unique session token hashes.
- Unique university/course and user/resource indexes.
- Cascades for owned records and restrictive course/resource relationships.
- Enum-backed lifecycle statuses.
- Integer money fields in PKR minor units.
- Unique transaction idempotency key.
- Unique review per interaction author constraints.

## 5. Authentication and authorization

### Session authentication

LearnLoop does not use JWT bearer tokens or localStorage for browser authentication.

- Login generates a 256-bit random opaque token.
- SHA-256 hash is stored in the `Session` table.
- Cookie is HttpOnly, SameSite=Lax and `__Host-` prefixed in protected production/dev configuration.
- Absolute expiry is seven days.
- Student idle expiry is two hours.
- Admin/moderator idle expiry is thirty minutes.
- Login and privilege changes rotate sessions.
- Logout deletes the current session.

### Password and OTP

- Passwords use Argon2id.
- OTP values are hashed, expire after ten minutes and allow five attempts.
- Password reset tokens are hashed and single-use.

### Authorization

Roles: `STUDENT`, `MODERATOR`, `ADMIN`.

Object authorization includes:

- Resource owner/moderator/admin visibility rules.
- Edit restrictions for drafts/rejected content.
- Private conversation participant checks.
- Help requester/helper participant checks.
- Entitlement checks for paid downloads.
- Student verification before help/tutor operations.
- Separate admin cookie and TOTP boundary.

## 6. API structure

The web application exposes route handlers under:

- `/api/auth/*`
- `/api/me/*`
- `/api/resources/*`
- `/api/help-requests/*`
- `/api/conversations/*`
- `/api/tutors/*`
- `/api/reviews/*`
- `/api/transactions/*`
- `/api/reports/*`
- `/api/search/*`

The admin application exposes route handlers under:

- `/api/auth/*`
- `/api/resources/*`
- `/api/reports/*`
- `/api/verifications/*`
- `/api/wses/*`

## 7. Secure file pipeline

1. Validate filename, extension, MIME, size and PDF magic bytes.
2. Reject double extensions, encryption and active-content markers.
3. Write bytes outside public web directories using a randomized UUID key and owner-only permissions.
4. Store resource metadata in PostgreSQL.
5. Start status in quarantine.
6. Pass through ClamAV/interface hook.
7. Require moderator approval for publication.
8. Generate HMAC-signed short-lived download links.
9. Recheck scan status and entitlement at download time.

The malware scanner implementation is a real interface with a development fail behavior. A live scanner test is not falsely claimed as passed.

## 8. Commerce and transactions

Server routes calculate tutoring and resource prices. Transaction records use a unique idempotency key. Order status and transaction status transitions are maintained through modeled states. Ledger entries are integer PKR debit/credit records. Database triggers and central domain service centralization remain future hardening items.

## 9. Frontend structure

The mobile-first UI uses:

- Bottom navigation on mobile.
- Slim top navigation on desktop.
- Top-level Home, Explore, Help, Messages and Profile areas.
- Explore segments for Notes, Tutors and Skills.
- Ruled notebook style, accent-marked result rows and the signature loop motif.
- Loading skeleton, empty, error and 403 states.
- 44px touch targets and visible focus states.

## 10. Security headers and CSP

The web middleware emits:

- Strict per-request nonce CSP.
- `X-Content-Type-Options: nosniff`.
- `X-Frame-Options: DENY`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- Restrictive `Permissions-Policy`.
- HSTS in production.
- `frame-ancestors 'none'`.

## 11. Testing strategy

| Level | Evidence |
|---|---|
| Unit | Vitest for password, OTP, session, TOTP and validation behavior |
| Security regression | Upload, XSS, headers, CSRF, resource policy and admin tests |
| Search | Query parsing, validation and Prisma query construction |
| Live integration | Neon-backed and Playwright checks to be recorded before final sign-off |
| Static | ESLint 9 and eslint-plugin-security |
| Dependencies | `pnpm audit` |

## 12. Setup and operations

### Install/setup

```powershell
pnpm setup
pnpm dev
```

### Database operations

```powershell
pnpm --filter @learnloop/core db:generate
pnpm --filter @learnloop/core db:push
pnpm --filter @learnloop/core db:seed
pnpm db:backup
```

### Validation

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm audit
```

## 13. Known limitations

- WSES result is 80/100 because several SR controls remain Planned, Partial or live-unverified.
- `pg_dump` may require installing PostgreSQL client tools.
- Premium preview generation is incomplete.
- Review anomaly detection is incomplete.
- Live ClamAV and browser evidence remain environment-dependent.
- Dependency remediation is required after the fresh audit.

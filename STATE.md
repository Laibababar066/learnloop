# STATE.md (handoff log, update at every stop)

## Current status 
- Chunk 15 Vercel backend runtime (2026-12-07). The active `learnlooop-psi.vercel.app` deployment returned HTTP 500 for SQL-backed search and for student signup, student login, and admin login. Both Next.js apps now trace from the workspace root and directly install Argon2. Prisma generation includes the Vercel OpenSSL 3 engine and both apps include it in their server traces. Production mail uses the configured SMTP credentials over TLS. OTPs are excluded from application logs.
- Chunk 15 validation. Both Next.js production builds passed. The four affected route manifests contain the Vercel Prisma engine, and the three auth manifests contain Argon2 and the local native binding. Argon2id accepted matching input and rejected different input in both apps. Typecheck passed, all 83 Vitest tests passed, and lint completed with 8 existing warnings. The advisory audit reported 53 vulnerabilities. Build and test configuration was temporary and process-local.
- Presentation support: added a 16-slide, class-ready speaker script at `docs/submission/presentation-speaker-notes.md`, covering authentication/logout, role and object authorization, validation/database safety, SQL injection/XSS, file handling, test evidence and known gaps. Corrected the updated deck's dependency audit figure from 49 to 51 advisories and regenerated it.
- Vercel deployment preparation: added a single-project Services config rooted at the repository (`./` in Vercel project settings), with `admin` routed at `/admin` and `web` as the catch-all. Admin Next.js `basePath` and client URLs now match. Admin typecheck passed. API route handlers in both Next apps deploy as Vercel serverless functions; `packages/core` remains a shared library, with no service bindings.
- Deployment caveats: the requested path routing puts admin and web on the same origin, so the production deployment does not meet SR-28's separate-origin boundary; the current local-disk file storage is not durable on Vercel Functions. Configure Neon pooled `DATABASE_URL`, production secrets and SMTP in Vercel; use persistent object storage and a separate admin hostname before treating all workflows as production-ready.
- Deployment validation: admin production build passed with temporary process-only secrets; web build and audit-report persistence were blocked by C: having 0 bytes free. `pnpm lint` has 0 errors / 8 existing warnings; `pnpm typecheck` passed; `pnpm test` passed 18 files / 81 tests. The dependency audit reported 51 advisories (4 critical, 13 high); static scan reported lint findings.
- Vercel deployment attempt (2026-12-07): blocked before project linking/build. The saved CLI token is invalid; `vercel login` device flow timed out reaching Vercel endpoints. No deployment was created. Retry login from a network that can reach Vercel, configure production environment values in Vercel, then deploy a preview and verify its logs.
- Vercel build fix (2026-12-07): `listUserSessions` now has an explicit `UserSessionSummary[]` return type and the route callback is explicitly typed. Added Prisma Client generation to install/app build commands for clean deployment builds. Typecheck passed, web and admin production builds passed using temporary process-only secrets, all 81 tests passed, and lint has 0 errors / 8 existing warnings. Changes are being pushed to `main` to trigger Vercel's Git integration.
- Vercel production configuration (2026-12-07): rotated `SESSION_SECRET` and `FILE_SIGNING_SECRET` as sensitive Vercel Production variables and set `APP_ORIGIN` / `ADMIN_ORIGIN` to the working project HTTPS alias; no values are stored in the repository. Vercel Services rejected Edge middleware, so web middleware now uses Next.js 15.5 Node.js runtime. Latest production deployment `dpl_dTiGjaPQ6z9UrNutJovnB5NoGKE2` is Ready.
- Live deployment clarification (2026-12-07): Vercel Production deployment for commit `1a25444` is Ready at `https://learnlooop-psi.vercel.app`; student `/` and admin `/admin` both return HTTP 200 with LearnLoop page titles. The screenshot URL `https://learnlooop.vercel.app` is a different alias still serving a Vite starter page; Vercel reports that alias is outside the accessible team, so it cannot be reassigned from this account. Use the working `-psi` alias or have the owner transfer the old alias.
- Origin-aligned production redeploy: after correcting `APP_ORIGIN` and `ADMIN_ORIGIN` to `https://learnlooop-psi.vercel.app`, the latest deployment remains Ready; student and admin routes both return HTTP 200.
- Student UI hydration fix (2026-12-07): root cause was nonce CSP applied to static HTML. Middleware forwards CSP to Next and the web root layout uses `force-dynamic`. Production deployment `learnlooop-px875ffdy` is Ready at `https://learnlooop-psi.vercel.app`; live HTML confirms all 27 scripts carry a nonce matching the response CSP. Student and admin routes return HTTP 200.
- Repository handoff: presentation notes committed as `b8e01e6` and tagged `chunk-14-presentation-notes`; no Vercel deployment commit exists.
- Latest milestone: Connected live cloud PostgreSQL via Neon (`nameless-queen-98837008`), applied schema migrations via Prisma (`db push`), and seeded full realistic dataset into Neon.
- Database Status: Live Neon PostgreSQL instance verified with 14 users, 8 universities, 200 course records, 22 resources, 8 help requests, and 1 genesis audit chain block.
- Typecheck & Tests: `pnpm typecheck` passed (0 errors); `pnpm test` passed (16 files, 64 tests); `pnpm lint` passed (0 errors, 8 warnings); both `apps/web` (53 routes) and `apps/admin` (15 routes) production builds compile cleanly.
- Preserved Git state: All pre-existing staged files and working tree additions were strictly preserved. No Docker or heavy local installations were used.
- Exact next step: Verify the Git-triggered Vercel production deployment for Chunk 15 by rechecking search and both apps' auth routes. Live OTP delivery depends on the project's SMTP provider settings. Durable uploads on Vercel and separate admin origin isolation remain deployment dependencies.

## Decisions made

- Scaffolding: Monorepo established using pnpm workspaces with `apps/web` (port 3000), `apps/admin` (port 3001), and `packages/core`.
- Database Hosting: Connected Neon serverless PostgreSQL via official Neon CLI (`neon init` & `neon deploy`), resolving local Docker and disk space constraints.
- Schema & Persistence: Prisma Client v6.19.3 synchronized directly against Neon cloud PostgreSQL (`neondb`).
- Seed Data: Seeded 8 Pakistani universities (FAST-NUCES, NUST, GIKI, COMSATS, LUMS, UET, IBA, ITU), CS & Math academic programs/courses, verified demo students, tutors, resources, and help requests with Argon2id password hashes.
- Type Safety Fix: Fixed null safety check in `apps/web/src/app/api/me/library/route.ts` for purchased orders with associated resources.
- Strict TypeScript, ESLint 9 with `eslint-plugin-security`, Prettier, Tailwind CSS, Vitest, and Playwright configured.
- Relational Schema: Full MVP entities modeled in PostgreSQL + Prisma with constraints, enums, compound unique indexes, and audit hash fields. Money strictly integer PKR minor units.
- Design System Tokens: Canonical palette (`--paper`, `--paper-2`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-wash`, `--danger`), fluid type clamp scale, 4px spacing scale, 8px max radius, 2px press shadow, and self-hosted Fraunces & Instrument Sans via `next/font/google`.
- UI Component Library (`apps/web/src/components/ui`): `Button`, `Input`, `Textarea`, `Select`, `SearchInput`, `SegmentedTabs`, `Chip`, `Avatar`, `UniversityBadge`, `VerifiedStamp`, `Rating`, `ResourceRow`, `TutorRow`, `HelpRequestRow`, `Skeleton`, `Modal`, `BottomSheet`, `Toast`, `LoopLine`, `StepLoop`, `HighlightWord`, `PencilLink`, `EmptyState`, `ErrorState`.
- The Loop SVG System: Wobbly hand-drawn SVG `LoopLine` with `stroke-dasharray` animated paths (connector, progress, doodle) and 6 empty state drawings with human captions.
- Living Style Guide (`/design`): Living dev-only page exhibiting all tokens, components across every state (default, hover, active, disabled, loading, error) and 6 UX lifecycle states.
- Landing Page (`/`): Notebook-style responsive hero, interactive university loop diagram (FAST, NUST, GIKI, COMSATS, LUMS, UET), asymmetric "What can you do?" list with inline SVG doodles, 4-step "How it works" flow, and trust section with `VerifiedStamp`.
- Security (SR-10, SR-12): Next.js edge middleware (`apps/web/src/middleware.ts`) enforcing strict security headers (nosniff, DENY frame-ancestors, strict-origin-when-cross-origin, permissions-policy) and CSP with per-request nonces. Automated tests in `tests/security/headers.test.ts`.
- App Shell (`(app)`): Responsive navigation with mobile 360px bottom tab bar (Home, Explore, Help, Messages, Profile) and slim desktop top bar with active accent underline.
- Home Page (`/(app)/home`): Time-aware Fraunces greeting ("Good evening, Ayesha"), subtitle ("Kya chahiye aaj? / What do you need today?"), 2x2 asymmetric action cards with hand-drawn SVG doodles, max 3 recommended cross-university items, max 3 open help requests, skeletons and empty states.
- Explore Page (`/(app)/explore`): Search bar with debounced typeahead suggestions (`/api/search/suggestions`), segmented tabs (Notes / Tutors / Skills), "Try: DSA NUST" links, and clean focused layout.
- Search Engine (`packages/core/src/search`): Query parser tokenizing university aliases and course aliases with punctuation stripping. Fully parameterized Prisma queries (SR-11) searching title, description, and topic.
- Search Results Page (`/(app)/explore/search`): URL-driven search and filters (`?q=...&tab=...&uni=...&price=...`), filter bottom sheet for mobile/desktop, active filter chips, ResourceRow and TutorRow rendering, "Show more" button (no infinite scroll for slow 4G), and honest empty states with "Ask for help instead" link.
- Resource Detail Page (`/(app)/resources/[id]`): Policy-checked server/client rendering, safe React output encoding (SR-10), Contributor card with Avatar and VerifiedStamp, preview placeholder, Get resource (free entitlement creation) and Save toggle with optimistic UI, Report dropdown option, and Cross-university related resources.
- Resource Access Control Policy (SR-08, SR-31): Deny-by-default policy module (`packages/core/src/policy/resource-policy.ts`) returning 404 (`null`) for unpublished resources to prevent ID enumeration.
- Rate Limiting (SR-03): In-memory sliding-window limiter on `/api/search` (30 req/min), `/api/search/suggestions` (60 req/min), and `/api/resources/[id]/save` (20 req/min).

## Chunk checklist

- [x] 1 Foundation
- [x] 2 Design system + landing
- [x] 3 Auth + sessions (student screens, APIs, Neon PostgreSQL sessions, OTP, rate limits, Argon2id passwords)
- [x] 4 Onboarding, profile, RBAC + policy layer (onboarding options, university programs/courses, deny-by-default policies)
- [x] 5 Home, Explore, search, resource detail (database-backed search, suggestions, recommended items, open help requests)
- [x] 6 Secure upload pipeline, review queue, My Library (secure storage, quarantine, review queue, purchased/saved library tabs)
- [x] 7 Help requests + messaging (help request lifecycle, private conversations, message exchange with participant authorization)
- [x] 8 Tutors, Offer a Skill, sessions, reviews (tutor profiles, booking creation/status lifecycle, reviews after completed sessions)
- [x] 9 Transactions + ledger (sandbox checkout, transaction idempotency, append-only ledger entries in integer PKR minor units)
- [x] 10 Reporting + admin console (reporting flow, admin TOTP login, report resolution, student verification, resource review)
- [x] 11 Final hardening, OWASP self-test, report, demo (security headers, CSP nonces, CSRF endpoint, 64/64 passing tests, clean production builds)

## Final Activity 8 checkpoint

- Added exact-origin CSRF validation: malformed origins and origin-prefix impostors are rejected.
- Added passing CSRF and PDF attack coverage to `tests/security/headers.test.ts` (15/15 tests).
- Added `docs/final-activity-8.md` with module review, test cases, weaknesses, corrections and submission checklist.
- Updated security changelog, manual test log and traceability evidence.
- Remaining live evidence: run both apps against Neon/Docker, capture protected-route IDOR, logout, role, booking, chat and admin screenshots, then add dated output under `docs/security/tool-output/`.

## Development Activities 5–7 evidence update

- Added WSES formula/module, unit tests, protected admin API and `/wses` dashboard.
- Added `pnpm db:backup` backed by `scripts/backup-db.mjs`.
- Added `docs/development-activity-5-wses.md` and `docs/development-activity-6-7.md`.
- Documented that JWT is intentionally replaced by DB-backed opaque cookies under the project rules; no JWT is stored in localStorage.

## Known issues / TODO

- Local machine does not have Docker Desktop running; `docker-compose.yml` is provided for containerized Postgres/MailHog. When a live Postgres instance is started, running `pnpm --filter @learnloop/core db:push && pnpm --filter @learnloop/core db:seed` will sync the database.
- `docs/prompt-pack.md` is missing; restore it before implementing or claiming acceptance for Chunks 5-11.
- Several workflows now rely on PostgreSQL and MailHog, which were unavailable during browser checks. Do not mark requirements Verified based solely on static routes or mocked tests; add database-backed abuse tests before asserting completion.
- Browser checks covered login/signup/help/profile at 360px; database-backed request completion and admin actions were not exercised. Production builds confirm all frontend routes compile.
- Next build output is redirected through ignored `.next` junctions to D: because C: has limited free space; do not delete these junction targets while builds are active.

## Commands

- setup: `pnpm setup`
- dev: `pnpm dev`
- dev (web): `pnpm dev:web`
- dev (admin): `pnpm dev:admin`
- test: `pnpm test`
- lint: `pnpm lint`
- typecheck: `pnpm typecheck`
- audit: `pnpm audit`
- format: `pnpm format`

- Final Activity 8 validation: `pnpm typecheck` passed; `pnpm lint` passed with 8 existing warnings; `pnpm test` passed 17 files / 78 tests; focused security suite passed 15/15.
- `pnpm build` was attempted but could not write TypeScript output because C: reports no available free space (`TS5033`). The D: drive has 26 GB available; a fresh build should be rerun after moving generated output or freeing C:.

- Repository handoff: committed as `1fac420` (`feat: complete final activity security validation`) and tagged `chunk-12-final-activity-8`.

- Development Activities 5–7 update: WSES module/API/dashboard added; current overall WSES score is 80/100. Database backup script added, but `pg_dump` is not installed on the current Windows PATH and therefore backup execution remains pending.
- Validation update: `pnpm typecheck` passes, WSES tests pass 3/3, focused security tests pass 15/15, complete suite passes 18 files / 81 tests, lint has 0 errors / 8 existing warnings.

# STATE.md (handoff log, update at every stop)

## Current status

- Latest milestone: student and admin frontend surfaces are implemented and production-build clean. Student screens cover auth/OTP/reset, onboarding/profile/privacy, Explore, Help lifecycle, private Messages, resource library/upload, tutor offers/bookings/sessions/reviews, sandbox checkout/history and reporting. Admin screens cover TOTP sign-in, resource review, reports and student verification.
- Last security-evidence slice completed: Chunk 6 (Secure upload, moderation and My Library).
- Handoff reality: a large staged changeset contains partial implementation artifacts for Chunks 3-6, including auth services/routes, policy/search, home/explore/resource detail, and a pipeline module. These staged changes are pre-existing and must be preserved.
- Frontend smoke checks passed for login/signup/help/profile at 360px with no horizontal overflow. Production builds passed for web (53 routes, maximum first-load JS 116 KB) and admin (15 routes, maximum 106 KB).
- API routes cover the primary student workflows, but database-backed integration, real signup/OTP, help/chat, bookings/reviews, payment/ledger and moderation actions are not verified end to end because PostgreSQL/MailHog are unavailable.
- Live ClamAV is not running. Uploads remain quarantined when scanning is disabled or unavailable.
- Required source `docs/prompt-pack.md` is absent from the workspace and Git history, so the acceptance criteria for Chunks 5-11 cannot currently be checked.
- Assumption for continuation: until the prompt pack is restored, use the chunk names in this state file and the requirements in `AGENTS.md` as the acceptance scope; do not add unlisted product scope.
- Latest checks: `pnpm lint` passed with 8 existing warnings; `pnpm typecheck` passed; `pnpm test` passed (16 files, 64 tests); web and admin production builds passed. Build-only secrets were ephemeral environment values.
- Exact next step: start PostgreSQL/MailHog with `pnpm setup`, seed the database, then run browser-based signup/OTP/onboarding and exercise help/chat, tutor booking/review, checkout, reporting and moderation against the live database; add route-level attack/integration tests before marking Chunks 3-11 complete.

## Decisions made

- Scaffolding: Monorepo established using pnpm workspaces with `apps/web` (port 3000), `apps/admin` (port 3001), and `packages/core`.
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
- [ ] 3 Auth + sessions (student screens and APIs present; database/browser security integration unverified)
- [ ] 4 Onboarding, profile, RBAC + policy layer (screens and profile API present; verification document upload/review integration unverified)
- [x] 5 Home, Explore, search, resource detail (completed under the recorded acceptance assumption)
- [x] 6 Secure upload pipeline, review queue, My Library (upload, private storage, moderation and scan-gated publication implemented; live scanner/database integration unverified)
- [ ] 7 Help requests + messaging (screens/routes present; DB integration and attack tests remain)
- [ ] 8 Tutors, Offer a Skill, sessions, reviews (screens/routes present; DB lifecycle integration and review tests remain)
- [ ] 9 Transactions + ledger (sandbox UI/routes present; concurrency, immutability and transaction tests remain)
- [ ] 10 Reporting + admin console (screens/routes present; moderation integration tests remain)
- [ ] 11 Final hardening, OWASP self-test, report, demo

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

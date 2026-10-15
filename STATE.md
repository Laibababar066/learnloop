# STATE.md (handoff log, update at every stop)

## Current status

- Last fully completed chunk: Chunk 2 (Design system + landing), the latest chunk with a commit and tag.
- Handoff reality: a large staged changeset contains partial implementation artifacts for Chunks 3-6, including auth services/routes, policy/search, home/explore/resource detail, and a pipeline module. These staged changes are pre-existing and must be preserved.
- Completion is not established for Chunks 3-6: there are no auth-control tests, upload or moderation endpoints/UI, or corresponding chunk commits/tags; the security evidence records Chunk 5 but omits Chunks 3-4.
- Required source `docs/prompt-pack.md` is absent from the workspace and Git history, so the acceptance criteria for Chunks 5-11 cannot currently be checked.
- Baseline on 2026-10-15: `pnpm install` passed; `pnpm lint` passed with 9 warnings; `pnpm typecheck` passed; `pnpm test` passed (7 files, 41 tests).
- Exact next step: obtain/restore `docs/prompt-pack.md`; then verify and finish Chunk 5 against its acceptance criteria before proceeding through Chunks 6-11 in order. Do not treat existing staged files as completed work without those checks.
- Database-backed integration and end-to-end behavior remain unverified; Docker/Postgres is not running on this machine.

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
- [ ] 3 Auth + sessions (partial code present; attack tests and completion evidence absent)
- [ ] 4 Onboarding, profile, RBAC + policy layer (partial policy/profile code present; completion evidence absent)
- [ ] 5 Home, Explore, search, resource detail (implementation and some search/policy tests present; acceptance criteria and full chunk verification absent)
- [ ] 6 Secure upload pipeline, review queue, My Library (pipeline module and library page present; upload/review flows absent)
- [ ] 7 Help requests + messaging
- [ ] 8 Tutors, Offer a Skill, sessions, reviews
- [ ] 9 Transactions + ledger
- [ ] 10 Reporting + admin console
- [ ] 11 Final hardening, OWASP self-test, report, demo

## Known issues / TODO

- Local machine does not have Docker Desktop running; `docker-compose.yml` is provided for containerized Postgres/MailHog. When a live Postgres instance is started, running `pnpm --filter @learnloop/core db:push && pnpm --filter @learnloop/core db:seed` will sync the database.
- `docs/prompt-pack.md` is missing; restore it before implementing or claiming acceptance for Chunks 5-11.
- Traceability currently marks SR-08, SR-09, SR-10, SR-11, SR-12, SR-29 as Verified. Existing tests exercise authorization denial, invalid search input, response headers, output encoding, and weak-secret rejection; SR-11 has no database-boundary injection test, and SR-29 tests do not cover every claimed production scenario. Reconcile statuses against actual attack tests before marking further requirements Verified.
- Current suite contains only `tests/search/*`, `tests/security/{headers,xss-output}.test.ts`, and `packages/core/src/config/env.test.ts`; there are no auth, upload, admin, transaction, privacy, messaging, or reporting tests yet.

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

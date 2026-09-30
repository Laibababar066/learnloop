# STATE.md (handoff log, update at every stop)

## Current status
- Last completed chunk: Chunk 2 (Design system + landing)
- In progress: nothing
- Exact next step: Chunk 3 (Auth + sessions)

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

## Chunk checklist
- [x] 1 Foundation
- [x] 2 Design system + landing
- [ ] 3 Auth + sessions
- [ ] 4 Onboarding, profile, RBAC + policy layer
- [ ] 5 Home, Explore, search, resource detail
- [ ] 6 Secure upload pipeline, review queue, My Library
- [ ] 7 Help requests + messaging
- [ ] 8 Tutors, Offer a Skill, sessions, reviews
- [ ] 9 Transactions + ledger
- [ ] 10 Reporting + admin console
- [ ] 11 Final hardening, OWASP self-test, report, demo

## Known issues / TODO
- Local machine does not have Docker Desktop running; `docker-compose.yml` is provided for containerized Postgres/MailHog. When a live Postgres instance is started, running `pnpm --filter @learnloop/core db:push && pnpm --filter @learnloop/core db:seed` will sync the database.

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

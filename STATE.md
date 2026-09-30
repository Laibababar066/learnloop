# STATE.md (handoff log, update at every stop)

## Current status
- Last completed chunk: Chunk 1 (Foundation)
- In progress: nothing
- Exact next step: Chunk 2 (Design system + landing)

## Decisions made
- Scaffolding: Monorepo established using pnpm workspaces with `apps/web` (port 3000), `apps/admin` (port 3001), and `packages/core`.
- Strict TypeScript, ESLint 9 with `eslint-plugin-security`, Prettier, Tailwind CSS, Vitest, and Playwright configured.
- Relational Schema: Full MVP entities modeled in PostgreSQL + Prisma with constraints, enums, compound unique indexes, and audit hash fields. Money is strictly modeled as integer PKR minor units.
- Production Security Guard: Zod environment validator (`packages/core/src/config/env.ts`) actively blocks booting in production if weak/default placeholder secrets are detected (SR-29).
- Idempotent Seed: Seed script populates 8 Pakistani universities (FAST-NUCES, NUST, GIKI, COMSATS, LUMS, UET, IBA, ITU), programs, 25 real courses with aliases, 12 demo students, 20 resources with files, 6 tutors with availability schedules, 8 help requests, and initial genesis audit log.
- Documentation deliverables created: `/docs/architecture.md`, `/docs/information-architecture.md`, `/docs/security/threat-model.md` v1, `/docs/security/abuse-cases.md` v1, `/docs/security/requirements-traceability.md`, `/docs/security/security-changelog.md`.
- Endpoints: Minimal `/healthz` endpoints and responsive campus notebook styled pages created for both `apps/web` and `apps/admin`.

## Chunk checklist
- [x] 1 Foundation
- [ ] 2 Design system + landing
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

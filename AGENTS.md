# LearnLoop: project rules (read this every session)

## Why this project exists

Pakistani university students share notes and find help through WhatsApp groups, Facebook pages and photocopy shops. Problems: good notes get buried in chat history; students only see their own university's material (a FAST student never finds a great NUST or GIKI DSA resource); paid notes/tutoring happen through screenshots and bank transfers with frequent scams and no reviews; files are passed around with no scanning or ownership; nobody can tell a real student from a fake account.
LearnLoop is a trusted, cross-university layer: verified students, searchable resources, safe file sharing, accountable tutoring.

## Grading context

Graded on (a) a working system and (b) EVIDENCE that security was added progressively, phase by phase. Evidence matters as much as features. Never skip evidence.

## Core loop and scope

Ask -> Learn -> Share -> Teach. One account can learn AND contribute. No separate buyer/seller accounts (a "Learning / Teaching" mode switch only).
MVP: verified student accounts; resource library (upload, review, search across universities, preview, get); help requests (post, respond, accept, private chat, complete, review); tutor profiles and session requests; reporting; separate admin/moderation app.
Out of MVP: real payment gateway (build a simulated sandbox with a real state machine), study groups, gamification, feeds, AI features.

## Stack (fixed, do not change without asking)

- Monorepo, pnpm workspaces: `apps/web` (student app, port 3000), `apps/admin` (admin app, port 3001, separate cookie name and origin), `packages/core` (db client, auth, policies, validation, audit, ledger, file pipeline shared by both apps).
- Next.js (App Router) + TypeScript strict, Tailwind CSS, PostgreSQL + Prisma, zod for validation, @node-rs/argon2 for hashing, Vitest for unit/integration tests, Playwright for a few end-to-end and security tests.
- Docker Compose for Postgres and MailHog (dev email/OTP inbox). Optional ClamAV container behind a scan interface.
- One command must run everything: `pnpm setup && pnpm dev` (setup = install, compose up, migrate, seed).
- Sessions: our own DB-backed sessions in cookies (no JWT in localStorage). Files: stored on local disk outside any public directory behind a StorageAdapter interface.

## Users (design every screen around one of these finishing one task)

- Ayesha, 3rd-year FAST student on her phone at 11pm, exam in two days, needs a good Trees/Graphs summary now.
- Ali, NUST senior, wants to earn by tutoring Python/DSA and needs people to trust him.
- Moderator, reviews flagged uploads and reports.

## Product and UX rules

- MOBILE-FIRST at 360px, then tablet and desktop. Must be usable on slow 4G: initial JS under 150 KB per route, lazy images, skeleton loaders, no video, fonts self-hosted via next/font with subsetting.
- Top-level navigation only: Home, Explore, Help, Messages, Profile. On mobile it is a bottom tab bar; on desktop a slim top bar. Explore contains Notes, Tutors, Skills as segmented tabs.
- Home answers "What do you need today?" with 4 actions (Find notes, Find a tutor, Ask for help, Explore skills), then max 3 recommended items and max 3 open help requests. No stats, no feed, no charts.
- Cross-university discovery is THE signature feature. Every item shows origin as metadata, e.g. "NUST · CS · Sem 3". Search understands "DSA NUST", "OS notes", "python help" (parse university alias, course alias, type, price hint).
- Filters live behind a single Filter button (bottom sheet on mobile).
- Design states, not only happy paths: empty, loading skeleton, error, no results, 403, payment processing/success/failed, report submitted, help request lifecycle Open -> Responses -> Accepted -> Completed -> Closed.
- Microcopy: short, human, second person. Light Urdu/English flavor only where natural ("Kya chahiye aaj?", "Sab theek hai, ho gaya."). Never forced, never on error or security messages.

## Visual language (concrete decisions, follow exactly)

Concept: a well-used campus notebook. NOT a SaaS dashboard.

- Palette (CSS variables, no other colors): paper `#FAF7F2`, paper-2 `#F3EEE4`, ink `#16140F`, muted `#6B655A`, line `#E6E0D5`, accent marker-orange `#FF6B35`, accent-wash `#FFE3D6`, danger `#C2372B`. Accent only for: primary CTA, active state, the Verified stamp, the loop line highlight. Success is ink plus an accent tick, not green.
- Type: exactly two families. Headlines: Fraunces (variable, use the softer optical settings sparingly). UI/body: Instrument Sans. Numbers use tabular figures. Banned: Inter, Poppins, Space Grotesk, any bubbly rounded font.
- Shape: 8px max radius, 1px `line` borders, no blur shadows, no glassmorphism, no gradients. The ONLY shadow allowed is the "press" shadow on primary buttons: `2px 2px 0 ink` that collapses to 0 on press with a 1px translate.
- Signature element, "the loop": one continuous hand-drawn SVG line (slightly wobbly, 2px round stroke, drawn with stroke-dasharray animation). It (1) connects landing sections, (2) is the step progress indicator in onboarding/upload/help flows (the line fills as you advance), (3) forms the drawings in empty states, (4) draws itself once on success. Same stroke style everywhere. Use sparingly.
- Playful details (small, interaction-based, never decorative clutter): a highlighter swipe behind ONE key word per hero headline (rough-edged, accent-wash, drawn in on load); links get a pencil underline that draws on hover; the Verified badge is a slightly rotated (-4deg) round stamp, not a pill; checkboxes tick like a pen doodle; list rows on resource results look like ruled notebook lines with a thin accent margin line at left instead of boxed cards; empty states are single-line drawings with a one-line joke; toasts slide in like a sticky note (no rotation over 1.5deg). Ruled/dotted paper texture ONLY on the landing page hero, never inside the app.
- Motion: 120 to 220ms, ease-out. Button press, line drawing on success, list entrance stagger. Respect prefers-reduced-motion (disable all drawing/stagger).
- Icons: one consistent 1.5px stroke line set (lucide). No icons inside colored circles. No emoji as icons.
- Anti-patterns to avoid (this is what makes UIs look AI-generated): three identical feature cards with icon-in-circle; purple/blue gradients; glass panels; big stat rows; "Welcome back!" hero banners; centered everything; uniform card grids for everything; decorative blobs; generic stock illustrations; every element having a shadow.
- Accessibility: WCAG AA contrast, 44px touch targets, visible focus ring (2px ink, 2px offset), labels on every input, keyboard-usable flows, semantic HTML.

## Security requirements (each needs: threat, code location, test, status)

SR-01 Passwords hashed with Argon2id, min length and breach-list-lite check
SR-02 Email OTP verification (OTP stored hashed, 10 min expiry, 5 attempts max, single use)
SR-03 Rate limiting and account lockout (per IP and per account, progressive)
SR-04 Secure password reset (single-use hashed token, expiry, session invalidation)
SR-05 Session security: `__Host-` cookie, HttpOnly, Secure, SameSite=Lax, rotation on login/privilege change, absolute + idle expiry, logout-everywhere
SR-06 CSRF protection on every state-changing request (double-submit or origin check + token)
SR-07 RBAC (student, moderator, admin), deny by default
SR-08 Object-level authorization through ONE policy module (owner edits own resource; only chat participants read a chat; only entitled buyers download paid files; only helper/requester see a private thread)
SR-09 Input validation with zod at every boundary, reject unknown fields
SR-10 Output encoding, no dangerouslySetInnerHTML on user content, strict CSP with nonces
SR-11 Parameterized queries only (Prisma; raw SQL forbidden unless tagged and reviewed)
SR-12 Security headers (HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors)
SR-13 Upload validation: extension + MIME allowlist, size limit, magic-byte check, reject double extensions, reject encrypted/macro-enabled docs
SR-14 Randomized storage names, stored outside web root, never served by path
SR-15 Malware scan hook (scan interface, files start QUARANTINED until scan + moderator pass)
SR-16 Signed, expiring, single-user download URLs re-checking entitlement at download time
SR-17 Watermarked, page-limited previews for paid files
SR-18 Server-side pricing only; client amounts ignored
SR-19 Idempotency keys on payment/booking endpoints
SR-20 Transaction state machine with legal transitions enforced in one place
SR-21 Append-only ledger (DB-level protections against update/delete)
SR-22 Reviews only after a completed interaction, one per interaction per direction
SR-23 Review anomaly flagging (burst, reciprocal, new-account patterns)
SR-24 Messaging only after an approved interaction; rate limits; block and report
SR-25 Reporting flow on every user-generated object
SR-26 Privacy: minimal data, visibility settings, data export and account deletion
SR-27 Audit log for auth events, permission failures, admin actions, transactions (tamper-evident hash chain)
SR-28 Admin app separated (own origin, cookie, TOTP 2FA required), least-privilege moderator role
SR-29 Secrets only in env; no sensitive data in logs; generic error messages to clients
SR-30 Dependency audit + static analysis (eslint-plugin-security, semgrep or CodeQL config) in CI script
SR-31 Enumeration resistance (same response and timing for known/unknown emails on login, signup, reset)
SR-32 Student verification: university-domain email OTP, with manual review fallback for other cases

## Evidence deliverables (kept in /docs/security, updated at the END of every chunk)

- threat-model.md: data-flow diagram (mermaid), trust boundaries, STRIDE table
- abuse-cases.md: misuse cases per feature
- requirements-traceability.md: table SR-ID | threat | code path | test path | status (Planned/Implemented/Verified)
- security-changelog.md: per chunk, what was hardened and why, with before/after
- manual-test-log.md: per chunk, manual attacks tried and results
- tool-output/: dependency audit and static analysis output per chunk
  Every SR marked Verified must have a passing automated test that actually attacks the control (not a test that only checks the happy path).

## Working rules

1. Follow the chunk you were given. Never skip ahead. If ambiguous, write the assumption in STATE.md and continue.
2. Read AGENTS.md and STATE.md at the start of EVERY session. Trust STATE.md over your memory.
3. Work in small commits. Conventional commit messages.
4. Finish protocol at the end of every chunk: (a) run lint, typecheck, all tests; (b) update /docs/security files; (c) update STATE.md; (d) commit; (e) tag `chunk-N-name`; (f) print a short summary and STOP.
5. If you are about to run out of budget, immediately update STATE.md (what is done, what is half-done, exact next step) and commit before anything else.
6. Never fake it: no placeholder security, no tests that assert true, no hardcoded secrets. If something is a stub (for example the malware scanner), label it STUB in code, docs and traceability.
7. Seed data must be realistic and honest (real course names such as Data Structures, Operating Systems; plausible titles). No fake statistics or inflated ratings.

## Definition of done (whole project)

Runs with one command. Every SR traces to a passing test. UI is consistent across screens and looks designed, not templated. Demo script exists.

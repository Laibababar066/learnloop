# LearnLoop Monorepo

LearnLoop is a trusted, cross-university peer study and secure resource-sharing platform designed for Pakistani university students.

## Quick Start

### 1. Requirements

- Node.js >= 20
- pnpm >= 9
- Docker & Docker Compose (optional for local Postgres & MailHog)

### 2. Setup

Run the single command:

```bash
pnpm setup
```

This script will:

1. Copy `.env.example` to `.env` if not present.
2. Spin up PostgreSQL 16 and MailHog containers via Docker Compose (if Docker is available).
3. Install all workspace dependencies.
4. Generate the Prisma Client in `@learnloop/core`.
5. Sync schema and seed initial Pakistani university academic data (if Postgres is reachable).

### 3. Run Development Servers

```bash
pnpm dev
```

- Student Web App: [http://localhost:3000](http://localhost:3000)
- Admin & Moderation Console: [http://localhost:3001](http://localhost:3001)
- MailHog Dev Email Inbox: [http://localhost:8025](http://localhost:8025)

## Development Credentials (Local Only)

> [!WARNING]
> These credentials are strictly for local development and testing. Production will reject weak or default credentials.

| Role            | Email                         | Password            | University  | Notes                           |
| --------------- | ----------------------------- | ------------------- | ----------- | ------------------------------- |
| Admin           | `admin@learnloop.pk`          | `AdminPassword123!` | System      | System Administrator            |
| Moderator       | `moderator@learnloop.pk`      | `AdminPassword123!` | System      | Content & User Moderator        |
| Student / Tutor | `ayesha.khan@nu.edu.pk`       | `Password123!`      | FAST-NUCES  | Verified Student, Tutor         |
| Student / Tutor | `ali.raza@nust.edu.pk`        | `Password123!`      | NUST        | Verified Student, Senior Tutor  |
| Student / Tutor | `bilal.ahmed@giki.edu.pk`     | `Password123!`      | GIKI        | Verified Student, Network Tutor |
| Student         | `fatima.zahra@comsats.edu.pk` | `Password123!`      | COMSATS     | Verified Student                |
| Student / Tutor | `zainab.tariq@lums.edu.pk`    | `Password123!`      | LUMS        | Verified Student, ML Tutor      |
| Student         | `usman.farooq@uet.edu.pk`     | `Password123!`      | UET Lahore  | Verified Student                |
| Student / Tutor | `hamza.malik@iba.edu.pk`      | `Password123!`      | IBA Karachi | Verified Student, SQL Tutor     |
| Student / Tutor | `mariam.sohail@itu.edu.pk`    | `Password123!`      | ITU         | Verified Student, Math Tutor    |
| Student         | `saad.iqbal@nu.edu.pk`        | `Password123!`      | FAST-NUCES  | Verified Student                |
| Student         | `sara.ahmed@nust.edu.pk`      | `Password123!`      | NUST        | Verified Student                |
| Student         | `hassan.ali@comsats.edu.pk`   | `Password123!`      | COMSATS     | Pending Verification            |
| Student         | `zoya.rehman@lums.edu.pk`     | `Password123!`      | LUMS        | Unverified Student              |

## Workspace Architecture

```
learnloop/
├── apps/
│   ├── web/        # Next.js Student Portal (port 3000)
│   └── admin/      # Next.js Admin & Moderation Console (port 3001)
├── packages/
│   └── core/       # Shared DB client, auth, schemas, policies, audit, ledger
├── docs/           # Architecture, IA, and Security evidence deliverables
└── scripts/        # Setup and audit automation scripts
```

## Deploy to Vercel

Create one Vercel project for this repository and set its **Root Directory** to `./`. The root `vercel.json` defines two Next.js services in the same deployment:

- `admin` builds from `apps/admin` and is routed under `/admin`.
- `web` builds from `apps/web` and receives the remaining public routes.

The API route handlers under each app's `src/app/api` are deployed as serverless functions by Next.js. `packages/core` is shared TypeScript code bundled into those apps, not a separately deployed service; there are no service-to-service bindings.

Both apps generate Prisma Client at build time and trace their native runtime dependencies from the workspace root. Prisma generates the `rhel-openssl-3.0.x` engine for Vercel Functions alongside the local engine.

Set these variables in Vercel for the required environments:

- `DATABASE_URL`: Neon PostgreSQL pooled connection string for serverless traffic (use the direct connection string for migrations).
- `SESSION_SECRET` and `FILE_SIGNING_SECRET`: unique random secrets of at least 32 characters each; do not reuse development values.
- `APP_ORIGIN` and `ADMIN_ORIGIN`: the deployed HTTPS origin. With the `/admin` path setup, both are the same origin; this does not provide the separate-origin boundary required by SR-28.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, and `SMTP_SECURE`: settings from a production SMTP provider. Set `SMTP_SECURE=true` for implicit TLS (typically port 465). For a STARTTLS port such as 587, set `SMTP_SECURE=false`.

Let Vercel set `NODE_ENV` automatically. The local `.env.example` values are for development with PostgreSQL and MailHog.

**Production limitations:** `packages/core/src/storage/local-storage.ts` writes uploads to local disk. Vercel function filesystems are not durable across invocations, so resource uploads and downloads need a persistent object-storage adapter before that workflow is production-ready. The `/admin` path also shares an origin with the student app; use a separate admin hostname if the SR-28 origin isolation requirement must remain in force.

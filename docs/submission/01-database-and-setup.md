# LearnLoop Database File and Setup Instructions

## Database artifacts

LearnLoop uses PostgreSQL. The submission includes the following database evidence:

| Artifact | Location | Purpose |
|---|---|---|
| Prisma schema | `packages/core/prisma/schema.prisma` | Complete tables, enums, relationships, unique constraints and indexes |
| Seed script | `packages/core/prisma/seed.ts` | Realistic universities, courses, users, resources and help requests |
| Docker services | `docker-compose.yml` | PostgreSQL 16, MailHog and optional ClamAV |
| Setup automation | `scripts/setup.mjs` | Creates `.env`, storage directory, installs packages and syncs/seeds PostgreSQL |
| Backup automation | `scripts/backup-db.mjs` | Creates a plain PostgreSQL dump from `DATABASE_URL` |
| Package command | `pnpm db:backup` | Runs the database backup script |
| Live database configuration | `.env` and Neon project configuration | Production-like cloud PostgreSQL environment |

## Local setup

### Option A: Docker PostgreSQL

1. Install Docker Desktop and Node.js 20+.
2. Run:

```powershell
pnpm setup
```

This copies `.env.example` to `.env` if missing, starts Compose services where available, generates Prisma Client, pushes the schema and seeds the database.

PostgreSQL credentials in the development Compose file:

- Database: `learnloop`
- User: `learnloop`
- Password: `learnloop_dev_pass`
- Port: `5432`

MailHog: `http://localhost:8025`.

### Option B: Neon or another PostgreSQL URL

Set `DATABASE_URL` in `.env`, then run:

```powershell
pnpm --filter @learnloop/core db:generate
pnpm --filter @learnloop/core db:push
pnpm --filter @learnloop/core db:seed
pnpm dev
```

The existing workspace `.env` may connect to the live Neon instance. Do not submit real credentials, OTP secrets or passwords in a public repository.

## One-command application start

```powershell
pnpm setup
pnpm dev
```

Student app: `http://localhost:3000`.

Admin app: `http://localhost:3001`.

## Database schema domains

The Prisma schema includes:

- Identity, role, sessions, OTP, password reset and verification records.
- Universities, programs and courses.
- Resources, private files, saved resources and entitlements/orders.
- Transactions and ledger entries.
- Help requests, responses and private conversations.
- Tutor profiles, availability and booking records.
- Reviews, reports and blocks.
- Admin audit records.

Money is stored as integer PKR minor units. Passwords and OTPs are never stored as plaintext.

## Database backup

Install PostgreSQL client tools containing `pg_dump`, configure `DATABASE_URL`, then run:

```powershell
pnpm db:backup
```

Output is written to:

```text
docs/security/tool-output/backups/learnloop-<timestamp>.sql
```

The backup script validates `DATABASE_URL`, creates the output directory and removes a partial backup file on failure.

To restore a plain dump:

```powershell
psql "$env:DATABASE_URL" -f "docs/security/tool-output/backups/learnloop-<timestamp>.sql"
```

For Neon, use a direct or pooled connection as appropriate and ensure the target database is empty or explicitly managed by the submission team.

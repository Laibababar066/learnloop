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

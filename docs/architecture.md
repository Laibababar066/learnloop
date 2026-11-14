# LearnLoop Architecture & System Design

## 1. Monorepo Layers & Responsibilities

LearnLoop is built as a modular monorepo using `pnpm` workspaces:

```
learnloop/
├── apps/
│   ├── web/                     # Student Web Application (Next.js App Router, Port 3000)
│   │   ├── src/app/             # Pages, layouts, route handlers (mobile-first UI)
│   │   └── src/components/      # Campus notebook design system components
│   └── admin/                   # Admin & Moderation Console (Next.js App Router, Port 3001)
│       ├── src/app/             # Verifications, content review queues, reports
│       └── src/components/      # High-density moderation components
├── packages/
│   └── core/                    # Shared Foundation Layer
│       ├── prisma/              # Canonical schema, migrations, and idempotent seed script
│       ├── src/config/          # Environment schema validation & production secret guards
│       ├── src/db/              # PrismaClient singleton with connection management
│       ├── src/auth/            # Argon2id hashing, OTP generation, token signing
│       ├── src/policies/        # Centralized object-level authorization (deny-by-default)
│       ├── src/validation/      # Strict Zod schemas for all boundaries
│       ├── src/storage/         # StorageAdapter interface (local disk outside web root)
│       ├── src/ledger/          # Double-entry append-only transaction ledger
│       ├── src/audit/           # Tamper-evident cryptographic audit log hash chain
│       └── src/types/           # Shared domain types and security context interfaces
├── docs/                        # Specifications, IA, and Security deliverables
└── scripts/                     # Automation for setup, database sync, and security audits
```

---

## 2. Request Lifecycle & Security Pipeline

Every state-changing HTTP request in LearnLoop follows a deterministic, 6-step lifecycle to guarantee that unvalidated data and unauthorized actors can never reach the database or ledger:

```mermaid
sequenceDiagram
    autonumber
    actor Client as Browser / Client
    participant Route as Route Handler / Server Action
    participant Val as Zod Validation Layer
    participant Policy as Central Policy Engine
    participant Svc as Core Domain Service
    participant DB as Prisma / PostgreSQL
    participant Audit as Tamper-Evident Audit Chain

    Client->>Route: HTTP POST / PATCH / DELETE
    Note over Route: 1. Validate Origin / CSRF Token & Session Cookie
    Route->>Val: Pass raw input payload
    alt Validation Failure
        Val-->>Route: Zod errors (unrecognized keys rejected)
        Route-->>Client: 400 Bad Request (Generic message)
    else Validation Success
        Val-->>Route: Strongly-typed sanitized DTO
    end

    Route->>Policy: Evaluate can(userContext, action, targetResource)
    alt Authorization Failure
        Policy-->>Route: Access Denied
        Route->>Audit: Record AUTHZ_FAILURE event (SHA-256 chained)
        Route-->>Client: 403 Forbidden (No object leakage)
    else Authorization Success
        Policy-->>Route: Permitted
    end

    Route->>Svc: Execute business logic (DTO + SecurityUserContext)
    Svc->>DB: Parameterized Prisma transaction
    DB-->>Svc: Persisted entities
    Svc->>Audit: Append event (prevHash -> sequence -> newHash)
    Audit-->>Svc: Hash chain updated
    Svc-->>Route: Domain Result DTO
    Route-->>Client: 200 / 201 Response DTO (strip sensitive fields)
```

### Detailed Lifecycle Stages

1. **Edge & Route Boundary**:
   - Inspects `__Host-` session cookie via DB-backed session table (no JWTs in localStorage).
   - Validates CSRF origin and token for all mutation endpoints (`POST`, `PUT`, `DELETE`, `PATCH`).
2. **Strict Zod Input Validation (SR-09)**:
   - Rejects unknown fields (`.strict()`).
   - Coerces and validates academic constraints, money integers in minor units, and text lengths.
3. **Centralized Policy Engine (SR-07 & SR-08)**:
   - Object-level authorization evaluated via a single module (`can(user, action, object)`).
   - Deny-by-default RBAC (`STUDENT`, `MODERATOR`, `ADMIN`).
   - Ensures students cannot access unverified drafts, private threads of other students, or files without verified purchase entitlement.
4. **Domain Services**:
   - Encapsulates atomic business logic.
   - Enforces legal state machine transitions for orders, transactions, help requests, and resource scans.
5. **Database Persistence (SR-11)**:
   - Parameterized queries exclusively via Prisma ORM.
   - Strict foreign key constraints and unique compound indexes prevent race conditions.
6. **Tamper-Evident Audit Logging (SR-27)**:
   - Every security-relevant event (logins, failed attempts, privilege elevations, order executions, policy rejections) appends to `AuditLog`.
   - Each entry calculates `hash = SHA256(prevHash + seq + action + targetId + userId + timestamp + metadata)` to form an unbroken blockchain-style ledger.

---

## 3. Location of Cross-Cutting Concerns

| Concern                   | Implementation Location                    | Security Requirement | Architectural Decision                                                              |
| ------------------------- | ------------------------------------------ | -------------------- | ----------------------------------------------------------------------------------- |
| **Password Hashing**      | `packages/core/src/auth/password.ts`       | SR-01                | Argon2id with 19MB memory cost, 2 iterations, 1 parallelism.                        |
| **OTP & Verification**    | `packages/core/src/auth/otp.ts`            | SR-02, SR-32         | 6-digit numeric OTP stored as SHA-256 hash, 10 min TTL, max 5 attempts.             |
| **Rate Limiting**         | `packages/core/src/security/rate-limit.ts` | SR-03                | In-memory token bucket sliding window per IP and per account identity.              |
| **Session Security**      | `packages/core/src/auth/session.ts`        | SR-05                | `__Host-` prefixed cookie, HttpOnly, Secure, SameSite=Lax, rotated on login.        |
| **Object Authorization**  | `packages/core/src/policies/index.ts`      | SR-08                | Single policy registry evaluating ownership and entitlement.                        |
| **Output Encoding & CSP** | `apps/web/src/middleware.ts`               | SR-10, SR-12         | Strict Content-Security-Policy with nonces; no `dangerouslySetInnerHTML`.           |
| **File Storage Pipeline** | `packages/core/src/storage/`               | SR-13, SR-14         | UUID-based disk storage outside public web directory behind `StorageAdapter`.       |
| **Malware Scanning Hook** | `packages/core/src/storage/scanner.ts`     | SR-15                | Files start `QUARANTINED`. Background scanner or ClamAV interface updates status.   |
| **Expiring Downloads**    | `packages/core/src/storage/signer.ts`      | SR-16                | HMAC-signed URLs with 5-minute expiry verifying buyer entitlement at download time. |
| **Watermarked Previews**  | `packages/core/src/storage/preview.ts`     | SR-17                | PDF first-page rendering with dynamic diagonal watermark before public view.        |
| **Idempotency & Ledger**  | `packages/core/src/ledger/`                | SR-19, SR-20, SR-21  | Idempotency keys on transactions; append-only double-entry ledger.                  |
| **Audit Hash Chain**      | `packages/core/src/audit/chain.ts`         | SR-27                | Immutable cryptographic hash chain linking all system actions.                      |
| **Admin Separation**      | `apps/admin` (Port 3001)                   | SR-28                | Isolated origin, distinct cookie name, mandatory TOTP 2FA.                          |
| **Secret Invariants**     | `packages/core/src/config/env.ts`          | SR-29                | Server refuses to start in production if weak/default secrets are found.            |

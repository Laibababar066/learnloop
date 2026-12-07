# LearnLoop Threat Model (v1 - Foundation)

## 1. Data Flow Diagram (DFD)

The following Level-1 Data Flow Diagram illustrates all external entities, processing nodes, communication channels, data stores, and defined trust boundaries:

```mermaid
flowchart TD
    subgraph TB_Public["Trust Boundary 1: Untrusted Public Network"]
        StudentBrowser["Student Browser / Mobile Client"]
        Attacker["Adversary / Malicious Client"]
        AdminBrowser["Admin / Moderator Browser"]
    end

    subgraph TB_Edge["Trust Boundary 2: Web & Admin Application Runtime"]
        WebApp["Web App Server (Port 3000)<br/>Next.js App Router / Zod / Policy Engine"]
        AdminApp["Admin Console Server (Port 3001)<br/>Next.js App Router / 2FA Gate"]
    end

    subgraph TB_Data["Trust Boundary 3: Persistent Core Data Stores"]
        PostgresDB[(PostgreSQL Database<br/>Prisma ORM / Parameterized)]
        AuditStore[(Tamper-Evident Audit Chain<br/>SHA-256 Chained Log)]
    end

    subgraph TB_Storage["Trust Boundary 4: Isolated File System"]
        LocalFileStorage[("Encrypted Local Disk Storage<br/>(Outside Web Root)")]
    end

    subgraph TB_Auxiliary["Trust Boundary 5: Auxiliary Services"]
        MailService["Production SMTP over TLS<br/>Local MailHog on port 1025"]
        ScanService["Malware Scanner Interface<br/>(ClamAV Daemon)"]
    end

    %% Client Interactions
    StudentBrowser -->|HTTPS / Session Cookie / JSON| WebApp
    Attacker -.->|Attacks: CSRF, XSS, Brute-force| WebApp
    AdminBrowser -->|HTTPS / Admin Cookie + TOTP| AdminApp

    %% Application to Services
    WebApp -->|Zod Validated / SQL Params| PostgresDB
    AdminApp -->|Zod Validated / SQL Params| PostgresDB
    WebApp -->|Append Security Events| AuditStore
    AdminApp -->|Append Admin Audit Events| AuditStore

    WebApp -->|Write Quarantined File| LocalFileStorage
    WebApp -->|Read Entitled / Watermarked File| LocalFileStorage
    WebApp -->|Dispatch Scan Hook| ScanService
    ScanService -->|Clean / Infected Status| WebApp

    WebApp -->|Send OTP / Reset Links| MailService
    AdminApp -->|Trigger Moderation Notices| MailService
```

---

## 2. Defined Trust Boundaries

| ID       | Boundary Name               | Description                                                                       | Key Protection Mechanism                                                                                     |
| -------- | --------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **TB-1** | Client to Application       | Boundary between untrusted student/adversary browser and application servers.     | Strict CSP, SameSite=Lax `__Host-` cookies, double-submit CSRF, Zod input sanitization.                      |
| **TB-2** | Web App vs. Admin Console   | Boundary separating standard student access from elevated administrative tooling. | Separate session cookie name and mandatory TOTP 2FA (SR-28). Local development uses separate ports; Vercel `/admin` path routing shares the web origin and does not provide origin isolation. |
| **TB-3** | Application to Database     | Boundary between Node.js execution runtime and PostgreSQL persistence layer.      | Parameterized Prisma queries only, least-privilege database user credentials (SR-11).                        |
| **TB-4** | Application to File Storage | Boundary between web application and binary file assets on the physical disk.     | Randomized UUID keys, stored strictly outside web root, zero direct path exposure (SR-14).                   |
| **TB-5** | File Ingestion to Scanner   | Boundary separating unverified uploaded binary payloads from clean system state.  | Mandatory initial `QUARANTINED` status until static scanning pipeline completes (SR-15).                     |
| **TB-6** | Application to Mail Server  | Boundary handling OTP tokens and password recovery communications.                | OTPs are stored as hashes with 10-minute expiry. Production delivery requires TLS and mail logs omit recipient addresses and OTP codes (SR-02, SR-29). |
| **TB-7** | Application to Audit Chain  | Boundary securing administrative and transactional accountability.                | SHA-256 blockchain-style hash chain linking sequence numbers, preventing retroactive log alteration (SR-27). |

---

## 3. STRIDE Threat Analysis Matrix

| Threat ID | STRIDE Category        | Threat Description                              | Attack Vector / Scenario                                 | Applicable SR | Mitigating Control & Design Mechanism                                   | Status  |
| --------- | ---------------------- | ----------------------------------------------- | -------------------------------------------------------- | ------------- | ----------------------------------------------------------------------- | ------- |
| **T-01**  | Spoofing               | Weak password brute-forcing                     | Automated dictionary attacks against student login       | SR-01         | Argon2id hashing with high memory cost; min 8 chars; breach-list check  | Planned |
| **T-02**  | Spoofing               | Credential stuffing across universities         | Attacker tests leaked university credentials             | SR-03         | Progressive IP and account-level lockout (5 attempts -> 15 min lock)    | Planned |
| **T-03**  | Spoofing               | Session hijacking via script extraction         | Malicious script attempts to read user session token     | SR-05         | `__Host-` prefix, HttpOnly, Secure, SameSite=Lax cookie storage         | Planned |
| **T-04**  | Spoofing               | CSRF state-changing forgery                     | Attacker tricks student browser into submitting actions  | SR-06         | Strict origin header validation + per-request CSRF anti-forgery token   | Planned |
| **T-05**  | Spoofing               | Impersonating university students               | Non-student registers fake identity                      | SR-32         | Mandatory university domain email OTP; student ID verification fallback | Planned |
| **T-06**  | Spoofing               | Admin console unauthorized takeover             | Compromised moderator credentials used for site takeover | SR-28         | Separate admin cookie and mandatory TOTP 2FA; Vercel path routing does not provide origin isolation, so a separate admin hostname is required to meet the full boundary | Planned |
| **T-07**  | Tampering              | SQL Injection via search parameters             | Malicious payload in "DSA NUST" search box               | SR-11         | Prisma structured filters; attack test at query construction in `tests/search/prisma-search.test.ts` | **Verified** |
| **T-08**  | Tampering              | Client-side price tampering                     | Student alters checkout price from Rs. 250 to Rs. 0      | SR-18         | Server-side pricing only; client amount payloads ignored                | Planned |
| **T-09**  | Tampering              | Double-spend payment replay                     | Network retry duplicates payment transaction             | SR-19         | Idempotency keys enforced on all payment/booking mutation endpoints     | Planned |
| **T-10**  | Tampering              | Illegitimate transaction state jumps            | Reversing transaction without authorization              | SR-20         | Legal state machine transitions enforced strictly in central service    | Planned |
| **T-11**  | Tampering              | Database ledger record alteration               | Malicious actor updates balance in database table        | SR-21         | Append-only double-entry ledger with immutability guarantees            | Planned |
| **T-12**  | Tampering              | Uploading malicious executable disguised as PDF | Uploading `.exe` renamed to `.pdf` or double extension   | SR-13         | PDF extension/MIME/size/magic-byte checks and active-content rejection; `tests/security/upload-validation.test.ts` | **Verified** |
| **T-13**  | Tampering              | Modifying historical audit logs                 | Rogue administrator deletes audit evidence               | SR-27         | Cryptographic SHA-256 hash chaining (`prevHash` -> `hash`)              | Planned |
| **T-14**  | Repudiation            | Tutor denies scheduled session booking          | Tutor claims booking was never created                   | SR-27         | Immutable audit log record with timestamps and client metadata          | Planned |
| **T-15**  | Repudiation            | Review denial & manipulation                    | Author claims they did not leave low rating              | SR-22         | Strictly one review per completed interaction per direction             | Planned |
| **T-16**  | Information Disclosure | Unauthorized download of paid resources         | Unauthenticated user guesses resource file URL           | SR-14, SR-16  | Private randomized storage and 5-minute user-bound signed links with delivery-time checks | Implemented |
| **T-17**  | Information Disclosure | Cross-user private chat snooping                | Student alters chat ID in request URL (IDOR)             | SR-08         | Object-level authorization module: only participants can view chat      | **Verified** |
| **T-18**  | Information Disclosure | Account enumeration on login/signup             | Attacker determines whether an email exists              | SR-31         | Identical timing and response messages for known and unknown emails     | Planned |
| **T-19**  | Information Disclosure | Leakage of stack traces and SQL errors          | Internal server errors display database queries          | SR-29         | Generic client error messages; sensitive diagnostics kept in env logs   | Planned |
| **T-20**  | Information Disclosure | Stored Cross-Site Scripting (XSS) in notes      | Student embeds `<script>` in resource description        | SR-10         | Zod input sanitization; strict React output encoding; strict CSP        | **Verified** |
| **T-21**  | Information Disclosure | Unwatermarked preview harvesting                | Scraping full documents via preview endpoint             | SR-17         | Single-page watermarked renders generated server-side for previews      | Planned |
| **T-22**  | Denial of Service      | Search query exhaustion / scraping flood        | Attacker floods search endpoints with huge strings/bursts| SR-03, SR-09  | Max 200 char validation in Zod; sliding-window IP rate limiting         | **Verified** |
| **T-23**  | Denial of Service      | File upload disk exhaustion                     | Flooding upload endpoint with massive files              | SR-13         | 25MB strict size limit enforced at boundary prior to disk persistence   | Planned |
| **T-24**  | Denial of Service      | OTP inbox spamming                              | Repeatedly requesting OTPs to exhaust quota              | SR-02, SR-03  | Max 5 attempts per OTP; 10 min TTL; progressive rate limiting           | Planned |
| **T-25**  | Elevation of Privilege | Horizontal privilege escalation on help thread  | Helper attempts to accept their own response             | SR-08         | Object-level policy module permits only original requester to accept    | Planned |
| **T-26**  | Elevation of Privilege | Student accessing moderator console             | Student attempts to view `/verifications` queue          | SR-07, SR-28  | RBAC deny-by-default and separate cookie; Vercel path routing shares origin unless admin uses a separate hostname | Planned |
| **T-27**  | Elevation of Privilege | Privilege elevation via parameter injection     | User passes `role: "ADMIN"` in profile update            | SR-09         | Strict Zod schemas reject unknown fields; role updates forbidden        | Planned |
| **T-28**  | Elevation of Privilege | Weak secrets exploitation in production         | Booting production with dev placeholder secrets          | SR-29         | Startup validator halts process if weak secrets detected in production  | Planned |
| **T-29**  | Information Disclosure | OTP exposure through logs or SMTP               | Someone reads runtime logs or observes a mail connection | SR-02, SR-29  | Require TLS for production SMTP. Keep verification codes and recipient addresses out of console logs. | Implemented |

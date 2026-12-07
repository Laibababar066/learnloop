# LearnLoop Abuse Cases & Misuse Scenarios (v1 - Foundation)

This document formalizes intentional and unintentional misuse cases across all system feature areas, documenting attacker motivations, attack mechanics, potential impact, and engineered countermeasures.

---

## 1. Student Identity & Authentication

### AC-01: Cross-University Student Impersonation

- **Actor**: Commercial notes vendor or non-student bad actor.
- **Scenario**: Attacker signs up using a crafted or purchased email domain or attempts to forge student verification documents.
- **Goal**: Infiltrate student-only groups, spam paid courses, or access discounted academic resources.
- **Countermeasure (SR-02, SR-32)**:
  - Whitelist of recognized `.edu.pk` university email domains (`nu.edu.pk`, `nust.edu.pk`, `giki.edu.pk`, etc.).
  - Cryptographically hashed OTP sent with 10-minute expiry and 5-attempt limit.
  - Manual review fallback requiring photo ID with university seal inspected in the admin console.

### AC-02: OTP Enumeration & Exhaustion Flooding

- **Actor**: Automated botnet.
- **Scenario**: Attacker continuously triggers OTP generation for targeted student email addresses or brute-forces 6-digit OTP codes.
- **Goal**: Exhaust SMTP email service quotas or hijack student registration before the real student completes it.
- **Countermeasure (SR-02, SR-03)**:
  - IP and account sliding-window rate limiting.
  - OTP codes are hashed via SHA-256 before database insertion (never stored in plaintext).
  - Maximum 5 failed verification attempts per OTP; upon 5th failure, the OTP is instantly invalidated and destroyed.

### AC-03: Password Reset Token Interception & Session Invalidation Bypass

- **Actor**: Compromised network eavesdropper or session hijacker.
- **Scenario**: Attacker initiates password reset for a compromised account while the victim is actively logged in on another machine, or attempts to reuse an expired reset link.
- **Goal**: Maintain persistent access to victim's account despite password update.
- **Countermeasure (SR-04, SR-05)**:
  - Password reset tokens are single-use, hashed in database, and expire in 15 minutes.
  - Resetting password triggers mandatory session termination across all active devices (`DELETE FROM sessions WHERE userId = ...`).

### AC-03B Verification Code Disclosure

- An attacker with access to runtime logs or an unencrypted SMTP connection could read a verification code and use it before it expires.
- Verification codes stay out of console logs. The production mail transport requires TLS and records a generic warning if delivery fails (SR-02, SR-29).

---

## 2. Academic Resource Library

### AC-04: Malware Infiltration via Disguised Study Materials

- **Actor**: Malicious actor or infected student laptop.
- **Scenario**: Attacker uploads an executable or macro-enabled document disguised with a double extension (e.g., `midterm_solutions.pdf.exe`) or valid PDF header wrapping malicious shellcode.
- **Goal**: Infect student machines who download study notes.
- **Countermeasure (SR-13, SR-14, SR-15)**:
  - Strict filename sanitization; double extensions rejected immediately.
  - Extension and MIME allowlist limited strictly to `application/pdf`.
  - Magic-byte inspection verifies standard `%PDF-` file signature.
  - Files are stored using random UUID storage keys outside web root.
  - All files start in `QUARANTINED` status until passing the antivirus scanner hook.
  - Implemented in `packages/core/src/storage/local-storage.ts` and the upload API. Validation and quarantine attack tests live in `tests/security/upload-validation.test.ts` and `tests/security/admin-scan.test.ts`; live ClamAV remains unverified.

### AC-05: Direct Storage Key Scraping (IDOR / Path Traversal)

- **Actor**: Scripting student seeking free access to paid notes.
- **Scenario**: Attacker inspects DOM or brute-forces storage URLs (e.g., `/storage/resource_123.pdf` or guessing file IDs).
- **Goal**: Bypass payment and entitlement checks to harvest premium study packs.
- **Countermeasure (SR-14, SR-16)**:
  - Files are never exposed via public static directories or direct file paths.
  - Downloads are gated by ephemeral, single-user HMAC-signed URLs valid for exactly 5 minutes.
  - At the exact moment of download, the server re-validates buyer entitlement in the database.
  - Signed tokens and private path handling are implemented in `packages/core/src/storage/signed-download.ts` and the download routes; route-level download attacks remain unverified.

### AC-06: Watermark Evasion & Full Content Scraping via Previews

- **Actor**: Scraper or pirate repository.
- **Scenario**: Attacker requests successive preview frames or high-resolution unwatermarked pages of paid books.
- **Goal**: Reconstruct entire copyrighted textbooks or paid notes without paying the student creator.
- **Countermeasure (SR-17)**:
  - Previews are strictly restricted to page 1.
  - A diagonal, opaque watermark displaying student identifier and timestamp is burned server-side into the rendered preview canvas.

### AC-06B: Search Parameter Flooding & ReDoS / SQL Injection Abuse

- **Actor**: Automated scraping bot or attacker.
- **Scenario**: Attacker sends massive search queries (>1000 characters) containing nested SQL queries (`' OR 1=1; DROP TABLE "Resource";--`) or triggers thousands of multi-term wildcard search queries per second.
- **Goal**: Exhaust database connection pool or force catastrophic query performance degradation.
- **Countermeasure (SR-03, SR-09, SR-11)**:
  - Strict length capping in Zod schema (`MAX_QUERY_LENGTH = 200`).
  - Strict sliding-window rate limiting (30 requests/minute on search, 60 requests/minute on suggestions).
  - All database queries parameterized through Prisma ORM; zero raw string interpolation.
  - Regression test sends an injection payload through `searchResources` and verifies the resulting Prisma filters remain structured values (`tests/search/prisma-search.test.ts`); PostgreSQL integration remains unverified.

### AC-06C: IDOR Resource Enumeration via Status Cycling

- **Actor**: Unauthorized student or malicious third party.
- **Scenario**: Attacker discovers a resource cuid ID belonging to a draft or quarantined resource and directly accesses `/api/resources/[id]`.
- **Goal**: View private draft materials, bypassed moderation items, or rejected malicious uploads.
- **Countermeasure (SR-08, SR-31)**:
  - Centralized policy engine (`packages/core/src/policy/resource-policy.ts`) checks status before emitting data.
  - Non-published resources return `null`, producing an identical `404 Not Found` response as non-existent records, preventing attackers from confirming the existence of unpublished materials.

---

## 3. Peer Tutoring & Session Booking

### AC-07: Unverified Tutor Impersonation & Scamming

- **Actor**: Fraudulent user posing as a senior university topper.
- **Scenario**: User creates a tutor profile offering to take exams or guarantee grades for upfront PKR advance payment, then vanishes.
- **Goal**: Financial scam targeting desperate students during midterm/final exam week.
- **Countermeasure (SR-07, SR-20, SR-32)**:
  - Only students with verified university credentials can create tutor profiles.
  - Tutors have an explicit `isVerifiedTutor` badge backed by moderator review.
  - Student funds are held in simulated escrow and released only upon mutual session completion.

### AC-08: Schedule Blocking & Competitor Sabotage

- **Actor**: Rival student tutor.
- **Scenario**: Attacker creates dummy accounts and books all open calendar slots of a popular tutor, preventing genuine students from scheduling.
- **Goal**: Monopolize tutoring bookings on campus.
- **Countermeasure (SR-03, SR-19, SR-24)**:
  - Limit on active pending bookings per student account.
  - Booking requests require acceptance by the tutor before calendar locking occurs.
  - Repeated unconfirmed booking spams trigger automated account anomaly flagging.

### AC-09: Post-Session Review Extortion

- **Actor**: Bad-faith student or tutor.
- **Scenario**: Student demands free extra hours from a tutor under threat of leaving a 1-star negative review, or tutor creates dummy accounts to inflate their rating.
- **Goal**: Blackmail or artificially manipulate campus reputation scores.
- **Countermeasure (SR-22, SR-23, SR-25)**:
  - Strictly one review per completed interaction per direction.
  - Anomaly detection flagging: rapid burst reviews, reciprocal reviews, or reviews from newly created accounts trigger administrative moderation queue.
  - Built-in dispute reporting flow on every review record.

---

## 4. Peer Help Requests & Messaging

### AC-10: Unauthorized Direct Messaging & Spam Solicitation

- **Actor**: Spammer or unsolicited commercial service.
- **Scenario**: User scrapes student directory and sends mass direct messages offering academic dishonesty services or homework dumping.
- **Goal**: Mass inbox spam and student harassment.
- **Countermeasure (SR-08, SR-24)**:
  - Messaging is strictly gated: conversation threads can ONLY be created after an approved interaction (accepted Help Request response or confirmed Tutor Booking).
  - Rate limiting on outbound messages per participant.
  - One-click Block and Report mechanisms available directly inside the chat interface.

### AC-11: Help Request Solution Theft & Requester Ghosting

- **Actor**: Opportunistic student.
- **Scenario**: Requester asks for urgent code debugging, helper submits the complete fix in an unaccepted response, and requester closes the request without credit or acknowledging the response.
- **Goal**: Free labor extraction without participation in the community loop.
- **Countermeasure (SR-20, SR-22)**:
  - Helper response snippets can be kept partial until the requester formally accepts the helper.
  - Requester and helper reputations are tracked transparently; completion rates are visible.

### AC-12: Stored Cross-Site Scripting (XSS) in Academic Help Descriptions

- **Actor**: Malicious student or attacker.
- **Scenario**: Submitting `<img src=x onerror="fetch('/api/cookies?...')">` inside a code snippet or help request body.
- **Goal**: Steal session tokens or trigger actions in other browsing students' browsers.
- **Countermeasure (SR-09, SR-10)**:
  - Zod sanitization at boundary; rejection of unescaped script payloads.
  - React automatic JSX string escaping; zero use of `dangerouslySetInnerHTML`.
  - Strict Content-Security-Policy (CSP) blocking inline script execution without cryptographic nonces.

---

## 5. Simulated Payments, Escrow & Ledger

### AC-13: Client-Side Price & Currency Manipulation

- **Actor**: Technologically savvy student.
- **Scenario**: Intercepting the `/checkout` POST payload via browser dev tools and altering `amountMinor` from `25000` (Rs. 250) to `1` (Rs. 0.01) or `-5000`.
- **Goal**: Purchase premium resources or tutoring sessions for pennies or create a negative balance refund.
- **Countermeasure (SR-18)**:
  - Total prohibition of client-supplied pricing.
  - Pricing is retrieved strictly from the database `Resource.priceMinor` on the server during order creation.
  - Zod schemas reject client-supplied amount fields on checkout mutations.

### AC-14: Double-Spend Replay Attack

- **Actor**: Malicious buyer.
- **Scenario**: Firing multiple simultaneous payment confirmation requests with identical credentials before the first transaction has committed.
- **Goal**: Receive double credit or execute multiple orders against a single wallet balance.
- **Countermeasure (SR-19, SR-20, SR-21)**:
  - Idempotency key required on every transaction endpoint.
  - Unique database constraint on `Transaction.idempotencyKey`.
  - Database-level serializable isolation / atomic transactions.

### AC-15: Ledger Retroactive Record Tampering

- **Actor**: Compromised internal service or SQL injection exploit.
- **Scenario**: Attempting an `UPDATE` or `DELETE` query against historical financial ledger rows.
- **Goal**: Cover up unauthorized withdrawals or balance discrepancies.
- **Countermeasure (SR-21)**:
  - The `LedgerEntry` table is strictly append-only.
  - Database user permissions and application service abstractions explicitly omit update and delete operations.
  - Balances are verified by summing historical debit and credit records.

---

## 6. Trust, Safety & Reporting

### AC-16: Malicious Mass-Reporting of Legitimate Contributors

- **Actor**: Organized group of malicious students or competitors.
- **Scenario**: Coordinated brigading submitting 50 false reports against a top student's notes or tutor profile to trigger automatic account suspension.
- **Goal**: Takedown competition or silence a contributor.
- **Countermeasure (SR-25, SR-28)**:
  - Reports never trigger automatic account suspension or content deletion; they enter the moderator triage queue.
  - Reporter accounts are tracked, rate-limited, and audited.
  - Abuse of reporting mechanisms constitutes a bannable offense logged in the audit trail.

### AC-17: Horizontal Privilege Escalation in Report Resolution

- **Actor**: Standard student crafting administrative API requests.
- **Scenario**: Student sends `POST /api/admin/reports/:id/resolve` with their own session cookie.
- **Goal**: Dismiss valid complaints filed against their own account.
- **Countermeasure (SR-07, SR-28)**:
  - Denial by default RBAC.
  - Admin and moderation routes are hosted on an isolated application instance (`apps/admin`, port 3001) with distinct cookies and origin checks.
  - Student sessions are completely rejected at the edge middleware.

### AC-18: Tampering with System Audit History

- **Actor**: Rogue administrator or attacker with temporary server access.
- **Scenario**: Attacker modifies their own admin activity log to conceal unauthorized account access or data export.
- **Goal**: Evade detection during academic grading or compliance audits.
- **Countermeasure (SR-27)**:
  - Tamper-evident cryptographic hash chaining: every `AuditLog` row stores `hash = SHA256(prevHash + seq + action + targetId + userId + timestamp + metadata)`.
  - Any alteration, deletion, or insertion breaks the chain from that row forward and is instantly detected by the chain verification utility.

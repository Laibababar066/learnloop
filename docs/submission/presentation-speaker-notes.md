# LearnLoop Class Presentation: Speaker Notes

**Suggested length:** 10-12 minutes, plus questions. These notes follow `LearnLoop-Presentation-Updated.pptx`. Speak naturally; the quoted paragraphs are a ready-to-present script, not text that must be read word for word.

## Opening

“Assalam-o-alaikum. Today I’m presenting LearnLoop, a trusted learning platform that connects students across Pakistani universities. I’ll introduce the problem and the product, then explain how we protect accounts, restrict access, validate data, prevent common web attacks, and handle uploaded files. I’ll also be clear about what our tests prove and what still needs more verification.”

## Slide 1: LearnLoop

“Students already share notes and help each other, but that material is scattered across chats, social media and photocopy shops. LearnLoop gives that activity a searchable and more accountable home. The main idea is simple: ask, learn, share and teach. A student can use the same account to find help and contribute.”

## Slide 2: The need

“Useful notes can disappear in a long chat history. Good material at one university may not reach a student at another, and anonymous files or informal payments can be difficult to trust. So our problem is not simply a shortage of content. It is that discovery, identity and accountability are disconnected.”

## Slide 3: The idea

“LearnLoop connects four actions. A student asks a question, learns from a resource or peer, shares useful material, and teaches another student. Trust should carry across the whole loop. We therefore connect student identity, resource review, private help conversations and post-interaction reviews instead of treating them as unrelated features.”

## Slide 4: Who it serves

“We designed around three jobs: Ayesha needs reliable study material quickly; Ali wants to tutor and build a trustworthy reputation; and a moderator needs to review reports, student verification and uploads. These are not separate buyer and seller identities. Students can learn and contribute through one account, while moderator actions have additional restrictions.”

## Slide 5: Core use cases

“The main journeys are finding notes, asking for help, finding a tutor and sharing a resource. A help request moves through explicit states, from open to responses, acceptance, completion and closure. Explicit states make it easier for the application to decide what action is allowed next and whether a review is eligible.”

## Slide 6: Product experience

“This screen shows the Explore experience: notes, tutors and skills are discoverable from one place, and the university and course of origin help students compare material across campuses. The screenshot in this deck is a baseline capture in a loading-skeleton state, not live search results, so I’m showing the layout rather than claiming that this image proves a completed search.”

## Slide 7: Architecture

“The student web app and the moderation app are separate Next.js applications. They share `packages/core`, which contains common authentication, policy, validation, storage and audit logic, and use PostgreSQL through Prisma. In the local setup the apps use separate ports, and the admin side has its own cookie and TOTP check. Important deployment caveat: the current Vercel path-based configuration puts `/admin` and the student app on the same origin. That does not provide true origin isolation; a separate admin hostname is still needed. Local file storage is also not durable storage for serverless production.”

## Slide 8: Security controls

“Security is applied at several boundaries, not only at the login screen.

**Authentication and secure login/logout:** Passwords are checked against minimum-strength rules and hashed using Argon2id. The application does not store a recoverable plain-text password. After successful login it creates a cryptographically random, 256-bit session token. The browser receives it in an HttpOnly, SameSite=Lax cookie, marked Secure in production; the database stores a SHA-256 hash of the token, not the token itself. This makes database exposure less useful for immediately replaying a session. Sessions have an absolute expiry and an idle timeout: seven days absolute, with two hours of inactivity for students and thirty minutes for moderators or admins. Logging out revokes the database session and clears the browser cookie; ‘log out everywhere’ revokes all of the user’s sessions. A valid session is therefore checked server-side rather than trusted from browser storage. The code includes rotation support, but live browser testing of logout and session reuse is still pending.

**Role-based authorization and access restrictions:** LearnLoop has student, moderator and admin roles. Admin-session validation requires an admin or moderator role and TOTP enrollment. Role checks alone are not enough: object-level policies also ask whether this person owns a resource, participates in a conversation, is entitled to a download, or has moderation authority. For example, another student should not be able to read a private thread or open someone else’s draft resource. Unpublished resources are hidden as not found to reduce identifier probing. The tests cover policy decisions and admin-session restrictions, but full live, cross-role browser checks remain outstanding.

**Input validation and database safety:** API input is parsed at the server boundary with Zod schemas before route logic uses it. Invalid JSON, out-of-range values and malformed search filters are rejected. Database operations use Prisma’s structured query API, where untrusted search text is passed as a value rather than concatenated into SQL. Tests verify the constructed Prisma filters remain structured when given SQL-looking strings. Those tests use a mocked Prisma boundary, so they are not a live PostgreSQL injection test.

**XSS and browser protections:** User-provided text is rendered through React’s normal text escaping rather than injected as raw HTML. The app also sends a nonce-based Content Security Policy and security headers, including frame restrictions and MIME-sniffing protection. Automated tests cover output escaping and the headers. These are layered protections: safe rendering is the primary control, while CSP helps limit the impact if a script injection bug appears.

**Sensitive information:** Passwords are Argon2id hashes; session tokens are represented in the database by hashes; application secrets are configured through environment variables rather than source code. We avoid claiming that every privacy requirement is complete: the traceability matrix is the source of truth for each requirement’s status.”

## Slide 9: Safer file sharing

“An uploaded file is untrusted input. LearnLoop currently accepts PDFs and checks the extension, declared MIME type, 25-megabyte size limit and PDF signature. It also rejects encrypted PDFs and several active-content markers. The bytes are stored with a random UUID filename outside public web directories, with restrictive file permissions, so users cannot fetch them by guessing a public path. New uploads begin in quarantine and need the scan/review workflow before publication. The scanner interface is designed to fail closed, but a live ClamAV integration has not been verified in this environment. Signed downloads are short-lived and the delivery path is intended to recheck the user’s entitlement and scan status; route-level live tests are still needed. Watermarked, page-limited premium previews are only partially implemented.”

## Slide 10: Accountability

“Help and tutoring use explicit lifecycle states, and private conversations are limited to participants. Reviews are meant to follow a completed interaction. Commerce is a simulated sandbox, not a real payment gateway. Server-side pricing and transaction state are important because a browser must not decide the amount or invent a successful payment. Some ledger protections, including database-level prevention of edits and deletes, remain open work, so we describe the transaction workflow as a prototype rather than production payment processing.”

## Slide 11: Security measurement

“The displayed score is the project’s weighted Security Evaluation Score, not a certification and not a guarantee that the application is secure. At the recorded assessment, 10 of 32 requirements were verified, 3 implemented, 1 partially implemented and 18 planned. ‘Verified’ should mean there is a passing attack-oriented automated test, not just code or a happy-path test. The unfinished items and the limits of mocked or unit-level tests matter as much as the score.”

## Slide 12: Security testing

“These examples show the expected denial and the evidence level. Tests cover unpublished-resource access, role restrictions, SQL-looking search input, XSS payloads, malicious PDF characteristics and CSRF origin/token checks. The results are automated unit, policy or mocked-route tests. They are useful regression checks, but they do not prove every full-stack attack path: for example, the SQL injection test checks Prisma query construction and does not execute the payload against a live PostgreSQL server. The table’s notes make those boundaries explicit.”

## Slide 13: Weaknesses and retesting

“We also looked for weaknesses instead of only listing controls. Exact-origin CSRF comparison replaced a weaker prefix comparison, and tests now reject malformed or deceptive origins. Resource access is centralized in a deny-by-default policy, and upload validation rejects disguised or active-content PDFs before storage. SQL and XSS tests were added. The key distinction is that passing a focused regression test proves that particular boundary behavior; it does not automatically prove the entire deployed workflow.”

## Slide 14: Remaining security work

“We still have real gaps: preview protection is incomplete; live logout/session-reuse, object-authorization and admin browser checks are pending; live malware-scanner integration has not been run; and review-anomaly and append-only ledger protections need more work. The latest recorded dependency audit reported 51 advisories, including 4 critical and 13 high, so dependency remediation is required. The exact count can change when dependencies are updated, so it should be rerun before presenting. Production deployment also needs a separate admin origin and persistent file storage.”

## Slide 15: Suggested live demo

“I’ll demonstrate discovery first, then show the upload review path, a help request and its private conversation, and the moderation app. For the security demonstration, I’ll show a denied draft-resource request or run the relevant automated CSRF test. I’ll label whether I’m showing a live request or a test result. If the database, mail service or scanner is unavailable, I’ll use the recorded test output rather than imply that a live workflow succeeded.”

## Slide 16: Closing

“LearnLoop’s goal is to make cross-campus learning easier to find and safer to trust. We’ve built a working foundation with identity, role and object checks, validated input, safer database access, XSS protections and a private file pipeline. We’ve also kept known gaps visible instead of calling the system fully secure. Thank you. I’m happy to take questions.”

## Quick answers for questions

**How is a session different from a JWT?**

“The browser holds an opaque random cookie value. The server hashes it and looks up a revocable session record in the database. We do not put a JWT in local storage.”

**How does the app stop a student from becoming an admin?**

“Sensitive admin routes validate the database-backed session, check the user’s role and require TOTP enrollment. Object-level policies then check access to the specific resource or conversation. The admin role and full live route flow still need broader integration testing.”

**Does Prisma mean SQL injection is impossible?**

“No tool makes it impossible. Using Prisma’s parameterized structured queries prevents our search input from being interpreted as SQL in this path. We test the query shape, but still need a live PostgreSQL integration attack test and careful review of any raw SQL.”

**How do you prevent XSS?**

“We render user content as text through React escaping, avoid injecting it as raw HTML, and add a nonce-based CSP. The XSS tests exercise representative payloads. Safe output handling remains the primary defense.”

**Are uploaded files scanned by a live antivirus service?**

“The system has a scanner interface and keeps new files quarantined; tests cover scanner outcomes using controlled test doubles. A live ClamAV service was not available for integration verification, so I would not claim that production malware scanning has been proven.”

**Is the application fully secure or production-ready?**

“No. The score is a progress measure. We still need live integration tests, dependency remediation, complete preview and ledger controls, a separate production admin origin, and durable object storage.”

## Before presenting

- Use `LearnLoop-Presentation-Updated.pptx` with this script.
- Rerun the dependency audit and update the displayed count if it changes.
- If demonstrating live behavior, confirm the database and both apps are running; otherwise show the matching automated test output.
- Do not describe the loading-skeleton screenshot as live results, mocked tests as live database attacks, or the scanner hook as a verified live ClamAV deployment.

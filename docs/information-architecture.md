# LearnLoop Information Architecture & User Flows

## 1. Navigation Model

LearnLoop follows a strict **mobile-first navigation hierarchy** optimized for one-thumb usage at 360px width:

- **Mobile Viewport (< 768px)**:
  - Persistent bottom tab bar with 5 primary destinations:
    1. **Home** (`/`) - "What do you need today?", 4 primary actions, max 3 recommended items, max 3 open help requests.
    2. **Explore** (`/explore`) - Segmented tabs for `Notes`, `Tutors`, and `Skills`.
    3. **Help** (`/help`) - Peer help requests and unanswered questions.
    4. **Messages** (`/messages`) - Authorized active conversation threads.
    5. **Profile** (`/profile`) - Student identity, saved resources, mode toggle (`Learning / Teaching`), security settings.
  - Floating/Modal controls: Global filter sheet ("Filter" bottom sheet), upload resource FAB.

- **Desktop Viewport (>= 768px)**:
  - Clean, slim top header featuring the campus notebook wordmark, top navigation links, and university metadata badge.
  - No bloated SaaS dashboards, no analytics widgets, and no decorative sidebar clutter.

---

## 2. Full Screen Catalog

### Phase 1: Core Identity, Cross-University Discovery & Resource Library

| Route                   | Purpose                                  | Data Needed                                                                       | Primary Action                                                                | Secondary Action                 | Persona             |
| ----------------------- | ---------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------- | ------------------- |
| `/`                     | Landing / Daily portal                   | Top 3 recommended notes, top 3 open help requests, student university affiliation | Select 1 of 4 core actions (Find notes, Find tutor, Ask help, Explore skills) | View all explore / help          | Ayesha, Ali         |
| `/auth/login`           | Student authentication                   | Email, password, CSRF token                                                       | Log In                                                                        | Forgot Password / Create Account | All                 |
| `/auth/signup`          | University account creation              | Name, university domain email, password, university select                        | Send Verification OTP                                                         | Log In                           | New Students        |
| `/auth/verify-otp`      | Verify university email OTP              | Email, 6-digit OTP code                                                           | Verify Email                                                                  | Resend OTP (rate-limited)        | New Students        |
| `/onboarding/verify-id` | Upload Student ID card (manual fallback) | Student ID photo / scan                                                           | Submit ID for Review                                                          | Skip for now (restricted mode)   | Unverified Students |
| `/explore`              | Cross-university search & browse         | Query, university alias, course alias, price hint, page                           | Execute Search / Change Segment                                               | Open Filter Sheet                | Ayesha, Ali         |
| `/resources/[id]`       | Resource detail & watermarked preview    | Resource title, owner university, course, topic, price, 1-page preview image      | Get Resource (Free) / Purchase (Paid)                                         | Save to My Library / Report      | Ayesha              |
| `/resources/upload`     | Upload study materials                   | University, course, title, topic, price (PKR minor), PDF file                     | Upload & Submit for Scan                                                      | Save as Draft                    | Ali, Contributors   |
| `/profile`              | Profile & mode switcher                  | User profile, university badge, verification stamp, mode                          | Toggle Learning / Teaching mode                                               | Edit Profile / Security Settings | All                 |
| `/profile/library`      | My saved & purchased resources           | Entitled resources list, signed expiring download links                           | Download PDF                                                                  | View Details                     | Ayesha              |

### Phase 2: Peer Help Requests, Tutoring & Private Messaging

| Route                 | Purpose                                 | Data Needed                                                  | Primary Action                  | Secondary Action         | Persona     |
| --------------------- | --------------------------------------- | ------------------------------------------------------------ | ------------------------------- | ------------------------ | ----------- |
| `/help`               | Open peer questions board               | Course list, university tags, question title, response count | Ask for Help                    | Filter by my courses     | Ayesha, Ali |
| `/help/new`           | Create peer help request                | Course, topic title, detailed description                    | Post Help Request               | Cancel                   | Ayesha      |
| `/help/[id]`          | Help request discussion & response      | Question details, list of peer responses, accepted state     | Submit Response / Accept Helper | Report Question          | Ayesha, Ali |
| `/explore?tab=tutors` | Browse verified peer tutors             | Subject, hourly rate, university badge, ratings count        | View Tutor Profile              | Filter by subject & rate | Ayesha      |
| `/tutors/[id]`        | Tutor profile & booking schedule        | Bio, verified courses, hourly rate, availability slots       | Request Session Booking         | Report Profile           | Ayesha      |
| `/messages`           | Active conversation list                | Approved threads (Help accepted or Booking confirmed)        | Open Thread                     | Archive / Block          | All         |
| `/messages/[id]`      | Private 1-on-1 interaction thread       | Messages history, counterparty profile, action status        | Send Message                    | Block & Report           | Ayesha, Ali |
| `/reviews/new`        | Post review after completed interaction | Interaction context (Booking/Help), rating (1-5), comment    | Submit Review                   | Skip                     | Ayesha, Ali |

### Phase 3: Simulated Payments, Ledger & Admin Moderation Console

| Route                        | Purpose                                | Data Needed                                                 | Primary Action                   | Secondary Action          | Persona          |
| ---------------------------- | -------------------------------------- | ----------------------------------------------------------- | -------------------------------- | ------------------------- | ---------------- |
| `/checkout/[orderId]`        | Simulated sandbox payment modal        | Order item, server price in PKR, idempotency key            | Confirm & Pay (Sandbox)          | Cancel Order              | Ayesha           |
| `/profile/wallet`            | Student ledger balance & payouts       | Wallet balance, transaction history, ledger entries         | Request Payout                   | View Transaction Receipts | Ali              |
| `apps/admin: /`              | Moderation overview dashboard          | Counts of pending verifications, quarantined files, reports | Navigate to Queue                | Audit Logs                | Moderator, Admin |
| `apps/admin: /verifications` | Review student ID card submissions     | ID photos, claimed university email, student details        | Approve Verification / Reject    | Request clearer photo     | Moderator        |
| `apps/admin: /resources`     | Review flagged/quarantined resources   | File metadata, ClamAV scan logs, document text              | Approve Publication / Quarantine | Reject & Delete           | Moderator        |
| `apps/admin: /reports`       | Resolution of user and content reports | Reported target, evidence, reporter notes                   | Take Action (Warn/Ban/Dismiss)   | Add Internal Notes        | Moderator        |
| `apps/admin: /audit`         | Tamper-evident system audit log        | Cryptographic hash chain, sequence numbers, actor IDs       | Verify Chain Integrity           | Filter by Action          | Admin            |

---

## 3. Mermaid Diagrams of Core User Flows

### Flow 1: New Student Onboarding

```mermaid
flowchart TD
    Start([Visit LearnLoop]) --> Signup[Enter Name, University Email, Password]
    Signup --> SendOTP[Server Hashes & Sends 6-digit OTP]
    SendOTP --> VerifyOTP{Enter OTP Code}
    VerifyOTP -- Invalid / Expired --> RetryOTP[Retry up to 5 times]
    RetryOTP --> VerifyOTP
    VerifyOTP -- Valid --> CheckDomain{Recognized University Domain?}
    CheckDomain -- Yes (.edu.pk) --> AutoVerified[Account Verified Stamp]
    CheckDomain -- No (Manual Fallback) --> UploadID[Upload Student ID Photo]
    UploadID --> PendingQueue[Moderation Queue: Pending Review]
    AutoVerified --> OnboardingDone([Access Student Home])
    PendingQueue --> OnboardingDone
```

### Flow 2: Returning Student Authentication

```mermaid
flowchart TD
    Start([Visit Login]) --> InputCreds[Enter Email & Password]
    InputCreds --> RateCheck{Exceeded 5 Failed Logins?}
    RateCheck -- Yes --> Lockout[Account Locked for 15 mins]
    RateCheck -- No --> VerifyArgon[Verify Argon2id Password Hash]
    VerifyArgon -- Mismatch --> IncCounter[Increment failedLogins]
    IncCounter --> InputCreds
    VerifyArgon -- Match --> RotateSession[Rotate Session Token & Issue __Host- Cookie]
    RotateSession --> ResetCounter[Reset failedLogins to 0]
    ResetCounter --> Home([Navigate to Student Home])
```

### Flow 3: Find Notes (Cross-University Discovery & Acquisition)

```mermaid
flowchart TD
    Home([Student Home]) --> Search[Enter Query e.g. 'DSA NUST']
    Search --> ParseQuery[Engine parses University alias + Course alias + Type]
    ParseQuery --> Results[Display Ruled Results with University Badges]
    Results --> SelectResource[Open Resource Detail]
    SelectResource --> Preview[Inspect Watermarked 1-Page Preview]
    Preview --> CheckPrice{Price Minor == 0?}
    CheckPrice -- Free --> SignDownload[Generate 5-min Signed Download URL]
    CheckPrice -- Paid --> Checkout[Simulated Sandbox Payment]
    Checkout --> CreateLedger[Atomic Ledger Debit/Credit Entry]
    CreateLedger --> SignDownload
    SignDownload --> PDF([Download Clean PDF])
```

### Flow 4: Find & Book a Peer Tutor

```mermaid
flowchart TD
    Explore([Explore Tab]) --> TutorTab[Select 'Tutors' Segment]
    TutorTab --> FilterTutor[Filter by Course e.g. 'CS3001 OS' & Rate]
    FilterTutor --> ViewProfile[Inspect Tutor Profile & Verified Stamp]
    ViewProfile --> SelectSlot[Pick Open Availability Slot]
    SelectSlot --> SubmitBooking[Create Booking Request]
    SubmitBooking --> TutorNotification[Tutor Receives Booking Notification]
    TutorNotification --> TutorDecision{Accept or Decline?}
    TutorDecision -- Decline --> BookingCancelled([Booking Cancelled])
    TutorDecision -- Accept --> CreateChat[Unlock Private Messaging Thread]
    CreateChat --> ConductSession[Session Conducted]
    ConductSession --> CompleteSession[Mark Completed -> Release Escrow -> Leave Review]
```

### Flow 5: Ask for Peer Help

```mermaid
flowchart TD
    Home([Student Home]) --> ClickAsk[Click 'Ask for Help']
    ClickAsk --> FillHelpForm[Select Course, Title, Details]
    FillHelpForm --> PublishHelp[Post to Help Board: Status OPEN]
    PublishHelp --> PeerBrowse[Peers from any University browse question]
    PeerBrowse --> SubmitResponse[Helper posts proposed solution/advice]
    SubmitResponse --> NotifyRequester[Status: HAS_RESPONSES]
    NotifyRequester --> ReviewResponses{Accept this Helper?}
    ReviewResponses -- No --> WaitMore[Wait for other peer answers]
    ReviewResponses -- Yes --> AcceptHelper[Status: ACCEPTED]
    AcceptHelper --> UnlockThread[Private Discussion Thread Created]
    UnlockThread --> ProblemSolved[Student marks Question COMPLETED]
    ProblemSolved --> MutualReview[Leave Mutual Peer Review]
```

### Flow 6: Become a Tutor (Mode Switch)

```mermaid
flowchart TD
    Profile([Student Profile]) --> ToggleMode[Switch to Teaching Mode]
    ToggleMode --> CheckVerification{Is Student Verified?}
    CheckVerification -- No --> PromptVerify[Must complete University ID Verification]
    CheckVerification -- Yes --> TutorForm[Set Headline, Bio, Hourly Rate]
    TutorForm --> AddSubjects[Add Courses Taught e.g. DSA, OS]
    AddSubjects --> SetSlots[Configure Weekly Availability Schedule]
    SetSlots --> PublishTutor[Tutor Profile Active in Explore Directory]
```

### Flow 7: Upload Resource & File Pipeline

```mermaid
flowchart TD
    UploadClick([Click Upload]) --> FormSelect[Select Course, Topic, Title, Price]
    FormSelect --> PickFile[Select PDF Document]
    PickFile --> ClientValidation[Check File Size < 25MB and .pdf extension]
    ClientValidation --> PostFile[Send to Upload API Route]
    PostFile --> ServerValidation[Magic-byte inspection + Double extension reject]
    ServerValidation --> Storage[Store in /storage with random UUID name]
    Storage --> StatusQuarantine[Status: QUARANTINED]
    StatusQuarantine --> ScannerHook[Malware Scan Interface Execution]
    ScannerHook -- Infected --> RejectFile[Mark INFECTED -> Quarantine Vault]
    ScannerHook -- Clean --> GeneratePreview[Generate Watermarked 1-Page Preview]
    GeneratePreview --> ModeratorQueue[Status: PENDING_REVIEW]
    ModeratorQueue --> ModApproval{Moderator Passes?}
    ModApproval -- Reject --> StatusRejected[Status: REJECTED with reason]
    ModApproval -- Approve --> StatusPublished[Status: PUBLISHED in Library]
```

### Flow 8: Authorized Direct Messaging

```mermaid
flowchart TD
    Interaction([Accepted Help / Booked Session]) --> InitChat[System opens Conversation with Participants]
    InitChat --> SendMsg[Student sends message content]
    SendMsg --> PolicyCheck{User authorized in this conversation?}
    PolicyCheck -- No --> Deny[403 Forbidden - No message recorded]
    PolicyCheck -- Yes --> Sanitize[Zod text validation + Strip XSS]
    Sanitize --> SaveMsg[Store Message in DB]
    SaveMsg --> Deliver[Deliver to Counterparty]
```

### Flow 9: Reporting & Content Moderation

```mermaid
flowchart TD
    Content([User / Resource / Message]) --> ClickFlag[Click 'Report' Button]
    ClickFlag --> SelectReason[Select Reason: Inaccurate, Scammed, Harassment, Plagiarism]
    SelectReason --> SubmitReport[Create Report Record]
    SubmitReport --> AdminAlert[Enters Admin Moderation Queue]
    AdminAlert --> ModReview[Moderator inspects reported item & history]
    ModReview --> ModAction{Resolution Decision}
    ModAction -- Dismiss --> MarkDismissed[Status: DISMISSED]
    ModAction -- Valid Violation --> EnforcePolicy[Take Action: Remove Resource / Ban Account]
    EnforcePolicy --> LogAudit[Tamper-Evident Audit Log Entry Created]
```

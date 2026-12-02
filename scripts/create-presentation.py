from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "LearnLoop-Presentation-Updated.pptx"
SCREENSHOTS = ROOT / "docs" / "submission" / "evidence" / "screenshots"

PAPER = "FAF7F2"
PAPER_2 = "F3EEE4"
INK = "16140F"
MUTED = "6B655A"
LINE = "E6E0D5"
ACCENT = "FF6B35"
WASH = "FFE3D6"
DANGER = "C2372B"
WHITE = "FFFFFF"
HEAD = "Fraunces"
BODY = "Instrument Sans"


def color(hex_value):
    return RGBColor.from_string(hex_value)


prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
prs.core_properties.title = "LearnLoop | Trusted learning across campuses"
prs.core_properties.subject = "Product, use cases, architecture, and security evidence"
prs.core_properties.author = "LearnLoop"


def add_bg(slide, fill=PAPER):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = color(fill)
    shape.line.fill.background()
    slide.shapes._spTree.remove(shape._element)
    slide.shapes._spTree.insert(2, shape._element)


def text(slide, value, x, y, w, h, size=18, font=BODY, fill=INK,
         bold=False, align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP,
         margin=0, italic=False):
    shape = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    frame = shape.text_frame
    frame.clear()
    frame.word_wrap = True
    frame.margin_left = Inches(margin)
    frame.margin_right = Inches(margin)
    frame.margin_top = Inches(margin)
    frame.margin_bottom = Inches(margin)
    frame.vertical_anchor = valign
    for index, line_value in enumerate(value.split("\n")):
        paragraph = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
        paragraph.alignment = align
        paragraph.space_after = Pt(3)
        run = paragraph.add_run()
        run.text = line_value
        run.font.name = font
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.italic = italic
        run.font.color.rgb = color(fill)
    return shape


def rect(slide, x, y, w, h, fill=None, stroke=LINE, width=1):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h)
    )
    if fill:
        shape.fill.solid()
        shape.fill.fore_color.rgb = color(fill)
    else:
        shape.fill.background()
    shape.line.color.rgb = color(stroke)
    shape.line.width = Pt(width)
    return shape


def rule(slide, x1, y1, x2, y2, stroke=LINE, width=1.1):
    shape = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2)
    )
    shape.line.color.rgb = color(stroke)
    shape.line.width = Pt(width)
    return shape


def header(slide, kicker, title_value, subtitle=None, number=None):
    text(slide, kicker.upper(), 0.72, 0.34, 8.5, 0.28, 10, BODY, ACCENT, True)
    text(slide, title_value, 0.72, 0.73, 11.9, 0.62, 30, HEAD, INK)
    if subtitle:
        text(slide, subtitle, 0.74, 1.43, 11.8, 0.38, 14, BODY, MUTED)
    rule(slide, 0.72, 1.95, 12.62, 1.95)
    footer(slide, number)


def footer(slide, number=None):
    rule(slide, 0.72, 7.08, 12.62, 7.08)
    text(slide, "LEARNLOOP  /  PROJECT PRESENTATION", 0.74, 7.14, 6, 0.18,
         8, BODY, MUTED, True)
    if number is not None:
        text(slide, f"{number:02d}", 12.0, 7.12, 0.6, 0.2,
             9, BODY, MUTED, True, PP_ALIGN.RIGHT)


def new_slide(kicker, title_value, subtitle=None):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    add_bg(slide)
    header(slide, kicker, title_value, subtitle, len(prs.slides))
    return slide


def label(slide, value, x, y, w=2.3):
    text(slide, value.upper(), x, y, w, 0.24, 9, BODY, MUTED, True)


def bullet_list(slide, items, x, y, w, size=17, gap=0.56, accent=True):
    for index, item in enumerate(items):
        yy = y + index * gap
        if accent:
            rect(slide, x, yy + 0.08, 0.08, 0.08, ACCENT, ACCENT, 0)
        text(slide, item, x + 0.24, yy, w - 0.24, gap - 0.05,
             size, BODY, INK)


def tag(slide, value, x, y, w, fill=WASH, fg=INK):
    rect(slide, x, y, w, 0.32, fill, fill, 0)
    text(slide, value, x + 0.08, y + 0.055, w - 0.16, 0.2,
         9, BODY, fg, True, PP_ALIGN.CENTER)


# 01 — Cover
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, PAPER_2)
text(slide, "LEARNLOOP", 0.82, 0.55, 4.2, 0.42, 16, BODY, INK, True)
text(slide, "PROJECT PRESENTATION  /  DECEMBER 2026", 0.84, 1.46, 5.2, 0.26,
     10, BODY, ACCENT, True)
text(slide, "Good learning\ntravels.", 0.8, 2.0, 7.2, 2.05,
     48, HEAD, INK)
rect(slide, 0.84, 4.52, 4.45, 0.14, WASH, WASH, 0)
text(slide, "A trusted learning layer across campuses", 0.84, 4.86,
     6.4, 0.48, 21, BODY, MUTED)
text(slide, "Find notes. Ask a peer. Share what you know.", 0.84, 5.55,
     6.6, 0.35, 15, BODY, INK)
rule(slide, 8.1, 1.05, 8.1, 6.42, LINE, 1.2)
for yy, title_value, sub in [
    (1.45, "ASK", "Get unstuck with peers"),
    (2.78, "LEARN", "Find notes across campuses"),
    (4.11, "SHARE", "Contribute trusted resources"),
    (5.44, "TEACH", "Build reputation through help"),
]:
    rect(slide, 7.94, yy + 0.03, 0.32, 0.32, ACCENT, ACCENT, 0)
    text(slide, title_value, 8.55, yy, 3.6, 0.34, 18, HEAD, INK)
    text(slide, sub, 8.55, yy + 0.39, 3.9, 0.32, 13, BODY, MUTED)
rule(slide, 0.82, 7.08, 12.55, 7.08)
text(slide, "LEARNLOOP  /  TRUSTED CAMPUS LEARNING", 0.84, 7.15,
     6.4, 0.17, 8, BODY, MUTED, True)
text(slide, "01", 12.0, 7.13, 0.5, 0.2, 9, BODY, MUTED, True, PP_ALIGN.RIGHT)

# 02 — Problem
slide = new_slide("01 / The need", "Good study help is already out there.",
                  "It is just scattered, hard to trust, and often limited to one campus.")
columns = [
    (0.82, "LOST IN CHATS", "Useful notes disappear in WhatsApp and Facebook history."),
    (4.92, "CAMPUS SILOS", "A strong resource at NUST may never reach a FAST student."),
    (9.02, "LOW TRUST", "Screenshots, anonymous files and no review trail invite scams."),
]
for x, heading, body in columns:
    label(slide, heading, x, 2.42, 3.3)
    rule(slide, x, 2.81, x + 3.3, 2.81, ACCENT, 2)
    text(slide, body, x, 3.04, 3.35, 1.1, 20, HEAD, INK)
text(slide, "The gap is not another content feed. It is a trusted path from asking to helping.",
     0.82, 5.45, 11.0, 0.65, 20, BODY, MUTED)

# 03 — Concept
slide = new_slide("02 / The idea", "One student identity. A loop of shared learning.",
                  "LearnLoop brings discovery, peer help and contribution into one accountable community.")
loop = [
    (0.95, "ASK", "Post a question\nor request"),
    (4.02, "LEARN", "Find a note, tutor\nor useful answer"),
    (7.12, "SHARE", "Upload a resource\nor explain a concept"),
    (10.12, "TEACH", "Help a peer and\nearn trust"),
]
for index, (x, title_value, sub) in enumerate(loop):
    rect(slide, x, 3.0, 2.05, 1.12, PAPER_2, LINE, 1)
    text(slide, title_value, x + 0.18, 3.2, 1.7, 0.34, 21, HEAD, INK)
    text(slide, sub, x + 0.18, 3.62, 1.72, 0.48, 12, BODY, MUTED)
    if index < len(loop) - 1:
        rule(slide, x + 2.05, 3.55, loop[index + 1][0], 3.55, ACCENT, 2)
text(slide, "One account can learn and contribute; there are no separate buyer and seller identities.",
     0.95, 5.25, 10.9, 0.55, 17, BODY, MUTED)

# 04 — Users
slide = new_slide("03 / Who it serves", "Designed around real student jobs.",
                  "Three roles, one shared campus network.")
users = [
    (0.9, "AYESHA", "FAST · 3rd year", "Needs a clear Trees / Graphs summary before an exam."),
    (4.95, "ALI", "NUST · senior", "Wants to tutor Python and build trust beyond his own circle."),
    (9.0, "MODERATOR", "Trust & safety", "Needs to review reports, student verification and risky uploads."),
]
for x, name, meta, need in users:
    label(slide, meta, x, 2.44, 3.4)
    text(slide, name, x, 2.93, 3.2, 0.42, 22, HEAD, INK)
    rule(slide, x, 3.48, x + 3.28, 3.48)
    text(slide, need, x, 3.78, 3.3, 1.25, 17, BODY, MUTED)
tag(slide, "STUDENT APP", 0.9, 5.68, 1.58)
tag(slide, "SEPARATE ADMIN APP", 2.68, 5.68, 2.12, PAPER_2, MUTED)
text(slide, "Moderation is a dedicated workflow, not an admin link hidden in the student experience.",
     5.08, 5.67, 6.8, 0.48, 14, BODY, MUTED)

# 05 — Use cases
slide = new_slide("04 / Core use cases", "Four useful journeys, end to end.",
                  "The MVP connects finding help with safe sharing and follow-through.")
journeys = [
    (0.9, "01", "FIND NOTES", "Search by course, topic, university and resource type; preview, save or get."),
    (3.98, "02", "ASK FOR HELP", "Post a request, receive responses, accept one and continue in a private thread."),
    (7.06, "03", "FIND A TUTOR", "Explore profiles, request a session, track its state and review after completion."),
    (10.14, "04", "SHARE SAFELY", "Upload a PDF, pass validation and quarantine, then enter moderator review."),
]
for x, num, title_value, body in journeys:
    text(slide, num, x, 2.52, 0.55, 0.36, 18, HEAD, ACCENT, True)
    text(slide, title_value, x, 3.07, 2.65, 0.34, 13, BODY, INK, True)
    rule(slide, x, 3.48, x + 2.65, 3.48)
    text(slide, body, x, 3.76, 2.65, 1.45, 15, BODY, MUTED)
text(slide, "Help lifecycle: Open  →  Responses  →  Accepted  →  Completed  →  Closed",
     0.92, 5.92, 11.0, 0.34, 15, BODY, INK, True)

# 06 — Product UI screenshot
slide = new_slide("05 / Product experience", "A focused discovery surface, built for scanning.",
                  "Explore keeps notes, tutors and skills in one searchable place.")
search_image = SCREENSHOTS / "03-resource-search.png"
if search_image.exists():
    slide.shapes.add_picture(str(search_image), Inches(0.82), Inches(2.28), width=Inches(5.05))
else:
    rect(slide, 0.82, 2.28, 5.05, 3.88, PAPER_2, LINE)
    text(slide, "Explore · Notes · Tutors · Skills", 1.2, 3.4, 4.4, 0.5,
         19, HEAD, INK)
label(slide, "WHAT STUDENTS CAN DO", 6.3, 2.35, 5.2)
bullet_list(slide, [
    "Search ‘DSA NUST’ or ‘OS notes’",
    "Switch between Notes, Tutors and Skills",
    "Compare material across universities",
    "See origin metadata before opening an item",
], 6.3, 2.82, 5.75, 15, 0.62)
text(slide, "Interface capture: baseline screenshot in a loading-skeleton state; not live search results.",
     0.84, 6.42, 11.4, 0.24, 10, BODY, MUTED, italic=True)

# 07 — Architecture
slide = new_slide("06 / How it is built", "A shared core, two deliberately separate apps.",
                  "Student and moderation experiences share domain logic without sharing the same trust boundary.")
rect(slide, 0.92, 2.45, 3.45, 1.05, PAPER_2, LINE)
text(slide, "STUDENT WEB", 1.18, 2.66, 2.9, 0.3, 17, HEAD, INK)
text(slide, "Next.js · port 3000", 1.18, 3.04, 2.9, 0.24, 11, BODY, MUTED)
rect(slide, 0.92, 4.12, 3.45, 1.05, PAPER_2, LINE)
text(slide, "ADMIN / MODERATION", 1.18, 4.33, 2.9, 0.3, 17, HEAD, INK)
text(slide, "Next.js · port 3001 · TOTP", 1.18, 4.71, 2.9, 0.24, 11, BODY, MUTED)
rect(slide, 5.25, 3.15, 3.0, 1.12, WASH, ACCENT, 1.2)
text(slide, "PACKAGES / CORE", 5.52, 3.39, 2.5, 0.3, 16, HEAD, INK)
text(slide, "Auth · policy · validation\nstorage · audit · ledger", 5.52, 3.79,
     2.55, 0.48, 11, BODY, MUTED)
rect(slide, 9.2, 2.45, 3.0, 1.05, PAPER_2, LINE)
text(slide, "POSTGRESQL", 9.48, 2.66, 2.4, 0.3, 16, HEAD, INK)
text(slide, "Prisma · Neon in current setup", 9.48, 3.04, 2.55, 0.24, 10, BODY, MUTED)
rect(slide, 9.2, 4.12, 3.0, 1.05, PAPER_2, LINE)
text(slide, "PRIVATE FILES", 9.48, 4.33, 2.4, 0.3, 16, HEAD, INK)
text(slide, "Local storage · outside web root", 9.48, 4.71, 2.6, 0.24, 10, BODY, MUTED)
rule(slide, 4.37, 2.98, 5.25, 3.55, ACCENT, 1.7)
rule(slide, 4.37, 4.65, 5.25, 3.86, ACCENT, 1.7)
rule(slide, 8.25, 3.48, 9.2, 2.98, ACCENT, 1.7)
rule(slide, 8.25, 3.92, 9.2, 4.65, ACCENT, 1.7)
text(slide, "TypeScript · Zod · PostgreSQL / Prisma · pnpm workspaces · Vitest · Playwright",
     1.0, 5.82, 11.0, 0.32, 13, BODY, MUTED)

# 08 — Security controls
slide = new_slide("07 / Security by design", "Defense is placed at every boundary.",
                  "The project tracks 32 security requirements from threat to code path, test path and status.")
layers = [
    (2.18, "IDENTITY", "Argon2id passwords · OTP · opaque DB sessions; token hash stored, not raw token"),
    (2.98, "LOGIN / LOGOUT", "Login rotates session; logout and logout-all revoke DB sessions; HttpOnly + Secure cookies"),
    (3.78, "AUTHORIZATION", "Student / moderator / admin roles · deny by default · object-level access policies"),
    (4.58, "INPUT / DATA", "Strict Zod validation · parameterized Prisma · XSS-safe React output + nonce CSP"),
    (5.38, "FILES", "PDF type / magic-byte checks · private UUID storage · quarantine · signed access"),
]
for y, heading, details in layers:
    rect(slide, 0.96, y, 2.38, 0.58, ACCENT if heading == "AUTHORIZATION" else PAPER_2,
        ACCENT if heading == "AUTHORIZATION" else LINE, 1)
    text(slide, heading, 1.12, y + 0.17, 2.05, 0.24, 10, BODY,
        WHITE if heading == "AUTHORIZATION" else INK, True)
    rule(slide, 3.34, y + 0.29, 3.82, y + 0.29, ACCENT, 1.7)
    text(slide, details, 4.05, y + 0.07, 7.65, 0.47, 13, BODY, INK)
text(slide, "Admin uses a separate app / cookie and TOTP. End-to-end logout and session-reuse checks still need live browser evidence.",
    4.05, 6.24, 7.8, 0.45, 12, BODY, MUTED)

# 09 — Upload lifecycle
slide = new_slide("08 / Safer file sharing", "An upload is untrusted until it earns its way through.",
                  "Validation, private storage, scanning and moderation form a visible trust pipeline.")
steps = [
    (0.86, "01", "VALIDATE", "PDF allowlist\nMIME + magic bytes\nsize + active content"),
    (3.32, "02", "QUARANTINE", "Random UUID key\noutside public web\nnot downloadable"),
    (5.78, "03", "SCAN", "Scanner interface\nfail closed on outage\nClamAV live unverified"),
    (8.24, "04", "MODERATE", "Admin review\nclean scan required\nrecord decision"),
    (10.7, "05", "DELIVER", "Short-lived signed link\nrecheck entitlement\nat download time"),
]
for idx, (x, num, name, details) in enumerate(steps):
    text(slide, num, x, 2.55, 0.48, 0.28, 12, BODY, ACCENT, True)
    text(slide, name, x, 3.0, 2.12, 0.33, 14, BODY, INK, True)
    rule(slide, x, 3.43, x + 2.05, 3.43)
    text(slide, details, x, 3.68, 2.05, 1.1, 13, BODY, MUTED)
    if idx < len(steps) - 1:
        rule(slide, x + 2.05, 3.26, steps[idx + 1][0], 3.26, ACCENT, 1.8)
text(slide, "Paid previews are not complete: watermark and page-limiting remain partially implemented.",
     0.88, 5.75, 11.2, 0.4, 14, BODY, DANGER, True)

# 10 — Trust & transactions
slide = new_slide("09 / Accountability", "Trust should survive the handoff.",
                  "Help, tutoring, sandbox transactions and reviews use explicit state—not informal screenshots.")
label(slide, "HELP + TUTORING", 0.95, 2.45, 3.5)
text(slide, "Request → response → acceptance\n→ completion → eligible review", 0.95, 2.88,
     4.9, 0.95, 20, HEAD, INK)
text(slide, "Private threads are restricted to participants. Tutor sessions track status; reviews follow completed interactions.",
     0.95, 4.05, 4.9, 0.9, 14, BODY, MUTED)
rule(slide, 6.4, 2.46, 6.4, 5.55)
label(slide, "SIMULATED COMMERCE", 7.05, 2.45, 3.6)
text(slide, "Server-priced\nIdempotent\nStateful ledger", 7.05, 2.88, 4.0, 1.55,
     23, HEAD, INK)
text(slide, "Payments are a sandbox, not a real payment gateway. Ledger database-level immutability still needs completion.",
     7.05, 4.75, 4.95, 0.8, 14, BODY, MUTED)

# 11 — WSES
slide = new_slide("10 / Security measurement", "80 / 100, with the unfinished work in view.",
                  "Weighted Security Evaluation Score (WSES) is calculated from all 32 tracked requirements.")
text(slide, "80", 1.0, 2.42, 2.4, 1.1, 62, HEAD, INK)
text(slide, "/ 100", 3.34, 3.04, 1.35, 0.42, 20, BODY, MUTED)
rule(slide, 1.04, 3.88, 5.14, 3.88, LINE, 8)
rule(slide, 1.04, 3.88, 4.33, 3.88, ACCENT, 8)
text(slide, "Weighted completion, not a claim that the system is fully secure.",
     1.05, 4.25, 4.1, 0.66, 15, BODY, MUTED)
label(slide, "REQUIREMENT STATUS", 6.15, 2.39, 3.8)
status_rows = [
    ("Verified", "10", ACCENT),
    ("Implemented", "3", INK),
    ("Partially implemented", "1", MUTED),
    ("Planned", "18", DANGER),
]
for idx, (status, count, swatch) in enumerate(status_rows):
    y = 2.87 + idx * 0.58
    rect(slide, 6.17, y + 0.05, 0.14, 0.14, swatch, swatch, 0)
    text(slide, status, 6.48, y, 3.8, 0.28, 15, BODY, INK)
    text(slide, count, 10.8, y - 0.02, 0.7, 0.3, 17, HEAD, INK, True, PP_ALIGN.RIGHT)
    rule(slide, 6.17, y + 0.4, 11.55, y + 0.4)
text(slide, "Top-ranked: Database 100% · Web security 100% · Authorization 84% · Authentication 80% · Storage 80%",
     1.02, 5.75, 11.25, 0.48, 13, BODY, MUTED)

# 12 — Security test results
slide = new_slide("11 / Security testing", "Attempt the boundary. Confirm the denial.",
                  "Expected versus actual results from the recorded automated security checks.")
text(slide, "TEST CASE", 0.96, 2.18, 2.0, 0.25, 10, BODY, MUTED, True)
text(slide, "EXPECTED", 3.08, 2.18, 2.0, 0.25, 10, BODY, MUTED, True)
text(slide, "ACTUAL RESULT / EVIDENCE LEVEL", 5.62, 2.18, 5.6, 0.25, 10, BODY, MUTED, True)
rule(slide, 0.95, 2.52, 12.35, 2.52, ACCENT, 1.7)
test_rows = [
    ("Anonymous access\nto a draft resource",
     "No resource data; return 404 / not found.",
     "PASS: policy tests return null / 404 for anonymous access. Live HTTP / Neon recheck remains pending."),
    ("Different student\nopens another user's draft",
     "Deny access; do not reveal whether the draft exists.",
     "PASS: non-owner policy test returns null / 404; owner and moderator paths are allowed. Live DB route check pending."),
    ("Student role calls\nan admin action",
     "Reject with 401 / 403; make no privileged change.",
     "PASS: admin-session / review tests deny student or unenrolled sessions. Full browser admin-login flow remains unverified."),
    ("Malicious input: SQL,\nXSS or disguised PDF",
     "No SQL execution or script execution; reject unsafe file before storage.",
     "PASS: Prisma construction, XSS and PDF attack tests. SQL test uses mocked Prisma; PostgreSQL execution was not tested."),
]
for idx, (case, expected, actual) in enumerate(test_rows):
    y = 2.7 + idx * 0.86
    if idx % 2 == 0:
        rect(slide, 0.95, y - 0.05, 11.4, 0.78, PAPER_2, PAPER_2, 0)
    text(slide, case, 1.05, y + 0.05, 1.9, 0.58, 11, BODY, INK, True)
    text(slide, expected, 3.08, y + 0.03, 2.28, 0.64, 11, BODY, INK)
    text(slide, actual, 5.62, y + 0.03, 6.5, 0.65, 11, BODY, INK)
text(slide, "These are automated/unit or mocked-route results, not a claim that every attack was run live in a browser.",
     0.97, 6.25, 11.3, 0.35, 11, BODY, DANGER, True)

# 13 — Weaknesses and retesting
slide = new_slide("12 / Weaknesses and retesting", "Find the weakness. Fix the cause. Attack it again.",
                  "Four hardening changes with recorded outcomes; integration-level limits stay visible.")
text(slide, "WEAKNESS / RISK", 0.98, 2.18, 2.65, 0.25, 10, BODY, MUTED, True)
text(slide, "CORRECTIVE MEASURE", 3.8, 2.18, 3.55, 0.25, 10, BODY, MUTED, True)
text(slide, "RETEST RESULT", 7.55, 2.18, 4.2, 0.25, 10, BODY, MUTED, True)
rule(slide, 0.96, 2.52, 12.35, 2.52, ACCENT, 1.7)
fix_rows = [
    ("CSRF used origin-prefix matching; deceptive hosts could pass.",
     "Parse URL and compare exact origins; reject malformed headers.",
     "PASS: missing, malformed and prefix-sharing origins rejected in header tests."),
    ("Draft-resource IDs could expose another student's content.",
     "Central deny-by-default resource policy; hide unpublished items as 404.",
     "PASS: anonymous / non-owner policy tests return null; live Neon route check pending."),
    ("Uploads could be disguised or contain unsafe PDF features.",
     "Allowlist extension + MIME + magic bytes; size / active-content checks; quarantine.",
     "PASS: malicious PDF cases rejected before storage; live ClamAV not verified."),
    ("SQLi / stored XSS needed explicit regression evidence.",
     "Parameterized Prisma filters; React text escaping and nonce-based CSP.",
     "PASS: Prisma query-construction and XSS tests; no live PostgreSQL injection run."),
]
for idx, (weakness, fix, result) in enumerate(fix_rows):
    y = 2.7 + idx * 0.81
    if idx % 2 == 0:
        rect(slide, 0.95, y - 0.05, 11.4, 0.74, PAPER_2, PAPER_2, 0)
    text(slide, weakness, 1.05, y + 0.01, 2.45, 0.62, 10, BODY, INK)
    text(slide, fix, 3.8, y + 0.01, 3.35, 0.62, 10, BODY, INK)
    text(slide, result, 7.55, y + 0.01, 4.52, 0.62, 10, BODY, INK)
text(slide, "Evidence: docs/security/security-changelog.md · docs/security/manual-test-log.md · docs/final-activity-8.md",
     0.98, 6.15, 11.3, 0.3, 10, BODY, MUTED)

# 14 — Remaining gaps
slide = new_slide("13 / Remaining security work", "A passing retest is not the same as complete coverage.",
                  "Open risks recorded in the project evidence; do not present these as resolved.")
gaps = [
    ("PAID PREVIEWS", "Watermark + page-limited generation and attack test incomplete."),
    ("LIVE AUTHORIZATION", "Browser / Neon checks for logout reuse, IDOR and cross-role admin access pending."),
    ("MALWARE SCANNER", "Fail-closed hook tested with mocks; live ClamAV protocol is unverified."),
    ("TRUST + LEDGER", "Review anomaly detection and database-level append-only enforcement remain planned."),
    ("DEPENDENCIES", "Submission notes report 49 audit vulnerabilities; remediation is pending."),
]
for idx, (heading, details) in enumerate(gaps):
    y = 2.34 + idx * 0.75
    text(slide, heading, 0.98, y, 2.58, 0.28, 11, BODY, DANGER, True)
    text(slide, details, 3.72, y - 0.02, 8.1, 0.42, 15, BODY, INK)
    rule(slide, 0.98, y + 0.49, 12.0, y + 0.49)

# 14 — Demo plan
slide = new_slide("13 / Suggested live demo", "Show one student journey, then test its boundaries.",
                  "A short demo that proves the core loop and makes security observable.")
demo_steps = [
    ("01", "DISCOVER", "Search ‘DSA NUST’; open a resource and show origin metadata."),
    ("02", "CONTRIBUTE", "Show upload validation and the quarantine / review path."),
    ("03", "GET HELP", "Create a help request, accept a response and open the private thread."),
    ("04", "MODERATE", "Switch to the separate admin app; review a report or verification."),
    ("05", "ATTACK", "Show a denied draft-resource request and the CSRF security test."),
]
for idx, (num, heading, detail) in enumerate(demo_steps):
    y = 2.34 + idx * 0.78
    text(slide, num, 1.0, y, 0.48, 0.3, 14, BODY, ACCENT, True)
    text(slide, heading, 1.78, y, 1.55, 0.3, 13, BODY, INK, True)
    text(slide, detail, 3.65, y - 0.01, 7.8, 0.42, 14, BODY, MUTED)
    if idx < len(demo_steps) - 1:
        rule(slide, 1.22, y + 0.35, 1.22, y + 0.75, ACCENT, 1.5)

# 15 — Closing / sources
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide, PAPER_2)
text(slide, "LEARNLOOP  /  TRUSTED CAMPUS LEARNING", 0.82, 0.55,
     6.2, 0.28, 10, BODY, ACCENT, True)
text(slide, "Ask. Learn.\nShare. Teach.", 0.8, 1.55, 6.3, 1.85,
     42, HEAD, INK)
rect(slide, 0.85, 3.72, 4.4, 0.14, WASH, WASH, 0)
text(slide, "Questions?", 0.85, 4.12, 4.0, 0.58, 27, HEAD, INK)
text(slide, "Evidence map", 7.55, 1.62, 3.3, 0.4, 20, HEAD, INK)
sources = [
    "docs/architecture.md",
    "docs/security/requirements-traceability.md",
    "docs/security/manual-test-log.md",
    "docs/development-activity-5-wses.md",
    "docs/final-activity-8.md",
]
for idx, source in enumerate(sources):
    text(slide, source, 7.57, 2.27 + idx * 0.47, 4.9, 0.27,
         12, BODY, MUTED)
text(slide, "Latest test and audit figures are transcribed from repository evidence; rerun before presenting as current.",
     7.57, 5.05, 4.7, 0.62, 11, BODY, DANGER)
rule(slide, 0.82, 7.08, 12.55, 7.08)
text(slide, "LEARNLOOP  /  PROJECT PRESENTATION", 0.84, 7.15,
     6.4, 0.17, 8, BODY, MUTED, True)
text(slide, "16", 12.0, 7.13, 0.5, 0.2, 9, BODY, MUTED, True, PP_ALIGN.RIGHT)


prs.save(OUT)
print(f"Created {OUT} ({len(prs.slides)} slides)")
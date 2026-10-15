import Link from 'next/link';
import { HighlightWord, PencilLink, VerifiedStamp } from '@/components/ui';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'LearnLoop · Verified Student Study Network',
  description:
    'One student community connecting learners, tutors and academic resources across Pakistan. Find DSA notes, a Python tutor, or ask for help — all verified.',
};

// University Loop Diagram — hand-drawn SVG connecting universities in a loop
function UniversityLoopDiagram() {
  const universities = [
    { name: 'FAST', x: 48, y: 32 },
    { name: 'NUST', x: 200, y: 14 },
    { name: 'GIKI', x: 340, y: 38 },
    { name: 'COMSATS', x: 440, y: 18 },
    { name: 'LUMS', x: 560, y: 40 },
    { name: 'UET', x: 670, y: 16 },
  ];

  return (
    <div
      className="relative w-full overflow-hidden"
      aria-label="University loop diagram"
      role="img"
    >
      <svg
        viewBox="0 0 740 100"
        className="w-full"
        fill="none"
        aria-hidden="true"
        style={{ minHeight: '80px' }}
      >
        {/* The hand-drawn loop connecting all universities */}
        <path
          d="M 48,52 C 80,20 140,70 200,38 C 250,12 290,65 340,58 C 380,50 410,22 440,38
             C 470,52 510,70 560,62 C 610,54 640,20 670,36 C 700,52 720,44 720,44"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          className="loop-line"
          style={{
            strokeDasharray: '900',
            strokeDashoffset: '900',
            animation: 'loop-draw 2s var(--ease-out) 0.5s forwards',
          }}
        />

        {/* University name labels */}
        {universities.map((u) => (
          <text
            key={u.name}
            x={u.x}
            y={u.y}
            fontFamily="var(--font-sans)"
            fontSize="11"
            fontWeight="600"
            fill="var(--muted)"
            textAnchor="middle"
          >
            {u.name}
          </text>
        ))}

        {/* Small dots at each university node */}
        {universities.map((u) => (
          <circle
            key={`dot-${u.name}`}
            cx={u.x}
            cy={u.y + 8}
            r="3"
            fill="var(--accent)"
            className="loop-line"
            style={{
              opacity: 0,
              animation: `loop-draw 0.3s ease-out ${0.5 + universities.indexOf(u) * 0.25}s forwards`,
            }}
          />
        ))}

        <style>{`
          @keyframes loop-draw { to { stroke-dashoffset: 0; opacity: 1; } }
          @media (prefers-reduced-motion: reduce) {
            .loop-line { animation: none !important; stroke-dashoffset: 0 !important; opacity: 1 !important; }
          }
        `}</style>
      </svg>
    </div>
  );
}

// What can you do — asymmetric list with tiny doodles
const ACTIONS = [
  {
    id: 'notes',
    label: 'Find notes',
    example: 'Data Structures complete summary · NUST · CS · Sem 3',
    href: '/explore?tab=notes',
    // Inline SVG doodle — a page with lines
    doodle: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="5" y="3" width="18" height="22" rx="2" stroke="var(--muted)" strokeWidth="1.5" />
        <line
          x1="9"
          y1="9"
          x2="19"
          y2="9"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="9"
          y1="13"
          x2="19"
          y2="13"
          stroke="var(--muted)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="9"
          y1="17"
          x2="15"
          y2="17"
          stroke="var(--muted)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'tutor',
    label: 'Find a tutor',
    example: 'Ali, NUST CS senior · Python & DSA · Rs. 1,500/hr',
    href: '/explore?tab=tutors',
    doodle: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="10" r="5" stroke="var(--muted)" strokeWidth="1.5" />
        <path
          d="M 5,24 C 5,18 23,18 23,24"
          stroke="var(--muted)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M 18,8 L 22,6 L 21,10"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: 'help',
    label: 'Ask for help',
    example: '"Red-Black tree rotation failing, exam tomorrow"',
    href: '/help',
    doodle: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M 4,6 L 24,6 C 25,6 25,7 25,8 L 25,17 C 25,18 24,19 23,19 L 10,19 L 5,24 L 5,19 L 5,8 C 5,7 4,6 4,6 Z"
          stroke="var(--muted)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M 14,9 C 14,9 12,10 12,12 C 12,13.5 14,14 14,14 M 14,16.5 L 14,17"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'share',
    label: 'Share what you know',
    example: 'Upload your OS notes or offer a DSA tutoring slot',
    href: '/library?tab=shared',
    doodle: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path d="M 14,4 L 14,18" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
        <path
          d="M 9,9 L 14,4 L 19,9"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 6,20 L 6,23 L 22,23 L 22,20"
          stroke="var(--muted)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
] as const;

// How it works steps
const STEPS = [
  { label: 'Ask', desc: 'Post a question or describe what you need.' },
  { label: 'Learn', desc: 'Discover vetted notes and verified tutors.' },
  { label: 'Share', desc: 'Upload your summaries and earn from your work.' },
  { label: 'Teach', desc: 'Offer live sessions and build a real track record.' },
];

// Trust statements
const TRUST = [
  'Every account is verified by university email or student ID.',
  'All uploaded files are malware-scanned and moderator-reviewed before publication.',
  'Reviews are only allowed after a real, completed session — no fake ratings.',
];

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-paper">
      {/* ——— Navigation ——— */}
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b border-line">
        <nav
          className="max-w-content mx-auto px-4 h-14 flex items-center justify-between"
          aria-label="Primary navigation"
        >
          <Link href="/" className="font-serif font-bold text-xl text-ink tracking-tight">
            LearnLoop
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost text-sm px-4 min-h-[38px]">
              Log in
            </Link>
            <Link href="/signup" className="btn-primary text-sm px-5 min-h-[38px]">
              Sign up free
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* ——— Hero Section ——— */}
        <section
          className="paper-texture relative px-4 pt-12 pb-10 md:pt-20 md:pb-16"
          aria-labelledby="hero-headline"
        >
          {/* Subtle vignette over the texture */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: 'radial-gradient(ellipse at center, transparent 40%, var(--paper) 100%)',
            }}
          />

          <div className="relative max-w-content mx-auto text-left">
            <h1
              id="hero-headline"
              className="font-serif font-bold leading-tight text-ink"
              style={{ fontSize: 'var(--text-4xl)' }}
            >
              Learn from anywhere. <HighlightWord>Share</HighlightWord> what you know.
            </h1>

            <p
              className="mt-4 text-muted max-w-prose leading-relaxed"
              style={{ fontSize: 'var(--text-lg)' }}
            >
              One student community connecting learners, tutors and academic resources across
              Pakistan.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/explore"
                className="btn-primary"
                aria-label="Explore LearnLoop resources and tutors"
              >
                Explore LearnLoop
              </Link>
              <Link
                href="/signup"
                className="btn-secondary"
                aria-label="Sign up and start learning"
              >
                Start learning
              </Link>
            </div>
          </div>
        </section>

        {/* ——— University Loop Diagram ——— */}
        <section className="px-4 py-8 border-t border-line" aria-labelledby="universities-heading">
          <div className="max-w-wide mx-auto">
            <p
              id="universities-heading"
              className="text-xs text-muted mb-4 uppercase tracking-wider font-semibold"
            >
              Students from across Pakistan
            </p>
            <UniversityLoopDiagram />
            <p className="text-xs text-muted mt-2">
              FAST, NUST, GIKI, COMSATS, LUMS, UET Lahore, IBA, ITU — one loop.
            </p>
          </div>
        </section>

        {/* ——— What Can You Do ——— */}
        <section className="px-4 py-10 border-t border-line" aria-labelledby="features-heading">
          <div className="max-w-content mx-auto">
            <h2
              id="features-heading"
              className="font-serif font-bold text-ink mb-6"
              style={{ fontSize: 'var(--text-2xl)' }}
            >
              What can you do?
            </h2>
            <div className="space-y-0">
              {ACTIONS.map((action, i) => (
                <Link
                  key={action.id}
                  href={action.href}
                  className="flex items-start gap-4 py-4 border-b border-line group no-underline"
                  style={{
                    // Asymmetric indent — every other row is slightly indented
                    paddingLeft: i % 2 === 1 ? 'var(--space-4)' : '0',
                  }}
                  aria-label={`${action.label}: ${action.example}`}
                >
                  <span className="shrink-0 mt-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
                    {action.doodle}
                  </span>
                  <div className="flex-1 min-w-0">
                    <span
                      className="font-semibold text-ink group-hover:text-accent transition-colors"
                      style={{ fontSize: 'var(--text-base)' }}
                    >
                      {action.label}
                    </span>
                    <p className="text-xs text-muted mt-0.5 leading-relaxed italic">
                      {action.example}
                    </p>
                  </div>
                  <span
                    className="text-muted text-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ——— How It Works (Ask → Learn → Share → Teach) ——— */}
        <section
          className="px-4 py-10 border-t border-line bg-paper-2"
          aria-labelledby="how-heading"
        >
          <div className="max-w-content mx-auto">
            <h2
              id="how-heading"
              className="font-serif font-bold text-ink mb-8"
              style={{ fontSize: 'var(--text-2xl)' }}
            >
              How it works
            </h2>

            {/* Mobile: stacked list. Desktop: horizontal with loop line */}
            <div className="space-y-6 md:space-y-0 md:flex md:items-start md:gap-0">
              {STEPS.map((step, i) => (
                <div key={step.label} className="md:flex md:items-start md:gap-0 flex-1">
                  <div className="flex md:flex-col items-start gap-4 md:gap-2">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-full border-2 border-ink flex items-center justify-center font-bold text-sm shrink-0"
                        aria-hidden="true"
                      >
                        {i + 1}
                      </span>
                      <span
                        className="font-serif font-bold text-ink"
                        style={{ fontSize: 'var(--text-xl)' }}
                      >
                        {step.label}
                      </span>
                    </div>
                    <p className="text-sm text-muted leading-relaxed md:ml-11">{step.desc}</p>
                  </div>
                  {/* Connector between steps — desktop only */}
                  {i < STEPS.length - 1 && (
                    <div
                      className="hidden md:flex items-center mt-3.5 mx-2 flex-shrink-0 w-12"
                      aria-hidden="true"
                    >
                      <svg
                        width="48"
                        height="24"
                        viewBox="0 0 48 24"
                        fill="none"
                        className="loop-line"
                      >
                        <path
                          d="M 2,12 C 12,4 28,18 46,12"
                          stroke="var(--accent)"
                          strokeWidth="2"
                          strokeLinecap="round"
                          fill="none"
                          style={{
                            strokeDasharray: 60,
                            strokeDashoffset: 60,
                            animation: `loop-draw 0.8s ease-out ${0.5 + i * 0.3}s forwards`,
                          }}
                        />
                        <path
                          d="M 42,9 L 46,12 L 42,15"
                          stroke="var(--accent)"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <style>{`@keyframes loop-draw { to { stroke-dashoffset: 0; } } @media (prefers-reduced-motion: reduce) { .loop-line path { animation: none !important; stroke-dashoffset: 0 !important; } }`}</style>
                      </svg>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ——— Trust Section ——— */}
        <section className="px-4 py-10 border-t border-line" aria-labelledby="trust-heading">
          <div className="max-w-content mx-auto">
            <div className="flex flex-col md:flex-row md:items-start gap-6">
              <div className="shrink-0">
                <VerifiedStamp size="md" />
              </div>
              <div className="flex-1">
                <h2
                  id="trust-heading"
                  className="font-serif font-bold text-ink mb-4"
                  style={{ fontSize: 'var(--text-2xl)' }}
                >
                  Built on accountability.
                </h2>
                <ul className="space-y-3" role="list">
                  {TRUST.map((statement) => (
                    <li
                      key={statement}
                      className="flex items-start gap-3 text-sm text-muted leading-relaxed"
                    >
                      <span className="mt-0.5 shrink-0 text-ink font-bold">✓</span>
                      {statement}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ——— Final CTA ——— */}
        <section
          className="px-4 py-12 border-t border-line text-left"
          aria-labelledby="cta-heading"
        >
          <div className="max-w-content mx-auto">
            <h2
              id="cta-heading"
              className="font-serif font-bold text-ink mb-2"
              style={{ fontSize: 'var(--text-3xl)' }}
            >
              Exam in two days?
            </h2>
            <p className="text-muted mb-6 max-w-xs leading-relaxed">
              Find verified notes from your university or ask for help right now.
            </p>
            <Link href="/explore" className="btn-primary">
              Find what you need
            </Link>
          </div>
        </section>
      </main>

      {/* ——— Footer ——— */}
      <footer className="border-t border-line px-4 py-6 mt-auto" role="contentinfo">
        <div className="max-w-content mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <span className="font-serif font-bold text-ink">LearnLoop</span>
          <nav className="flex flex-wrap gap-4 text-sm" aria-label="Footer navigation">
            <PencilLink href="/explore" className="text-muted hover:text-ink">
              Explore
            </PencilLink>
            <PencilLink href="/help" className="text-muted hover:text-ink">
              Help Board
            </PencilLink>
            <PencilLink href="/login" className="text-muted hover:text-ink">
              Log in
            </PencilLink>
            <PencilLink href="/signup" className="text-muted hover:text-ink">
              Sign up
            </PencilLink>
          </nav>
          <p className="text-xs text-muted">For students, by students.</p>
        </div>
      </footer>
    </div>
  );
}

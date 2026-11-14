'use client';

import { notFound } from 'next/navigation';
import {
  Button,
  Input,
  Textarea,
  SegmentedTabs,
  Chip,
  Avatar,
  UniversityBadge,
  VerifiedStamp,
  Rating,
  ResourceRow,
  TutorRow,
  HelpRequestRow,
  ResourceRowSkeleton,
  TutorRowSkeleton,
  LoopLine,
  StepLoop,
  HighlightWord,
  EmptyState,
} from '@/components/ui';

export default function DesignPage() {
  // Guard: dev only
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return (
    <div className="min-h-screen bg-paper">
      <div className="max-w-wide mx-auto px-4 py-12 space-y-16">
        {/* Header */}
        <div>
          <h1 className="font-serif text-ink" style={{ fontSize: 'var(--text-4xl)' }}>
            LearnLoop Design System
          </h1>
          <p className="text-muted mt-2 text-sm">Dev only · All tokens, components and UX states</p>
        </div>

        {/* ——— Color Tokens ——— */}
        <section aria-labelledby="colors-heading">
          <h2
            id="colors-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Color Tokens
          </h2>
          <div className="flex flex-wrap gap-3">
            {[
              { name: 'paper', hex: '#FAF7F2', var: '--paper' },
              { name: 'paper-2', hex: '#F3EEE4', var: '--paper-2' },
              { name: 'ink', hex: '#16140F', var: '--ink' },
              { name: 'muted', hex: '#6B655A', var: '--muted' },
              { name: 'line', hex: '#E6E0D5', var: '--line' },
              { name: 'accent', hex: '#FF6B35', var: '--accent' },
              { name: 'accent-wash', hex: '#FFE3D6', var: '--accent-wash' },
              { name: 'danger', hex: '#C2372B', var: '--danger' },
            ].map((c) => (
              <div key={c.name} className="flex flex-col gap-1.5">
                <div
                  className="w-16 h-16 border border-line"
                  style={{ backgroundColor: `var(${c.var})`, borderRadius: 'var(--radius)' }}
                  aria-label={`Color: ${c.name}, ${c.hex}`}
                />
                <span className="text-xs font-semibold text-ink">{c.name}</span>
                <span className="text-xs text-muted">{c.hex}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ——— Type Scale ——— */}
        <section aria-labelledby="type-heading">
          <h2
            id="type-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Type Scale
          </h2>
          <div className="space-y-3 border border-line rounded p-4 bg-paper-2">
            {[
              { label: '5xl / Hero', size: 'var(--text-5xl)', family: 'serif' },
              { label: '4xl / H1', size: 'var(--text-4xl)', family: 'serif' },
              { label: '3xl / H2', size: 'var(--text-3xl)', family: 'serif' },
              { label: '2xl / H3', size: 'var(--text-2xl)', family: 'serif' },
              { label: 'xl / H4', size: 'var(--text-xl)', family: 'sans' },
              { label: 'lg / Lead', size: 'var(--text-lg)', family: 'sans' },
              { label: 'base / Body', size: 'var(--text-base)', family: 'sans' },
              { label: 'sm / UI', size: 'var(--text-sm)', family: 'sans' },
              { label: 'xs / Caption', size: 'var(--text-xs)', family: 'sans' },
            ].map((t) => (
              <div key={t.label} className="flex items-baseline gap-4 border-b border-line pb-2">
                <span className="text-xs text-muted w-28 shrink-0">{t.label}</span>
                <span
                  style={{
                    fontSize: t.size,
                    fontFamily: t.family === 'serif' ? 'var(--font-serif)' : 'var(--font-sans)',
                  }}
                  className="text-ink"
                >
                  The quick brown fox
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ——— Buttons ——— */}
        <section aria-labelledby="buttons-heading">
          <h2
            id="buttons-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Buttons
          </h2>
          <div className="flex flex-wrap gap-3 items-center">
            <Button variant="primary" id="btn-primary-demo">
              Primary
            </Button>
            <Button variant="secondary" id="btn-secondary-demo">
              Secondary
            </Button>
            <Button variant="ghost" id="btn-ghost-demo">
              Ghost
            </Button>
            <Button variant="destructive" id="btn-destructive-demo">
              Destructive
            </Button>
            <Button variant="primary" isLoading id="btn-loading-demo">
              Loading
            </Button>
            <Button variant="primary" disabled id="btn-disabled-demo">
              Disabled
            </Button>
          </div>
        </section>

        {/* ——— Inputs ——— */}
        <section aria-labelledby="inputs-heading">
          <h2
            id="inputs-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Inputs
          </h2>
          <div className="grid md:grid-cols-2 gap-6 max-w-content">
            <Input label="Email address" placeholder="ayesha@nu.edu.pk" id="design-email" />
            <Input
              label="Email (error state)"
              error="That email is already in use."
              placeholder="ali@nust.edu.pk"
              id="design-email-error"
            />
            <Input
              label="With hint"
              hint="We'll use this to verify your university."
              placeholder="Student ID"
              id="design-with-hint"
            />
            <Textarea
              label="Describe your request"
              placeholder="I need help with red-black tree insertion…"
              id="design-textarea"
            />
          </div>
        </section>

        {/* ——— Chips & Badges ——— */}
        <section aria-labelledby="chips-heading">
          <h2
            id="chips-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Chips & Badges
          </h2>
          <div className="flex flex-wrap gap-3 items-center">
            <Chip>Default</Chip>
            <Chip variant="accent">Accent</Chip>
            <Chip variant="danger">Danger</Chip>
            <Chip>Open</Chip>
            <Chip variant="accent">Has responses</Chip>
            <Chip variant="accent">In progress</Chip>
            <Chip>Completed</Chip>
            <UniversityBadge university="NUST" program="CS" semester={3} />
            <UniversityBadge university="FAST-NUCES" program="EE" semester={5} />
          </div>
          <div className="mt-4 flex gap-4 items-center">
            <Avatar name="Ayesha Tariq" size="sm" />
            <Avatar name="Ali Hassan" size="md" />
            <Avatar name="Moderator Admin" size="lg" />
            <VerifiedStamp size="sm" />
            <VerifiedStamp size="md" />
            <Rating value={4.8} count={23} />
            <Rating value={3.2} />
          </div>
        </section>

        {/* ——— Segmented Tabs ——— */}
        <section aria-labelledby="tabs-heading">
          <h2
            id="tabs-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Segmented Tabs
          </h2>
          <SegmentedTabs
            tabs={[
              { id: 'notes', label: 'Notes' },
              { id: 'tutors', label: 'Tutors' },
              { id: 'skills', label: 'Skills' },
            ]}
            activeId="notes"
          />
        </section>

        {/* ——— Resource Rows ——— */}
        <section aria-labelledby="rows-heading">
          <h2
            id="rows-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Resource / Tutor / Help Rows
          </h2>
          <div className="border border-line rounded">
            <ResourceRow
              title="Operating Systems — Complete Lecture Notes"
              description="All 18 weeks covered. Includes process scheduling, deadlocks and memory management."
              university="NUST"
              program="CS"
              semester={5}
              priceMinor={0}
            />
            <ResourceRow
              title="Data Structures & Algorithms — Summary with solved examples"
              university="FAST-NUCES"
              program="CS"
              semester={3}
              priceMinor={20000}
            />
            <TutorRow
              name="Ali Hassan"
              headline="NUST CS senior · 3 years tutoring experience"
              university="NUST"
              subjects={['Python', 'Data Structures', 'Algorithms']}
              hourlyRateMinor={150000}
              rating={4.8}
              reviewCount={23}
              isVerified
            />
            <HelpRequestRow
              title="Red-Black tree rotation implementation failing in C++"
              course="Data Structures"
              university="FAST-NUCES"
              status="HAS_RESPONSES"
              responseCount={3}
            />
            <HelpRequestRow
              title="Deadlock avoidance algorithms — Banker's algorithm question"
              course="Operating Systems"
              university="NUST"
              status="OPEN"
              responseCount={0}
            />
          </div>
        </section>

        {/* ——— Skeletons ——— */}
        <section aria-labelledby="skeleton-heading">
          <h2
            id="skeleton-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Skeleton Loaders
          </h2>
          <div className="border border-line rounded">
            <ResourceRowSkeleton />
            <ResourceRowSkeleton />
            <TutorRowSkeleton />
          </div>
        </section>

        {/* ——— The Loop SVG ——— */}
        <section aria-labelledby="loop-heading">
          <h2
            id="loop-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            The Loop
          </h2>
          <div className="space-y-6">
            <div>
              <p className="text-sm text-muted mb-2">Connector (draws on load)</p>
              <LoopLine variant="connector" width={320} height={40} color="var(--accent)" />
            </div>
            <div>
              <p className="text-sm text-muted mb-2">Progress (50%)</p>
              <LoopLine
                variant="progress"
                progress={0.5}
                width={320}
                height={32}
                color="var(--accent)"
              />
            </div>
            <div>
              <p className="text-sm text-muted mb-2">Doodle variant</p>
              <LoopLine variant="doodle" width={240} height={60} color="var(--muted)" />
            </div>
            <div>
              <p className="text-sm text-muted mb-2">Step progress indicator</p>
              <StepLoop steps={['Info', 'Upload', 'Pricing', 'Publish']} currentStep={2} />
            </div>
          </div>
        </section>

        {/* ——— Highlighted Word ——— */}
        <section aria-labelledby="highlight-heading">
          <h2
            id="highlight-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Highlight + Pencil Link
          </h2>
          <p
            className="text-ink"
            style={{ fontSize: 'var(--text-3xl)', fontFamily: 'var(--font-serif)' }}
          >
            Learn from anywhere. <HighlightWord>Share</HighlightWord> what you know.
          </p>
        </section>

        {/* ——— Empty States ——— */}
        <section aria-labelledby="empty-heading">
          <h2
            id="empty-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            Empty States (6 variants)
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {(['library', 'search', 'messages', 'help', 'forbidden', 'error'] as const).map((v) => (
              <div key={v} className="border border-line rounded bg-paper-2">
                <p className="text-xs text-muted px-4 pt-3 uppercase tracking-wider font-semibold">
                  {v}
                </p>
                <EmptyState
                  variant={v}
                  action={
                    <Button variant="secondary" size="sm">
                      {v === 'error' ? 'Try again' : 'Do something'}
                    </Button>
                  }
                />
              </div>
            ))}
          </div>
        </section>

        {/* ——— UX Lifecycle States ——— */}
        <section aria-labelledby="lifecycle-heading">
          <h2
            id="lifecycle-heading"
            className="font-serif text-ink mb-4"
            style={{ fontSize: 'var(--text-2xl)' }}
          >
            UX Lifecycle States
          </h2>
          <div className="flex flex-wrap gap-3">
            {['Open', 'Has responses', 'Accepted / In progress', 'Completed', 'Closed'].map((s) => (
              <Chip
                key={s}
                variant={s.startsWith('Has') || s.startsWith('Acc') ? 'accent' : 'default'}
              >
                {s}
              </Chip>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Chip variant="accent">Payment processing</Chip>
            <Chip>Payment success</Chip>
            <Chip variant="danger">Payment failed</Chip>
            <Chip>Report submitted</Chip>
          </div>
        </section>
      </div>
    </div>
  );
}

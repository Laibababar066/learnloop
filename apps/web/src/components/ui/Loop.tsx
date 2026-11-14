import * as React from 'react';

/**
 * LoopLine — The signature SVG element of LearnLoop.
 *
 * A single continuous hand-drawn wobbly SVG line that:
 * 1. "connector" — connects sections on the landing page
 * 2. "progress"  — fills segment by segment as a step indicator
 * 3. "doodle"    — forms inline empty state drawings
 *
 * Animation: stroke-dasharray fill via CSS custom properties.
 * All paths use irregular Bezier curves for a hand-drawn feel.
 * Paused automatically by prefers-reduced-motion.
 */

interface LoopLineProps {
  variant?: 'connector' | 'progress' | 'doodle';
  progress?: number; // 0-1 for progress variant
  width?: number;
  height?: number;
  color?: string;
  className?: string;
  'aria-hidden'?: boolean;
}

export function LoopLine({
  variant = 'connector',
  progress = 1,
  width = 240,
  height = 48,
  color = 'var(--line)',
  className = '',
  'aria-hidden': ariaHidden = true,
}: LoopLineProps) {
  // Hand-drawn irregular connector path
  const connectorPath = `M 8,${height / 2 + 3}
    C 30,${height / 2 - 8} 60,${height / 2 + 10} 90,${height / 2 - 4}
    C 120,${height / 2 - 14} 150,${height / 2 + 8} 180,${height / 2 - 2}
    C 210,${height / 2 - 10} 230,${height / 2 + 6} ${width - 8},${height / 2}`;

  // Progress path — a simpler wobbly horizontal with dash fill
  const progressPath = `M 8,${height / 2}
    C 40,${height / 2 - 6} 80,${height / 2 + 5} 120,${height / 2 - 3}
    C 160,${height / 2 - 8} 200,${height / 2 + 4} ${width - 8},${height / 2}`;

  // Doodle path — a small looping accent
  const doodlePath = `M 12,${height - 8}
    C 24,8 48,${height - 12} 60,${height / 2}
    C 72,12 96,${height - 8} 108,${height / 2 - 4}
    C 120,${height / 3} 140,${height - 6} ${width - 12},${height / 2}`;

  const path = { connector: connectorPath, progress: progressPath, doodle: doodlePath }[variant];

  // Approximate total path length (used for dasharray)
  // We use a generous upper bound; actual trimming is done via dashoffset
  const totalLength = width * 1.2;
  const filledLength = totalLength * Math.min(1, Math.max(0, progress));

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden={ariaHidden}
      className={`loop-line ${className}`}
      role={ariaHidden ? undefined : 'img'}
    >
      {/* Background (undrawn portion) */}
      {variant === 'progress' && (
        <path
          d={path}
          stroke="var(--line)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
      {/* Drawn portion */}
      <path
        d={path}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={`${variant === 'progress' ? filledLength : totalLength} ${totalLength}`}
        strokeDashoffset="0"
        style={
          variant !== 'progress'
            ? {
                strokeDasharray: `${totalLength}`,
                strokeDashoffset: `${totalLength}`,
                animation: 'loop-draw 1.2s var(--ease-out) 0.3s forwards',
              }
            : undefined
        }
      />
      <style>{`
        @keyframes loop-draw {
          to { stroke-dashoffset: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .loop-line path {
            animation: none !important;
            stroke-dashoffset: 0 !important;
          }
        }
      `}</style>
    </svg>
  );
}

/**
 * StepLoop — progress indicator used in onboarding / upload / help flows.
 * Shows N steps with the wobbly line filling between them.
 */
interface StepLoopProps {
  steps: string[];
  currentStep: number; // 1-based
  className?: string;
}

export function StepLoop({ steps, currentStep, className = '' }: StepLoopProps) {
  return (
    <div
      className={`flex items-center gap-0 ${className}`}
      role="progressbar"
      aria-valuenow={currentStep}
      aria-valuemin={1}
      aria-valuemax={steps.length}
      aria-label={`Step ${currentStep} of ${steps.length}: ${steps[currentStep - 1]}`}
    >
      {steps.map((step, i) => {
        const stepNum = i + 1;
        const isDone = stepNum < currentStep;
        const isCurrent = stepNum === currentStep;

        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center gap-1">
              <span
                className={`
                  w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold
                  transition-colors duration-200
                  ${isDone ? 'bg-ink border-ink text-paper' : isCurrent ? 'border-accent text-accent' : 'border-line text-muted'}
                `}
              >
                {isDone ? (
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none" aria-hidden="true">
                    <path
                      d="M1 4l3 3 5-6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  stepNum
                )}
              </span>
              <span className={`text-xs ${isCurrent ? 'text-ink font-semibold' : 'text-muted'}`}>
                {step}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="flex-1 mx-1 -mt-4">
                <LoopLine
                  variant="progress"
                  progress={isDone ? 1 : 0}
                  width={64}
                  height={20}
                  color={isDone ? 'var(--accent)' : 'var(--line)'}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/**
 * HighlightWord — draws a rough-edged highlighter swipe behind a word.
 */
interface HighlightWordProps {
  children: React.ReactNode;
  className?: string;
}

export function HighlightWord({ children, className = '' }: HighlightWordProps) {
  return <span className={`highlight-word ${className}`}>{children}</span>;
}

/**
 * PencilLink — an anchor tag with a pencil underline that draws on hover.
 */
interface PencilLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  children: React.ReactNode;
}

export function PencilLink({ children, className = '', ...props }: PencilLinkProps) {
  return (
    <a className={`pencil-link ${className}`} {...props}>
      {children}
    </a>
  );
}

// ============================================================
// EMPTY STATE DRAWINGS
// Each uses the same LoopLine stroke style with a one-line caption.
// ============================================================

const EMPTY_STATES = {
  library: {
    caption: 'Your library is empty. Good notes are waiting somewhere.',
    path: 'M 20,50 C 40,20 80,60 120,35 C 160,10 200,55 240,40 M 60,65 C 80,45 100,70 140,60',
  },
  search: {
    caption: 'No results. Try "OS notes" or "DSA NUST".',
    path: 'M 30,40 C 60,20 90,55 120,30 C 150,5 180,50 210,35 M 80,60 C 100,40 140,65 180,50',
  },
  messages: {
    caption: 'No messages yet. Accept a help request to start chatting.',
    path: 'M 20,45 C 50,25 90,55 130,35 C 170,15 200,50 230,40 M 70,60 C 100,45 130,65 160,55',
  },
  help: {
    caption: 'No help requests here. Be the first to ask.',
    path: 'M 25,50 C 55,30 85,60 115,40 C 145,20 175,55 205,42 M 65,65 C 95,50 125,70 155,58',
  },
  forbidden: {
    caption: "This page isn't for you. Nothing to see here.",
    path: 'M 20,40 C 60,20 100,55 140,35 C 180,15 210,50 240,38 M 40,60 C 80,44 120,65 160,52',
  },
  error: {
    caption: 'Something went wrong. Refresh? (It usually works.)',
    path: 'M 20,50 C 50,25 90,60 130,38 C 170,16 200,55 230,42 M 60,68 C 90,50 130,72 170,60',
  },
} as const;

type EmptyStateVariant = keyof typeof EMPTY_STATES;

interface EmptyStateProps {
  variant: EmptyStateVariant;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ variant, action, className = '' }: EmptyStateProps) {
  const { caption, path } = EMPTY_STATES[variant];

  return (
    <div className={`flex flex-col items-center gap-4 py-12 text-center ${className}`}>
      <svg
        width="260"
        height="80"
        viewBox="0 0 260 80"
        fill="none"
        aria-hidden="true"
        className="loop-line opacity-60"
      >
        <path
          d={path}
          stroke="var(--line)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            strokeDasharray: '400',
            strokeDashoffset: '400',
            animation: 'loop-draw 1.4s var(--ease-out) 0.2s forwards',
          }}
        />
        <style>{`
          @keyframes loop-draw { to { stroke-dashoffset: 0; } }
          @media (prefers-reduced-motion: reduce) {
            .loop-line path { animation: none !important; stroke-dashoffset: 0 !important; }
          }
        `}</style>
      </svg>
      <p className="text-sm text-muted max-w-xs leading-relaxed">{caption}</p>
      {action && <div>{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We encountered an error loading this content.',
  onRetry,
  className = '',
}: ErrorStateProps) {
  return (
    <div className={`flex flex-col items-center gap-3 py-10 text-center ${className}`} role="alert">
      <div className="w-12 h-12 rounded-full bg-accent-wash text-danger flex items-center justify-center font-bold text-lg border border-danger">
        !
      </div>
      <h3 className="font-serif font-bold text-ink text-lg">{title}</h3>
      <p className="text-xs text-muted max-w-xs">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary text-xs min-h-[36px] mt-2">
          Try again
        </button>
      )}
    </div>
  );
}

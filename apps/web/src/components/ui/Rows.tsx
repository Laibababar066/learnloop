import * as React from 'react';
import { UniversityBadge, Rating } from './Identity';
import { Chip } from './Tabs';
import { ArrowRight } from 'lucide-react';

interface ResourceRowProps {
  title: string;
  description?: string;
  university: string;
  program?: string;
  semester?: number;
  topic?: string;
  priceMinor: number;
  href?: string;
  className?: string;
}

function formatPrice(minor: number): string {
  if (minor === 0) return 'Free';
  return `Rs. ${(minor / 100).toFixed(0)}`;
}

export function ResourceRow({
  title,
  description,
  university,
  program,
  semester,
  topic,
  priceMinor,
  href,
  className = '',
}: ResourceRowProps) {
  const Wrapper = href ? 'a' : 'div';
  return (
    <Wrapper
      href={href}
      className={`ruled-row flex items-start justify-between gap-3 group no-underline block ${className}`}
    >
      <div className="flex-1 min-w-0">
        <UniversityBadge university={university} program={program} semester={semester} />
        <h3 className="text-sm font-semibold text-ink mt-0.5 leading-snug group-hover:text-accent transition-colors">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-muted mt-0.5 line-clamp-2 leading-relaxed">{description}</p>
        )}
        {topic && <span className="text-xs text-muted mt-1 block">{topic}</span>}
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        <Chip variant={priceMinor === 0 ? 'default' : 'accent'}>{formatPrice(priceMinor)}</Chip>
        {href && (
          <ArrowRight
            className="w-3.5 h-3.5 text-muted opacity-0 group-hover:opacity-100 transition-opacity"
            aria-hidden="true"
            strokeWidth={1.5}
          />
        )}
      </div>
    </Wrapper>
  );
}

interface TutorRowProps {
  name: string;
  headline: string;
  university: string;
  subjects: string[];
  hourlyRateMinor: number;
  rating?: number;
  reviewCount?: number;
  isVerified?: boolean;
  href?: string;
  className?: string;
}

export function TutorRow({
  name,
  headline,
  university,
  subjects,
  hourlyRateMinor,
  rating,
  reviewCount,
  isVerified,
  href,
  className = '',
}: TutorRowProps) {
  const Wrapper = href ? 'a' : 'div';
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Wrapper
      href={href}
      className={`ruled-row flex items-start gap-3 group no-underline block ${className}`}
    >
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-ink text-paper text-xs font-semibold shrink-0 mt-0.5"
      >
        {initials}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
            {name}
          </span>
          {isVerified && (
            <span className="text-[10px] uppercase tracking-wider text-accent border border-accent px-1.5 py-px rounded-sm rotate-[-2deg] font-bold">
              Verified
            </span>
          )}
        </div>
        <p className="text-xs text-muted mt-0.5 leading-relaxed">{headline}</p>
        <div className="flex flex-wrap gap-1 mt-1.5">
          <span className="text-xs text-muted">{university}</span>
          <span className="text-xs text-line">·</span>
          {subjects.slice(0, 3).map((s) => (
            <span key={s} className="text-xs text-muted">
              {s}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        <span className="text-xs font-semibold text-ink tabular-nums">
          Rs. {(hourlyRateMinor / 100).toFixed(0)}/hr
        </span>
        {rating !== undefined && <Rating value={rating} count={reviewCount} />}
      </div>
    </Wrapper>
  );
}

interface HelpRequestRowProps {
  title: string;
  course: string;
  university: string;
  status: 'OPEN' | 'HAS_RESPONSES' | 'ACCEPTED' | 'COMPLETED' | 'CLOSED';
  responseCount?: number;
  href?: string;
  className?: string;
}

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Open',
  HAS_RESPONSES: 'Has responses',
  ACCEPTED: 'In progress',
  COMPLETED: 'Completed',
  CLOSED: 'Closed',
};

export function HelpRequestRow({
  title,
  course,
  university,
  status,
  responseCount,
  href,
  className = '',
}: HelpRequestRowProps) {
  const Wrapper = href ? 'a' : 'div';
  const chipVariant = status === 'HAS_RESPONSES' || status === 'ACCEPTED' ? 'accent' : 'default';

  return (
    <Wrapper
      href={href}
      className={`ruled-row flex items-start justify-between gap-3 group no-underline block ${className}`}
    >
      <div className="flex-1 min-w-0">
        <UniversityBadge university={university} />
        <p className="text-xs text-muted">{course}</p>
        <h3 className="text-sm font-semibold text-ink mt-0.5 leading-snug group-hover:text-accent transition-colors">
          {title}
        </h3>
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1">
        <Chip variant={chipVariant}>{STATUS_LABELS[status] ?? status}</Chip>
        {responseCount !== undefined && responseCount > 0 && (
          <span className="text-xs text-muted tabular-nums">
            {responseCount} response{responseCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>
    </Wrapper>
  );
}

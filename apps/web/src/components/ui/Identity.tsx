import * as React from 'react';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return (parts[0]?.[0] ?? '?').toUpperCase();
  return ((parts[0]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')).toUpperCase();
}

export function Avatar({ name, size = 'md', className = '' }: AvatarProps) {
  const sizeClass = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-12 h-12 text-base',
  }[size];

  return (
    <span
      aria-label={name}
      role="img"
      className={`
        inline-flex items-center justify-center rounded-full
        bg-ink text-paper font-semibold font-sans select-none shrink-0
        ${sizeClass} ${className}
      `}
    >
      {getInitials(name)}
    </span>
  );
}

interface UniversityBadgeProps {
  university: string;
  program?: string;
  semester?: number;
  className?: string;
}

export function UniversityBadge({ university, program, semester, className = '' }: UniversityBadgeProps) {
  const parts = [university, program, semester ? `Sem ${semester}` : null].filter(Boolean);
  return (
    <span className={`university-badge ${className}`}>
      {parts.join(' · ')}
    </span>
  );
}

interface VerifiedStampProps {
  className?: string;
  size?: 'sm' | 'md';
}

export function VerifiedStamp({ className = '', size = 'md' }: VerifiedStampProps) {
  const sizeClass = size === 'sm' ? 'w-14 h-14 text-[9px]' : 'w-16 h-16 text-[10px]';
  return (
    <span
      aria-label="Verified student"
      className={`
        inline-flex items-center justify-center rounded-full
        border-2 border-accent text-accent font-bold font-sans
        uppercase tracking-widest text-center leading-tight
        rotate-[-4deg] shrink-0 select-none
        ${sizeClass} ${className}
      `}
      style={{ padding: '4px' }}
    >
      <span className="block">Veri&shy;fied</span>
    </span>
  );
}

interface RatingProps {
  value: number;
  count?: number;
  className?: string;
}

export function Rating({ value, count, className = '' }: RatingProps) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`} aria-label={`Rating: ${value} out of 5`}>
      <span className="font-semibold tabular-nums text-sm text-ink">{value.toFixed(1)}</span>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="var(--accent)" aria-hidden="true">
        <path d="M8 1.5l1.9 3.8 4.2.6-3 2.9.7 4.2L8 11l-3.8 2-.7-4.2L.5 5.9l4.2-.6z" />
      </svg>
      {count !== undefined && (
        <span className="text-xs text-muted tabular-nums">({count})</span>
      )}
    </span>
  );
}

interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
}

import * as React from 'react';

export function Skeleton({ className = '', style }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton block ${className}`}
      style={style}
    />
  );
}

export function ResourceRowSkeleton() {
  return (
    <div className="ruled-row flex items-start justify-between gap-3" aria-busy="true" aria-label="Loading…">
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="h-5 w-10 shrink-0" />
    </div>
  );
}

export function TutorRowSkeleton() {
  return (
    <div className="ruled-row flex items-start gap-3" aria-busy="true" aria-label="Loading…">
      <Skeleton className="w-9 h-9 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-56" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-4 w-16 shrink-0" />
    </div>
  );
}

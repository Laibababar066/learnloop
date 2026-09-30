'use client';

import * as React from 'react';

interface SegmentedTabsProps {
  tabs: { id: string; label: string }[];
  activeId: string;
  onChange?: (id: string) => void;
  className?: string;
}

export function SegmentedTabs({ tabs, activeId, onChange, className = '' }: SegmentedTabsProps) {
  return (
    <div role="tablist" className={`tab-list ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          id={`tab-${tab.id}`}
          aria-selected={tab.id === activeId}
          aria-controls={`panel-${tab.id}`}
          className="tab-item"
          onClick={() => onChange?.(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

interface ChipProps {
  children: React.ReactNode;
  variant?: 'default' | 'accent' | 'danger';
  className?: string;
}

export function Chip({ children, variant = 'default', className = '' }: ChipProps) {
  const variantClass = {
    default: 'chip',
    accent: 'chip chip-accent',
    danger: 'chip chip-danger',
  }[variant];

  return <span className={`${variantClass} ${className}`}>{children}</span>;
}

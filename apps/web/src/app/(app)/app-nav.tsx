'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, LifeBuoy, MessageSquare, User } from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: typeof Home;
  matchPrefix?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/home', icon: Home, matchPrefix: '/home' },
  { label: 'Explore', href: '/explore', icon: Compass, matchPrefix: '/explore' },
  { label: 'Help', href: '/help', icon: LifeBuoy, matchPrefix: '/help' },
  { label: 'Messages', href: '/messages', icon: MessageSquare, matchPrefix: '/messages' },
  { label: 'Profile', href: '/profile', icon: User, matchPrefix: '/profile' },
];

export function AppNav() {
  const pathname = usePathname();

  const isActive = (item: NavItem) => {
    if (item.matchPrefix) {
      return pathname.startsWith(item.matchPrefix);
    }
    return pathname === item.href;
  };

  return (
    <>
      {/* Desktop Top Bar */}
      <header className="hidden md:block sticky top-0 z-40 bg-paper border-b border-line">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            href="/home"
            className="flex items-center gap-2 text-ink font-serif font-bold text-lg tracking-tight no-underline"
          >
            <span>LearnLoop</span>
            <span className="text-xs font-sans font-medium text-accent px-1.5 py-0.5 border border-accent rounded-sm rotate-[-2deg]">
              Beta
            </span>
          </Link>

          <nav className="flex items-center gap-1" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded transition-colors no-underline relative ${
                    active ? 'text-accent font-semibold' : 'text-muted hover:text-ink'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{item.label}</span>
                  {active && (
                    <span
                      className="absolute bottom-[-13px] left-3 right-3 h-[2px] bg-accent"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-paper border-t border-line pb-safe"
        aria-label="Mobile Navigation"
      >
        <div className="flex items-center justify-around h-14 max-w-md mx-auto px-2">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-[11px] font-medium transition-colors no-underline relative ${
                  active ? 'text-accent font-semibold' : 'text-muted hover:text-ink'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="w-5 h-5 mb-0.5" strokeWidth={1.5} />
                <span>{item.label}</span>
                {active && (
                  <span
                    className="absolute top-0 left-3 right-3 h-[2px] bg-accent"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

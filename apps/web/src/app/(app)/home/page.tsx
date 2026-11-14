'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/auth-context';
import { ResourceRow, HelpRequestRow, ResourceRowSkeleton, EmptyState } from '@/components/ui';

interface RecommendedResource {
  id: string;
  title: string;
  description?: string;
  topic?: string;
  semester?: number;
  priceMinor: number;
  ownerName: string;
  ownerVerificationStatus: string;
  courseName: string;
  courseCode: string;
  universityShortName: string;
}

interface OpenHelpRequest {
  id: string;
  title: string;
  status: 'OPEN' | 'HAS_RESPONSES' | 'ACCEPTED' | 'COMPLETED' | 'CLOSED';
  courseName: string;
  universityShortName: string;
  responseCount: number;
  createdAt: string;
}

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomePage() {
  const { user } = useAuth();
  const [greetingTime, setGreetingTime] = useState('Good evening');
  const [recommended, setRecommended] = useState<RecommendedResource[]>([]);
  const [helpRequests, setHelpRequests] = useState<OpenHelpRequest[]>([]);
  const [isLoadingRecommended, setIsLoadingRecommended] = useState(true);
  const [isLoadingHelp, setIsLoadingHelp] = useState(true);

  useEffect(() => {
    setGreetingTime(getTimeOfDayGreeting());
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const [recRes, helpRes] = await Promise.all([
          fetch('/api/home/recommended'),
          fetch('/api/home/help-requests'),
        ]);

        if (recRes.ok && isMounted) {
          const recData = await recRes.json();
          setRecommended(recData.items || []);
        }
        if (helpRes.ok && isMounted) {
          const helpData = await helpRes.json();
          setHelpRequests(helpData.items || []);
        }
      } catch (err) {
        console.error('Failed to load home data', err);
      } finally {
        if (isMounted) {
          setIsLoadingRecommended(false);
          setIsLoadingHelp(false);
        }
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const firstName = user?.fullName ? user.fullName.split(' ')[0] : '';
  const greeting = firstName ? `${greetingTime}, ${firstName}` : greetingTime;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-10 space-y-8">
      {/* 1. Header & Greeting */}
      <div>
        <h1 className="font-serif text-2xl md:text-3xl font-bold text-ink tracking-tight">
          {greeting}
        </h1>
        <div className="mt-1">
          <span className="text-xs font-serif italic text-muted block">Kya chahiye aaj?</span>
          <p className="text-sm text-ink font-medium">What do you need today?</p>
        </div>
      </div>

      {/* 2. Four Big Action Cards (2x2 grid on mobile, asymmetric hand-drawn doodles) */}
      <section aria-label="Quick Actions">
        <div className="grid grid-cols-2 gap-3">
          {/* Action 1: Find Notes */}
          <Link
            href="/explore?tab=notes"
            className="p-4 bg-paper-2 border border-line rounded-lg hover:border-ink transition-colors flex flex-col justify-between min-h-[120px] group no-underline"
          >
            <div className="flex justify-between items-start">
              <span className="text-xs uppercase tracking-wider text-muted font-mono font-semibold">
                01
              </span>
              {/* Note Doodle: folded corner paper drawing */}
              <svg
                width="42"
                height="34"
                viewBox="0 0 42 34"
                fill="none"
                aria-hidden="true"
                className="text-line group-hover:text-accent transition-colors"
              >
                <path
                  d="M6 4 C14 3 24 5 32 4 C34 4 36 6 36 9 C35 16 36 22 35 29 C27 30 18 28 8 30 C6 30 5 28 5 25 C6 18 5 11 6 4 Z"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M11 11 H28"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <path
                  d="M11 17 H24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <path
                  d="M11 23 H19"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div>
              <h2 className="font-sans font-bold text-sm text-ink group-hover:text-accent transition-colors">
                Find notes
              </h2>
              <p className="text-xs text-muted mt-0.5">Verified course materials</p>
            </div>
          </Link>

          {/* Action 2: Find a Tutor */}
          <Link
            href="/explore?tab=tutors"
            className="p-4 bg-paper-2 border border-line rounded-lg hover:border-ink transition-colors flex flex-col justify-between min-h-[120px] group no-underline"
          >
            <div className="flex justify-between items-start">
              <span className="text-xs uppercase tracking-wider text-muted font-mono font-semibold">
                02
              </span>
              {/* Tutor Doodle: dialogue loop doodle */}
              <svg
                width="48"
                height="32"
                viewBox="0 0 48 32"
                fill="none"
                aria-hidden="true"
                className="text-line group-hover:text-accent transition-colors"
              >
                <path
                  d="M8 8 C14 3 32 4 40 10 C46 15 44 24 37 27 C30 30 19 28 14 26 L8 30 L9 22 C4 18 4 12 8 8 Z"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="20" cy="16" r="1.5" fill="currentColor" />
                <circle cx="28" cy="16" r="1.5" fill="currentColor" />
              </svg>
            </div>
            <div>
              <h2 className="font-sans font-bold text-sm text-ink group-hover:text-accent transition-colors">
                Find a tutor
              </h2>
              <p className="text-xs text-muted mt-0.5">Seniors who ace it</p>
            </div>
          </Link>

          {/* Action 3: Ask for Help */}
          <Link
            href="/help"
            className="p-4 bg-paper-2 border border-line rounded-lg hover:border-ink transition-colors flex flex-col justify-between min-h-[120px] group no-underline"
          >
            <div className="flex justify-between items-start">
              <span className="text-xs uppercase tracking-wider text-muted font-mono font-semibold">
                03
              </span>
              {/* Help Doodle: wobbly question loop */}
              <svg
                width="34"
                height="36"
                viewBox="0 0 34 36"
                fill="none"
                aria-hidden="true"
                className="text-line group-hover:text-accent transition-colors"
              >
                <path
                  d="M10 12 C10 6 22 5 24 11 C26 16 17 19 17 24"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
                <circle cx="17" cy="30" r="1.5" fill="currentColor" />
              </svg>
            </div>
            <div>
              <h2 className="font-sans font-bold text-sm text-ink group-hover:text-accent transition-colors">
                Ask for help
              </h2>
              <p className="text-xs text-muted mt-0.5">Post an exam question</p>
            </div>
          </Link>

          {/* Action 4: Explore Skills */}
          <Link
            href="/explore?tab=skills"
            className="p-4 bg-paper-2 border border-line rounded-lg hover:border-ink transition-colors flex flex-col justify-between min-h-[120px] group no-underline"
          >
            <div className="flex justify-between items-start">
              <span className="text-xs uppercase tracking-wider text-muted font-mono font-semibold">
                04
              </span>
              {/* Skills Doodle: spark / compass doodle */}
              <svg
                width="38"
                height="36"
                viewBox="0 0 38 36"
                fill="none"
                aria-hidden="true"
                className="text-line group-hover:text-accent transition-colors"
              >
                <path
                  d="M19 4 L22 14 L32 17 L22 20 L19 30 L16 20 L6 17 L16 14 Z"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <h2 className="font-sans font-bold text-sm text-ink group-hover:text-accent transition-colors">
                Explore skills
              </h2>
              <p className="text-xs text-muted mt-0.5">DSA, Web, AI & more</p>
            </div>
          </Link>
        </div>
      </section>

      {/* 3. Recommended for You (max 3 items, cross-university) */}
      <section aria-labelledby="recommended-heading" className="space-y-3">
        <div className="flex items-baseline justify-between border-b border-line pb-2">
          <h2 id="recommended-heading" className="font-serif text-lg font-bold text-ink">
            Recommended for you
          </h2>
          <Link
            href="/explore?tab=notes"
            className="text-xs text-muted hover:text-accent font-medium no-underline"
          >
            View all &rarr;
          </Link>
        </div>

        {isLoadingRecommended ? (
          <div className="space-y-2">
            <ResourceRowSkeleton />
            <ResourceRowSkeleton />
            <ResourceRowSkeleton />
          </div>
        ) : recommended.length > 0 ? (
          <div className="space-y-1">
            {recommended.map((res) => (
              <ResourceRow
                key={res.id}
                title={res.title}
                description={res.description}
                university={res.universityShortName}
                program={res.courseCode}
                semester={res.semester}
                topic={res.topic}
                priceMinor={res.priceMinor}
                href={`/resources/${res.id}`}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            variant="search"
            action={
              <Link
                href="/explore?tab=notes"
                className="btn-secondary text-xs no-underline inline-block"
              >
                Start exploring
              </Link>
            }
          />
        )}
      </section>

      {/* 4. Students need help with (max 3 open help requests) */}
      <section aria-labelledby="help-heading" className="space-y-3">
        <div className="flex items-baseline justify-between border-b border-line pb-2">
          <h2 id="help-heading" className="font-serif text-lg font-bold text-ink">
            Students need help with
          </h2>
          <Link
            href="/help"
            className="text-xs text-muted hover:text-accent font-medium no-underline"
          >
            All requests &rarr;
          </Link>
        </div>

        {isLoadingHelp ? (
          <div className="space-y-2">
            <ResourceRowSkeleton />
            <ResourceRowSkeleton />
          </div>
        ) : helpRequests.length > 0 ? (
          <div className="space-y-1">
            {helpRequests.map((hr) => (
              <HelpRequestRow
                key={hr.id}
                title={hr.title}
                course={hr.courseName}
                university={hr.universityShortName}
                status={hr.status}
                responseCount={hr.responseCount}
                href={`/help`}
              />
            ))}
          </div>
        ) : (
          <EmptyState variant="help" />
        )}
      </section>
    </div>
  );
}

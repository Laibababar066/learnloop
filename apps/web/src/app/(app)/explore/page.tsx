'use client';

import { useState, useEffect, Suspense, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  SearchInput,
  SegmentedTabs,
  ResourceRow,
  TutorRow,
  ResourceRowSkeleton,
  TutorRowSkeleton,
  EmptyState,
} from '@/components/ui';

const EXPLORE_TABS = [
  { id: 'notes', label: 'Notes' },
  { id: 'tutors', label: 'Tutors' },
  { id: 'skills', label: 'Skills' },
];

const SUGGESTIONS = [
  { label: 'DSA NUST', query: 'DSA NUST', tab: 'notes' },
  { label: 'OS notes', query: 'OS notes', tab: 'notes' },
  { label: 'python help', query: 'python', tab: 'tutors' },
  { label: 'FAST Database', query: 'Database FAST', tab: 'notes' },
];

const SKILL_CATEGORIES = [
  { name: 'Data Structures & Algorithms', query: 'Data Structures' },
  { name: 'Operating Systems', query: 'Operating Systems' },
  { name: 'Database Systems', query: 'Database' },
  { name: 'Computer Networks', query: 'Networks' },
  { name: 'Object Oriented Programming', query: 'OOP' },
  { name: 'Machine Learning & AI', query: 'Machine Learning' },
  { name: 'Web Engineering', query: 'Web' },
  { name: 'Discrete Mathematics', query: 'Discrete' },
  { name: 'Linear Algebra', query: 'Linear Algebra' },
  { name: 'Computer Architecture', query: 'Computer Architecture' },
];

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'notes';

  const [activeTab, setActiveTab] = useState(
    ['notes', 'tutors', 'skills'].includes(initialTab) ? initialTab : 'notes',
  );
  const [query, setQuery] = useState('');
  const [typeaheadSuggestions, setTypeaheadSuggestions] = useState<string[]>([]);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [notesData, setNotesData] = useState<any[]>([]);
  const [tutorsData, setTutorsData] = useState<any[]>([]);
  const [isLoadingContent, setIsLoadingContent] = useState(true);
  const [contentError, setContentError] = useState('');

  // Sync state when tab changes
  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    router.replace(`/explore?tab=${tabId}`, { scroll: false });
  };

  const handleSearchSubmit = (searchVal: string) => {
    const trimmed = searchVal.trim();
    if (!trimmed) return;
    router.push(`/explore/search?q=${encodeURIComponent(trimmed)}&tab=${activeTab}`);
  };

  // Live typeahead query
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setTypeaheadSuggestions([]);
      return;
    }

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    debounceTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggestions?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setTypeaheadSuggestions(data.suggestions || []);
        }
      } catch (err) {
        console.error('Failed to fetch suggestions', err);
      }
    }, 200);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [query]);

  // Load initial tab content
  useEffect(() => {
    let isMounted = true;
    async function loadTabContent() {
      setIsLoadingContent(true);
      setContentError('');
      try {
        if (activeTab === 'notes') {
          const res = await fetch('/api/search?tab=notes&limit=5');
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Notes could not be loaded.');
          if (isMounted) setNotesData(data.items || []);
        } else if (activeTab === 'tutors') {
          const res = await fetch('/api/search?tab=tutors&limit=5');
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Tutors could not be loaded.');
          if (isMounted) setTutorsData(data.items || []);
        }
      } catch (err) {
        if (isMounted) setContentError(err instanceof Error ? err.message : 'Explore could not be loaded.');
      } finally {
        if (isMounted) setIsLoadingContent(false);
      }
    }

    if (activeTab !== 'skills') {
      loadTabContent();
    } else {
      setIsLoadingContent(false);
    }

    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-6">
      {/* 1. Search Bar */}
      <div className="relative">
        <SearchInput
          value={query}
          onChange={setQuery}
          onSubmit={handleSearchSubmit}
          placeholder="Search subjects, courses, skills..."
          className="w-full text-base"
        />

        {/* Typeahead Suggestions Popover */}
        {typeaheadSuggestions.length > 0 && (
          <ul
            className="absolute left-0 right-0 top-full mt-1 bg-paper border border-line rounded-lg shadow-md z-30 divide-y divide-line overflow-hidden list-none p-0 m-0"
            role="listbox"
          >
            {typeaheadSuggestions.map((s, idx) => (
              <li
                key={idx}
                role="option"
                aria-selected="false"
                className="px-4 py-2.5 text-sm hover:bg-paper-2 cursor-pointer flex items-center justify-between text-ink"
                onClick={() => {
                  setQuery(s);
                  handleSearchSubmit(s);
                }}
              >
                <span>{s}</span>
                <span className="text-xs text-muted font-mono">&rarr;</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 2. Suggestions row */}
      <div className="flex items-center gap-1.5 flex-wrap text-xs text-muted">
        <span>Try:</span>
        {SUGGESTIONS.map((item, i) => (
          <span key={item.label} className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab(item.tab);
                handleSearchSubmit(item.query);
              }}
              className="pencil-link text-ink hover:text-accent font-medium bg-transparent border-0 p-0 cursor-pointer"
            >
              {item.label}
            </button>
            {i < SUGGESTIONS.length - 1 && <span className="text-line">·</span>}
          </span>
        ))}
      </div>

      {/* 3. Segmented Tabs: Notes / Tutors / Skills */}
      <div>
        <SegmentedTabs tabs={EXPLORE_TABS} activeId={activeTab} onChange={handleTabChange} />
      </div>

      {/* 4. Tab Content */}
      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="pt-2"
      >
        {activeTab === 'notes' && (
          <section aria-label="Recent Notes">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
              Popular across universities
            </h2>
            {isLoadingContent ? (
              <div className="space-y-2">
                <ResourceRowSkeleton />
                <ResourceRowSkeleton />
                <ResourceRowSkeleton />
              </div>
            ) : contentError ? (
              <p className="text-sm text-danger" role="alert">{contentError}</p>
            ) : notesData.length > 0 ? (
              <div className="space-y-1">
                {notesData.map((res) => (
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
                  <p className="text-xs text-muted">No notes uploaded yet. Check back soon.</p>
                }
              />
            )}
          </section>
        )}

        {activeTab === 'tutors' && (
          <section aria-label="Featured Tutors">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
              Peer tutors across Pakistan
            </h2>
            {isLoadingContent ? (
              <div className="space-y-2">
                <TutorRowSkeleton />
                <TutorRowSkeleton />
              </div>
            ) : contentError ? (
              <p className="text-sm text-danger" role="alert">{contentError}</p>
            ) : tutorsData.length > 0 ? (
              <div className="space-y-1">
                {tutorsData.map((tutor) => (
                  <TutorRow
                    key={tutor.id}
                    name={tutor.userName}
                    headline={tutor.headline}
                    university={tutor.universityShortName}
                    subjects={tutor.subjects}
                    hourlyRateMinor={tutor.hourlyRateMinor}
                    rating={tutor.rating}
                    reviewCount={tutor.reviewCount}
                    isVerified={tutor.isVerifiedTutor}
                    href={`/tutors/${tutor.id}`}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                variant="search"
                action={<p className="text-xs text-muted">No active tutors found right now.</p>}
              />
            )}
          </section>
        )}

        {activeTab === 'skills' && (
          <section aria-label="Academic Skills">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
              Browse by core university subject
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SKILL_CATEGORIES.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => {
                    handleSearchSubmit(cat.query);
                  }}
                  className="p-3 text-left bg-paper-2 border border-line rounded-lg hover:border-ink hover:text-accent transition-colors flex items-center justify-between group"
                >
                  <span className="text-sm font-semibold text-ink group-hover:text-accent">
                    {cat.name}
                  </span>
                  <span className="text-muted group-hover:text-accent text-sm font-mono">
                    &rarr;
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
          <ResourceRowSkeleton />
          <ResourceRowSkeleton />
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}

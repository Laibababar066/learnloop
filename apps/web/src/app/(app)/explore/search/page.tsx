'use client';

import { useState, useEffect, Suspense, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Filter, X } from 'lucide-react';
import {
  SearchInput,
  SegmentedTabs,
  ResourceRow,
  TutorRow,
  ResourceRowSkeleton,
  TutorRowSkeleton,
  BottomSheet,
  Button,
  EmptyState,
} from '@/components/ui';

const SEARCH_TABS = [
  { id: 'notes', label: 'Notes' },
  { id: 'tutors', label: 'Tutors' },
];

const PAKISTANI_UNIVERSITIES = [
  { id: 'nust', name: 'NUST', label: 'National University of Sciences & Technology' },
  { id: 'fast', name: 'FAST-NUCES', label: 'FAST National University' },
  { id: 'giki', name: 'GIKI', label: 'Ghulam Ishaq Khan Institute' },
  { id: 'comsats', name: 'COMSATS', label: 'COMSATS University Islamabad' },
  { id: 'lums', name: 'LUMS', label: 'Lahore University of Management Sciences' },
  { id: 'uet', name: 'UET Lahore', label: 'University of Engineering and Technology' },
];

function SearchResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const qParam = searchParams.get('q') || '';
  const tabParam = searchParams.get('tab') || 'notes';
  const uniParam = searchParams.get('uni') || '';
  const priceParam = searchParams.get('price') || 'all'; // all | free | paid
  const semParam = searchParams.get('sem') || '';

  const [query, setQuery] = useState(qParam);
  const [activeTab, setActiveTab] = useState(tabParam === 'tutors' ? 'tutors' : 'notes');
  const [selectedUnis, setSelectedUnis] = useState<string[]>(
    uniParam ? uniParam.split(',').filter(Boolean) : [],
  );
  const [priceFilter, setPriceFilter] = useState<string>(priceParam);
  const [semesterFilter, setSemesterFilter] = useState<string>(semParam);

  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Update URL helper
  const updateUrl = useCallback(
    (newQ: string, newTab: string, newUnis: string[], newPrice: string, newSem: string) => {
      const params = new URLSearchParams();
      if (newQ.trim()) params.set('q', newQ.trim());
      params.set('tab', newTab);
      if (newUnis.length > 0) params.set('uni', newUnis.join(','));
      if (newPrice && newPrice !== 'all') params.set('price', newPrice);
      if (newSem) params.set('sem', newSem);
      router.push(`/explore/search?${params.toString()}`);
    },
    [router],
  );

  // Sync state from URL when back/forward is pressed
  useEffect(() => {
    setQuery(qParam);
    setActiveTab(tabParam === 'tutors' ? 'tutors' : 'notes');
    setSelectedUnis(uniParam ? uniParam.split(',').filter(Boolean) : []);
    setPriceFilter(priceParam);
    setSemesterFilter(semParam);
  }, [qParam, tabParam, uniParam, priceParam, semParam]);

  // Execute search API call
  useEffect(() => {
    let isMounted = true;
    async function executeSearch() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (qParam) params.set('q', qParam);
        params.set('tab', tabParam);
        if (uniParam) params.set('universities', uniParam);
        if (priceParam === 'free') params.set('priceMax', '0');
        if (priceParam === 'paid') params.set('priceMin', '1');
        if (semParam) params.set('semester', semParam);
        params.set('limit', '10');

        const res = await fetch(`/api/search?${params.toString()}`);
        if (res.ok && isMounted) {
          const data = await res.json();
          setItems(data.items || []);
          setNextCursor(data.nextCursor || null);
          setHasMore(data.hasMore || false);
          setTotalCount(data.total !== undefined ? data.total : data.items?.length || 0);
        }
      } catch (err) {
        console.error('Search request failed', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    executeSearch();
    return () => {
      isMounted = false;
    };
  }, [qParam, tabParam, uniParam, priceParam, semParam]);

  // Load more / pagination
  const handleLoadMore = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const params = new URLSearchParams();
      if (qParam) params.set('q', qParam);
      params.set('tab', tabParam);
      if (uniParam) params.set('universities', uniParam);
      if (priceParam === 'free') params.set('priceMax', '0');
      if (priceParam === 'paid') params.set('priceMin', '1');
      if (semParam) params.set('semester', semParam);
      params.set('cursor', nextCursor);
      params.set('limit', '10');

      const res = await fetch(`/api/search?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems((prev) => [...prev, ...(data.items || [])]);
        setNextCursor(data.nextCursor || null);
        setHasMore(data.hasMore || false);
      }
    } catch (err) {
      console.error('Failed to load more results', err);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleQuerySubmit = (val: string) => {
    updateUrl(val, activeTab, selectedUnis, priceFilter, semesterFilter);
  };

  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    updateUrl(query, newTab, selectedUnis, priceFilter, semesterFilter);
  };

  const handleApplyFilters = () => {
    setIsFilterSheetOpen(false);
    updateUrl(query, activeTab, selectedUnis, priceFilter, semesterFilter);
  };

  const handleClearFilters = () => {
    setSelectedUnis([]);
    setPriceFilter('all');
    setSemesterFilter('');
    setIsFilterSheetOpen(false);
    updateUrl(query, activeTab, [], 'all', '');
  };

  const removeUni = (uni: string) => {
    const updated = selectedUnis.filter((u) => u !== uni);
    setSelectedUnis(updated);
    updateUrl(query, activeTab, updated, priceFilter, semesterFilter);
  };

  const removePrice = () => {
    setPriceFilter('all');
    updateUrl(query, activeTab, selectedUnis, 'all', semesterFilter);
  };

  const removeSem = () => {
    setSemesterFilter('');
    updateUrl(query, activeTab, selectedUnis, priceFilter, '');
  };

  const activeFilterCount =
    selectedUnis.length + (priceFilter !== 'all' ? 1 : 0) + (semesterFilter ? 1 : 0);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-5">
      {/* Search Input Bar */}
      <div>
        <SearchInput
          value={query}
          onChange={setQuery}
          onSubmit={handleQuerySubmit}
          placeholder="Search subjects, courses, skills..."
        />
      </div>

      {/* Segmented Tabs & Filter Button */}
      <div className="flex items-center justify-between gap-3">
        <SegmentedTabs
          tabs={SEARCH_TABS}
          activeId={activeTab}
          onChange={handleTabChange}
          className="flex-1"
        />

        <button
          type="button"
          onClick={() => setIsFilterSheetOpen(true)}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border transition-colors ${
            activeFilterCount > 0
              ? 'border-accent text-accent bg-accent-wash/30'
              : 'border-line text-ink bg-paper-2 hover:border-ink'
          }`}
          aria-label="Open search filters"
        >
          <Filter className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-accent text-paper text-[10px] flex items-center justify-center font-bold">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Active Filter Chips */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {selectedUnis.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => removeUni(u)}
              className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-paper-2 border border-line text-ink hover:border-danger hover:text-danger transition-colors"
            >
              <span className="uppercase">{u}</span>
              <X className="w-3 h-3" strokeWidth={2} />
            </button>
          ))}
          {priceFilter !== 'all' && (
            <button
              type="button"
              onClick={removePrice}
              className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-paper-2 border border-line text-ink hover:border-danger hover:text-danger transition-colors"
            >
              <span>{priceFilter === 'free' ? 'Free only' : 'Paid'}</span>
              <X className="w-3 h-3" strokeWidth={2} />
            </button>
          )}
          {semesterFilter && (
            <button
              type="button"
              onClick={removeSem}
              className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-paper-2 border border-line text-ink hover:border-danger hover:text-danger transition-colors"
            >
              <span>Sem {semesterFilter}</span>
              <X className="w-3 h-3" strokeWidth={2} />
            </button>
          )}
          <button
            type="button"
            onClick={handleClearFilters}
            className="text-xs text-muted hover:text-ink underline ml-1 cursor-pointer bg-transparent border-0 p-0"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Result Count / Status */}
      <div className="flex items-center justify-between text-xs text-muted pt-1">
        <span>
          {isLoading
            ? 'Searching...'
            : totalCount !== null
              ? `${totalCount} ${activeTab === 'notes' ? 'resource' : 'tutor'}${
                  totalCount !== 1 ? 's' : ''
                } found`
              : ''}
        </span>
        {qParam && <span className="italic">for &ldquo;{qParam}&rdquo;</span>}
      </div>

      {/* Results List */}
      <div className="space-y-1">
        {isLoading ? (
          <div className="space-y-2">
            {activeTab === 'notes' ? (
              <>
                <ResourceRowSkeleton />
                <ResourceRowSkeleton />
                <ResourceRowSkeleton />
              </>
            ) : (
              <>
                <TutorRowSkeleton />
                <TutorRowSkeleton />
              </>
            )}
          </div>
        ) : items.length > 0 ? (
          <>
            {items.map((item) =>
              activeTab === 'notes' ? (
                <ResourceRow
                  key={item.id}
                  title={item.title}
                  description={item.description}
                  university={
                    item.universityShortName || item.course?.university?.shortName || 'HEC'
                  }
                  program={item.courseCode || item.course?.code}
                  semester={item.semester}
                  topic={item.topic}
                  priceMinor={item.priceMinor}
                  href={`/resources/${item.id}`}
                />
              ) : (
                <TutorRow
                  key={item.id}
                  name={item.name}
                  headline={item.headline}
                  university={item.universityShortName || item.university?.shortName || ''}
                  subjects={item.subjects || []}
                  hourlyRateMinor={item.hourlyRateMinor}
                  rating={item.rating}
                  reviewCount={item.reviewCount}
                  isVerified={item.isVerified}
                  href={`/explore/search?q=${encodeURIComponent(item.name)}&tab=tutors`}
                />
              ),
            )}

            {/* Show more button (No infinite scroll - preserves low-data user control) */}
            {hasMore && (
              <div className="pt-6 pb-2 text-center">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="w-full sm:w-auto"
                >
                  {isLoadingMore ? 'Loading more...' : 'Show more'}
                </Button>
              </div>
            )}
          </>
        ) : (
          /* Empty / No Results State */
          <div className="py-10 text-center space-y-4">
            <EmptyState
              variant="search"
              action={
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-ink">
                    We couldn&apos;t find anything for that.
                  </p>
                  <p className="text-xs text-muted max-w-sm mx-auto">
                    Try searching by subject acronym like &ldquo;DSA&rdquo; or university name like
                    &ldquo;NUST&rdquo;.
                  </p>
                  <div className="pt-2">
                    <Link
                      href="/help"
                      className="inline-flex items-center justify-center btn-primary text-xs no-underline"
                    >
                      Ask for help instead &rarr;
                    </Link>
                  </div>
                </div>
              }
            />
          </div>
        )}
      </div>

      {/* Filter Bottom Sheet */}
      <BottomSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
        title="Filter Results"
      >
        <div className="space-y-5 text-sm">
          {/* Universities */}
          <div>
            <label className="font-semibold text-ink block mb-2">University</label>
            <div className="grid grid-cols-2 gap-2">
              {PAKISTANI_UNIVERSITIES.map((uni) => {
                const isChecked = selectedUnis.includes(uni.id);
                return (
                  <label
                    key={uni.id}
                    className="flex items-center gap-2 p-2 rounded border border-line cursor-pointer hover:bg-paper-2"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedUnis([...selectedUnis, uni.id]);
                        } else {
                          setSelectedUnis(selectedUnis.filter((u) => u !== uni.id));
                        }
                      }}
                      className="rounded border-line text-accent focus:ring-accent"
                    />
                    <span className="font-medium text-ink">{uni.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Price */}
          {activeTab === 'notes' && (
            <div>
              <label className="font-semibold text-ink block mb-2">Price</label>
              <div className="flex gap-2">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'free', label: 'Free only' },
                  { id: 'paid', label: 'Paid only' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriceFilter(p.id)}
                    className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded border transition-colors ${
                      priceFilter === p.id
                        ? 'border-ink bg-ink text-paper'
                        : 'border-line bg-paper text-ink hover:border-ink'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Semester */}
          <div>
            <label className="font-semibold text-ink block mb-2">Semester</label>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => {
                const sStr = String(s);
                const isSelected = semesterFilter === sStr;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSemesterFilter(isSelected ? '' : sStr)}
                    className={`py-1.5 text-xs font-semibold rounded border transition-colors ${
                      isSelected
                        ? 'border-ink bg-ink text-paper'
                        : 'border-line bg-paper text-ink hover:border-ink'
                    }`}
                  >
                    Sem {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 pt-3 border-t border-line">
            <Button variant="secondary" size="sm" onClick={handleClearFilters} className="flex-1">
              Clear filters
            </Button>
            <Button variant="primary" size="sm" onClick={handleApplyFilters} className="flex-1">
              Apply filters
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}

export default function SearchResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
          <ResourceRowSkeleton />
          <ResourceRowSkeleton />
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}

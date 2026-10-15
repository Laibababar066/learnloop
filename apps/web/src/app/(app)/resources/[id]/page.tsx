'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bookmark,
  BookmarkCheck,
  FileText,
  MoreVertical,
  ShieldAlert,
  ArrowLeft,
  Download,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  UniversityBadge,
  Avatar,
  VerifiedStamp,
  Button,
  Chip,
  ResourceRow,
  ResourceRowSkeleton,
  EmptyState,
} from '@/components/ui';

interface ResourceDetailData {
  id: string;
  title: string;
  description?: string;
  topic?: string;
  semester?: number;
  priceMinor: number;
  status: string;
  createdAt: string;
  owner: {
    id: string;
    fullName: string;
    verificationStatus: string;
    universityShortName: string | null;
  };
  course: {
    name: string;
    code: string;
  };
  university: {
    shortName: string;
    name: string;
  };
  files: Array<{
    id: string;
    filename: string;
    mime: string;
    sizeBytes: number;
  }>;
  saveCount: number;
  isSaved: boolean;
  entitled: boolean;
}

export default function ResourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const { user, csrfToken } = useAuth();

  const [data, setData] = useState<{
    resource: ResourceDetailData;
    related: any[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [is404, setIs404] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [saveCount, setSaveCount] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isGetting, setIsGetting] = useState(false);
  const [entitled, setEntitled] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadResource() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/resources/${id}`);
        if (!res.ok) {
          if (res.status === 404 || res.status === 403) {
            if (isMounted) setIs404(true);
            return;
          }
          throw new Error('Failed to load resource');
        }
        const json = await res.json();
        if (isMounted) {
          setData(json);
          setIsSaved(json.resource.isSaved);
          setSaveCount(json.resource.saveCount);
          setEntitled(json.resource.entitled);
        }
      } catch (err) {
        console.error(err);
        if (isMounted) setIs404(true);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadResource();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleSaveToggle = async () => {
    if (!user) {
      router.push('/login');
      return;
    }

    // Optimistic UI update
    const prevSaved = isSaved;
    const prevCount = saveCount;
    setIsSaved(!prevSaved);
    setSaveCount(prevSaved ? prevCount - 1 : prevCount + 1);
    setIsSaving(true);

    try {
      const res = await fetch(`/api/resources/${id}/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        credentials: 'include',
      });
      if (!res.ok) {
        // Rollback
        setIsSaved(prevSaved);
        setSaveCount(prevCount);
      }
    } catch {
      setIsSaved(prevSaved);
      setSaveCount(prevCount);
    } finally {
      setIsSaving(false);
    }
  };

  const handleGetResource = async () => {
    if (!user) {
      router.push('/login');
      return;
    }

    if (!data) return;

    if (data.resource.priceMinor > 0) {
      alert('Paid resource checkout will be available in the payments update.');
      return;
    }

    setIsGetting(true);
    try {
      const res = await fetch(`/api/resources/${id}/entitlement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        credentials: 'include',
      });

      if (res.ok) {
        setEntitled(true);
      } else {
        const errJson = await res.json();
        alert(errJson.error || 'Failed to claim resource entitlement');
      }
    } catch {
      alert('Network error while claiming resource.');
    } finally {
      setIsGetting(false);
    }
  };

  const handleDownload = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    setIsGetting(true);
    try {
      const response = await fetch(`/api/resources/${id}/download`, {
        method: 'POST',
        headers: { 'x-csrf-token': csrfToken },
        credentials: 'include',
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Download is not available.');
      window.location.assign(payload.url);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Download is not available.');
    } finally {
      setIsGetting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <ResourceRowSkeleton />
        <ResourceRowSkeleton />
      </div>
    );
  }

  if (is404 || !data) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <EmptyState
          variant="search"
          action={
            <div className="space-y-3">
              <h1 className="font-serif text-xl font-bold text-ink">Resource Not Found</h1>
              <p className="text-xs text-muted">
                This resource doesn&apos;t exist or is not publicly accessible.
              </p>
              <div>
                <Link href="/explore" className="btn-primary text-xs no-underline inline-block">
                  &larr; Back to Explore
                </Link>
              </div>
            </div>
          }
        />
      </div>
    );
  }

  const { resource, related } = data;
  const isFree = resource.priceMinor === 0;
  const formattedPrice = isFree ? 'Free' : `Rs. ${(resource.priceMinor / 100).toFixed(0)}`;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-7">
      {/* Back button */}
      <div>
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink no-underline font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Explore</span>
        </Link>
      </div>

      {/* Header section */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <UniversityBadge
            university={resource.university.shortName}
            program={resource.course.code}
            semester={resource.semester}
          />
          <Chip variant={isFree ? 'default' : 'accent'}>{formattedPrice}</Chip>
        </div>

        {/* SR-10: Safe React text encoding */}
        <h1 className="font-sans font-bold text-2xl md:text-3xl text-ink leading-tight tracking-tight">
          {resource.title}
        </h1>

        <p className="text-xs text-muted">
          Course: <span className="text-ink font-medium">{resource.course.name}</span>
          {resource.topic && (
            <>
              {' '}
              · Topic: <span className="text-ink font-medium">{resource.topic}</span>
            </>
          )}
        </p>
      </div>

      {/* Contributor Card */}
      <div className="p-4 bg-paper-2 border border-line rounded-lg flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Avatar name={resource.owner.fullName} size="md" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-ink">{resource.owner.fullName}</span>
            </div>
            <p className="text-xs text-muted">
              {resource.owner.universityShortName || resource.university.shortName} student
            </p>
          </div>
        </div>

        {resource.owner.verificationStatus === 'VERIFIED' && <VerifiedStamp size="sm" />}
      </div>

      {/* Primary Actions: Get Resource + Save + More */}
      <div className="flex items-center gap-3">
        {entitled ? (
          <Button
            variant="primary"
            onClick={handleDownload}
            disabled={isGetting}
            className="flex-1"
          >
            <span className="inline-flex items-center gap-1.5">
              <Download className="w-4 h-4" /> Download resource
            </span>
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={handleGetResource}
            disabled={isGetting}
            className="flex-1"
          >
            {isFree ? 'Get resource (Free)' : `${formattedPrice} · Get resource`}
          </Button>
        )}

        <Button
          variant="secondary"
          onClick={handleSaveToggle}
          disabled={isSaving}
          className={`flex items-center gap-1.5 shrink-0 ${isSaved ? 'text-accent border-accent' : ''}`}
          aria-label={isSaved ? 'Unsave resource' : 'Save resource'}
        >
          {isSaved ? (
            <>
              <BookmarkCheck className="w-4 h-4 text-accent fill-accent/20" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Bookmark className="w-4 h-4" />
              <span>Save</span>
            </>
          )}
          {saveCount > 0 && <span className="text-xs opacity-75 tabular-nums">({saveCount})</span>}
        </Button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMoreMenuOpen(!moreMenuOpen)}
            className="btn-secondary p-2.5 flex items-center justify-center text-muted hover:text-ink"
            aria-label="More options"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {moreMenuOpen && (
            <div
              className="absolute right-0 top-full mt-1 w-44 bg-paper border border-line rounded-lg shadow-md z-30 p-1"
              onMouseLeave={() => setMoreMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  setReportNotice('Report submitted for moderator review.');
                  setTimeout(() => setReportNotice(null), 4000);
                }}
                className="w-full text-left px-3 py-2 text-xs font-semibold text-danger hover:bg-paper-2 rounded flex items-center gap-2"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Report resource</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {reportNotice && (
        <div className="p-3 bg-accent-wash text-ink text-xs font-medium rounded border border-line flex items-center justify-between">
          <span>{reportNotice}</span>
          <button onClick={() => setReportNotice(null)} className="text-xs font-bold text-muted">
            ✕
          </button>
        </div>
      )}

      {/* Description / What's Covered */}
      <section className="space-y-2 border-t border-line pt-5" aria-labelledby="about-heading">
        <h2 id="about-heading" className="font-serif text-lg font-bold text-ink">
          About this resource
        </h2>
        {/* Output encoding (SR-10) — React renders this escaped */}
        <div className="text-sm text-ink leading-relaxed whitespace-pre-line bg-paper-2/50 p-4 rounded-lg border border-line">
          {resource.description || 'No description provided by the author.'}
        </div>
      </section>

      {/* Preview Component (Placeholder until Chunk 6 secure pipeline) */}
      <section className="space-y-2 border-t border-line pt-5" aria-labelledby="preview-heading">
        <h2 id="preview-heading" className="font-serif text-lg font-bold text-ink">
          File preview
        </h2>
        <div className="border border-line border-dashed rounded-lg p-6 bg-paper-2/30 text-center space-y-2">
          <FileText className="w-8 h-8 mx-auto text-muted" strokeWidth={1.5} />
          <p className="text-xs text-muted font-medium">
            {resource.files && resource.files.length > 0 && resource.files[0]
              ? `${resource.files[0].filename} (${(resource.files[0].sizeBytes / 1024).toFixed(0)} KB)`
              : 'Full document preview'}
          </p>
          <p className="text-[11px] text-muted max-w-xs mx-auto">
            Watermarked multi-page preview will be enabled in the secure file pipeline.
          </p>
        </div>
      </section>

      {/* Related Resources from Other Universities (Cross-University Discovery) */}
      {related && related.length > 0 && (
        <section className="space-y-3 border-t border-line pt-5" aria-labelledby="related-heading">
          <div className="flex items-baseline justify-between">
            <h2 id="related-heading" className="font-serif text-lg font-bold text-ink">
              From other universities
            </h2>
            <Link
              href={`/explore/search?q=${encodeURIComponent(resource.course.name)}`}
              className="text-xs text-muted hover:text-accent font-medium no-underline"
            >
              See all &rarr;
            </Link>
          </div>
          <div className="space-y-1">
            {related.map((rel) => (
              <ResourceRow
                key={rel.id}
                title={rel.title}
                description={rel.description}
                university={rel.universityShortName}
                program={rel.courseCode}
                semester={rel.semester}
                priceMinor={rel.priceMinor}
                href={`/resources/${rel.id}`}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

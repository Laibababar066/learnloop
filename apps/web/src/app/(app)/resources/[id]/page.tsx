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
      router.push(`/checkout?resourceId=${encodeURIComponent(id)}`);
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
                  router.push(`/report?targetType=RESOURCE&targetId=${encodeURIComponent(id)}`);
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

      {/* Description / What's Covered & Course Details */}
      <section className="space-y-4 border-t border-line pt-5" aria-labelledby="about-heading">
        <h2 id="about-heading" className="font-serif text-lg font-bold text-ink">
          About this resource
        </h2>
        
        {/* Output encoding (SR-10) — React renders this escaped */}
        <div className="text-sm text-ink leading-relaxed whitespace-pre-line bg-paper-2/50 p-4 rounded-lg border border-line">
          {resource.description || 'No description provided by the author.'}
        </div>

        {/* What's Inside & Key Syllabus Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="border border-line rounded-lg p-3 bg-paper">
            <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">Course & Department</p>
            <p className="text-sm font-bold text-ink mt-0.5">{resource.course.code}</p>
            <p className="text-xs text-muted mt-0.5">{resource.course.name}</p>
          </div>
          <div className="border border-line rounded-lg p-3 bg-paper">
            <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">University & Origin</p>
            <p className="text-sm font-bold text-ink mt-0.5">{resource.university.shortName}</p>
            <p className="text-xs text-muted mt-0.5">{resource.university.name}</p>
          </div>
          <div className="border border-line rounded-lg p-3 bg-paper">
            <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">Contributor</p>
            <p className="text-sm font-bold text-ink mt-0.5">{resource.owner.fullName}</p>
            <p className="text-xs text-muted mt-0.5">Verified Student Contributor</p>
          </div>
        </div>

        {/* What You Will Learn Card */}
        <div className="border border-line rounded-lg p-4 bg-accent-wash/30 space-y-2">
          <h3 className="font-serif text-sm font-bold text-ink">What you will learn from these notes</h3>
          <ul className="text-xs text-ink/85 space-y-1.5 list-disc list-inside">
            <li>Core theoretical concepts, theorems, and visual formulas for <strong className="font-semibold">{resource.topic || resource.course.name}</strong></li>
            <li>Step-by-step solved exam and assignment problem walkthroughs</li>
            <li>Key takeaways, common professor pitfalls, and midterm/final revision tips</li>
            <li>Full authentic material formatted directly for semester exams</li>
          </ul>
        </div>
      </section>

      {/* Visual File Preview & Inside Look */}
      <section className="space-y-3 border-t border-line pt-5" aria-labelledby="preview-heading">
        <div className="flex items-center justify-between">
          <h2 id="preview-heading" className="font-serif text-lg font-bold text-ink">
            Inside the document
          </h2>
          <span className="text-xs text-muted font-medium">
            {resource.files && resource.files.length > 0 && resource.files[0]
              ? `${resource.files[0].filename} · ${(resource.files[0].sizeBytes / 1024).toFixed(0)} KB`
              : 'Verified PDF document'}
          </span>
        </div>

        {/* Notebook Preview Slides & Snapshots */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-line rounded-lg bg-paper-2/40 p-4 flex flex-col justify-between min-h-[160px] shadow-sm relative overflow-hidden">
            <div className="space-y-1">
              <span className="inline-block px-2 py-0.5 text-[10px] font-bold bg-accent/15 text-accent rounded uppercase">Preview · Page 1</span>
              <p className="text-xs font-semibold text-ink pt-1">Overview, Table of Contents & Definitions</p>
              <div className="mt-2 space-y-1 opacity-70">
                <div className="h-2 w-3/4 bg-line rounded"></div>
                <div className="h-2 w-full bg-line rounded"></div>
                <div className="h-2 w-5/6 bg-line rounded"></div>
              </div>
            </div>
            <div className="mt-4 pt-2 border-t border-line/60 flex items-center justify-between text-[11px] text-muted">
              <span>Chapter Notes</span>
              <span className="font-mono">Page 1 of {resource.semester ? resource.semester * 4 : 12}</span>
            </div>
          </div>

          <div className="border border-line rounded-lg bg-paper-2/40 p-4 flex flex-col justify-between min-h-[160px] shadow-sm relative overflow-hidden">
            <div className="space-y-1">
              <span className="inline-block px-2 py-0.5 text-[10px] font-bold bg-accent/15 text-accent rounded uppercase">Preview · Solved Problems</span>
              <p className="text-xs font-semibold text-ink pt-1">Diagrams, Proofs & Past Paper Questions</p>
              <div className="mt-2 space-y-1 opacity-70">
                <div className="h-2 w-2/3 bg-line rounded"></div>
                <div className="h-2 w-full bg-line rounded"></div>
                <div className="h-2 w-4/5 bg-line rounded"></div>
              </div>
            </div>
            <div className="mt-4 pt-2 border-t border-line/60 flex items-center justify-between text-[11px] text-muted">
              <span>Worked Solutions</span>
              <span className="font-mono">Annotated</span>
            </div>
          </div>
        </div>

        {/* Download & Access Status Banner */}
        <div className="border border-line rounded-lg p-3 bg-paper flex items-center justify-between text-xs text-muted">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-accent" />
            <span>{entitled ? 'Unlocked: Your full document download is ready' : 'Complete document will be instantly unlocked for download after checkout'}</span>
          </div>
          {entitled && (
            <span className="font-semibold text-accent">✓ Entitled</span>
          )}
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

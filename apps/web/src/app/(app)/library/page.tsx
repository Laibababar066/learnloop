'use client';

import { useState, useEffect, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Upload } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  SegmentedTabs,
  ResourceRow,
  ResourceRowSkeleton,
  EmptyState,
  Button,
  Input,
  Textarea,
} from '@/components/ui';

const LIBRARY_TABS = [
  { id: 'saved', label: 'Saved' },
  { id: 'purchased', label: 'Purchased' },
  { id: 'shared', label: 'Shared' },
];

interface LibraryItem {
  savedId: string;
  status?: string;
  scanStatus?: string;
  resource: {
    id: string;
    title: string;
    description: string;
    universityShortName: string;
    courseCode: string;
    semester: number | null;
    topic: string;
    priceMinor: number;
  };
}

interface CourseOption {
  id: string;
  name: string;
  code: string;
  university: { shortName: string };
}

const RESOURCE_STATUS: Record<string, string> = {
  QUARANTINED: 'Security check pending',
  PENDING_SCAN: 'Security check pending',
  PENDING_REVIEW: 'Waiting for review',
  PUBLISHED: 'Published',
  REJECTED: 'Review needed',
};

export default function LibraryPage() {
  const router = useRouter();
  const { user, csrfToken, isLoading: isAuthLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('saved');
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'saved' || tab === 'purchased' || tab === 'shared') setActiveTab(tab);
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    async function loadLibrary() {
      setIsLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/me/library?tab=${activeTab}`, { credentials: 'include' });
        if (!res.ok) throw new Error('Your library could not be loaded. Try again.');
        const data = await res.json();
        if (isMounted) setItems(Array.isArray(data.items) ? data.items : []);
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Your library could not be loaded.');
          setItems([]);
        } else {
          console.error('Failed to load library', err);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadLibrary();
    return () => {
      isMounted = false;
    };
  }, [user, isAuthLoading, activeTab, reloadKey]);

  useEffect(() => {
    if (!user || activeTab !== 'shared') return;
    let isMounted = true;
    fetch('/api/courses')
      .then(async (res) => {
        if (!res.ok) throw new Error('Course choices could not be loaded.');
        return res.json();
      })
      .then((data) => {
        if (isMounted) setCourses(Array.isArray(data.courses) ? data.courses : []);
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setUploadError(err instanceof Error ? err.message : 'Course choices could not be loaded.');
        }
      });
    return () => {
      isMounted = false;
    };
  }, [user, activeTab]);

  async function submitUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError('');
    setUploadSuccess('');
    setIsUploading(true);
    const form = new FormData(event.currentTarget);
    const pricePkr = Number(form.get('pricePkr') ?? 0);
    form.delete('pricePkr');
    form.set('priceMinor', String(Math.round(pricePkr * 100)));

    try {
      const response = await fetch('/api/resources/upload', {
        method: 'POST',
        headers: { 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: form,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your resource could not be uploaded.');

      setUploadSuccess('Uploaded. Your file is held for a security check and review.');
      setUploadOpen(false);
      event.currentTarget.reset();
      setReloadKey((value) => value + 1);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Your resource could not be uploaded.');
    } finally {
      setIsUploading(false);
    }
  }

  if (!isAuthLoading && !user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <EmptyState
          variant="library"
          action={
            <div className="space-y-3">
              <h1 className="font-serif text-xl font-bold text-ink">
                Sign in to view your library
              </h1>
              <p className="text-xs text-muted">
                Save study notes, access purchased summaries, and manage your uploads.
              </p>
              <div>
                <Button variant="primary" size="sm" onClick={() => router.push('/login')}>
                  Sign in
                </Button>
              </div>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <div className="border-b border-line pb-3">
        <h1 className="font-serif text-2xl font-bold text-ink">My Library</h1>
        <p className="text-xs text-muted mt-0.5">Your saved notes and study resources</p>
      </div>

      <SegmentedTabs tabs={LIBRARY_TABS} activeId={activeTab} onChange={setActiveTab} />

      <div className="pt-2">
        {activeTab === 'shared' && (
          <section className="border-b border-line pb-5 mb-5" aria-labelledby="upload-title">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="upload-title" className="font-serif text-lg font-bold text-ink">
                  Share a resource
                </h2>
                <p className="text-xs text-muted mt-1">
                  PDF only, up to 25 MB. Files stay private until they pass review.
                </p>
              </div>
              {!uploadOpen && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setUploadOpen(true)}
                  disabled={user?.verificationStatus !== 'VERIFIED'}
                >
                  <Upload className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                  Upload
                </Button>
              )}
            </div>

            {user?.verificationStatus !== 'VERIFIED' && (
              <p className="text-xs text-muted mt-3" role="status">
                Verify your student account before uploading.
              </p>
            )}
            {uploadSuccess && <p className="text-xs text-ink mt-3" role="status">{uploadSuccess}</p>}
            {uploadError && <p className="text-xs text-danger mt-3" role="alert">{uploadError}</p>}

            {uploadOpen && (
              <form onSubmit={submitUpload} className="mt-5 space-y-4">
                <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
                  Course
                  <select name="courseId" required className="input min-h-[44px]">
                    <option value="">Choose a course</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.university.shortName} · {course.code} · {course.name}
                      </option>
                    ))}
                  </select>
                </label>
                <Input label="Title" name="title" required minLength={5} maxLength={120} />
                <Textarea label="What is it about?" name="description" maxLength={2000} />
                <Input label="Topic" name="topic" required minLength={2} maxLength={60} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
                    Semester
                    <select name="semester" className="input min-h-[44px]" defaultValue="">
                      <option value="">Any semester</option>
                      {Array.from({ length: 8 }, (_, index) => index + 1).map((semester) => (
                        <option key={semester} value={semester}>Semester {semester}</option>
                      ))}
                    </select>
                  </label>
                  <Input
                    label="Price (PKR)"
                    name="pricePkr"
                    type="number"
                    min="0"
                    max="10000"
                    step="0.01"
                    defaultValue="0"
                    required
                  />
                </div>
                <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
                  PDF file
                  <input
                    name="file"
                    type="file"
                    accept="application/pdf,.pdf"
                    required
                    className="input min-h-[44px] text-xs"
                  />
                </label>
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" isLoading={isUploading}>
                    Submit for review
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setUploadOpen(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </section>
        )}

        {isLoading ? (
          <div className="space-y-2">
            <ResourceRowSkeleton />
            <ResourceRowSkeleton />
          </div>
        ) : error ? (
          <p className="text-sm text-danger" role="alert">{error}</p>
        ) : activeTab === 'saved' ? (
          items.length > 0 ? (
            <div className="space-y-1">
              {items.map((item) => (
                <ResourceRow
                  key={item.savedId}
                  title={item.resource.title}
                  description={item.resource.description}
                  university={item.resource.universityShortName}
                  program={item.resource.courseCode}
                  semester={item.resource.semester ?? undefined}
                  topic={item.resource.topic}
                  priceMinor={item.resource.priceMinor}
                  href={`/resources/${item.resource.id}`}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              variant="library"
              action={
                <Link href="/explore" className="btn-secondary text-xs no-underline inline-block">
                  Explore notes to save
                </Link>
              }
            />
          )
        ) : activeTab === 'purchased' ? (
          <EmptyState
            variant="library"
            action={
              <p className="text-xs text-muted">
                Your purchased notes and unlocked guides will appear here.
              </p>
            }
          />
        ) : (
          items.length > 0 ? (
            <div className="space-y-1">
              {items.map((item) => (
                <div key={item.savedId}>
                  <ResourceRow
                    title={item.resource.title}
                    description={item.resource.description}
                    university={item.resource.universityShortName}
                    program={item.resource.courseCode}
                    semester={item.resource.semester ?? undefined}
                    topic={item.resource.topic}
                    priceMinor={item.resource.priceMinor}
                    href={item.status === 'PUBLISHED' ? `/resources/${item.resource.id}` : undefined}
                  />
                  <p className="text-xs text-muted pl-3 pb-2">
                    {RESOURCE_STATUS[item.status ?? ''] ?? 'Processing'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              variant="library"
              action={<p className="text-xs text-muted">Your shared resources will appear here.</p>}
            />
          )
        )}
      </div>
    </div>
  );
}

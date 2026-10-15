'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Plus, RotateCw } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  Button,
  EmptyState,
  HelpRequestRow,
  Input,
  ResourceRowSkeleton,
  Textarea,
} from '@/components/ui';

type HelpStatus = 'OPEN' | 'HAS_RESPONSES' | 'ACCEPTED' | 'COMPLETED' | 'CLOSED';
type HelpTab = 'open' | 'mine';

interface HelpRequestItem {
  id: string;
  title: string;
  status: HelpStatus;
  responseCount: number;
  requesterId: string;
  course: { name: string; university: { shortName: string } };
}

interface CourseOption {
  id: string;
  name: string;
  code: string;
  university: { shortName: string };
}

export default function HelpPage() {
  const { user, csrfToken, isLoading: authLoading } = useAuth();
  const [tab, setTab] = useState<HelpTab>('open');
  const [items, setItems] = useState<HelpRequestItem[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/help-requests?scope=${tab}`, { credentials: 'include' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Help requests could not be loaded.');
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Help requests could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    if (!authLoading) void loadRequests();
  }, [authLoading, loadRequests]);

  useEffect(() => {
    if (!createOpen) return;
    fetch('/api/courses')
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Courses could not be loaded.');
        setCourses(Array.isArray(data.courses) ? data.courses : []);
      })
      .catch((err: unknown) => setSubmitError(err instanceof Error ? err.message : 'Courses could not be loaded.'));
  }, [createOpen]);

  async function createRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/help-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({
          courseId: form.get('courseId'),
          title: form.get('title'),
          details: form.get('details'),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your request could not be posted.');
      setTab('mine');
      setCreateOpen(false);
      await loadRequests();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Your request could not be posted.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <header className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink">Help Requests</h1>
          <p className="text-sm text-muted mt-1">Ask a peer, or share what you know.</p>
        </div>
        <Button size="sm" onClick={() => user ? setCreateOpen(true) : window.location.assign('/login')}>
          <Plus className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Ask
        </Button>
      </header>

      <div className="flex border-b border-line" role="tablist" aria-label="Help request view">
        {(['open', 'mine'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`min-h-11 px-4 text-sm border-b-2 ${tab === value ? 'border-accent text-ink font-semibold' : 'border-transparent text-muted'}`}
          >
            {value === 'open' ? 'Open requests' : 'Your requests'}
          </button>
        ))}
      </div>

      {createOpen && (
        <section className="border-b border-line pb-6" aria-labelledby="create-help-heading">
          <div className="flex items-baseline justify-between gap-3 mb-4">
            <h2 id="create-help-heading" className="font-serif text-lg font-bold">Ask for help</h2>
            <button type="button" onClick={() => setCreateOpen(false)} className="min-h-11 text-sm underline">Cancel</button>
          </div>
          <form onSubmit={createRequest} className="space-y-4">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Course
              <select name="courseId" required className="input min-h-11">
                <option value="">Choose a course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.university.shortName} · {course.code} · {course.name}
                  </option>
                ))}
              </select>
            </label>
            <Input label="What are you stuck on?" name="title" required minLength={8} maxLength={120} />
            <Textarea label="Add a little context" name="details" required minLength={20} maxLength={2000} />
            {submitError && <p className="text-sm text-danger" role="alert">{submitError}</p>}
            <Button type="submit" isLoading={submitting}>Post request</Button>
          </form>
        </section>
      )}

      {loading ? (
        <div className="space-y-2" aria-label="Loading help requests">
          <ResourceRowSkeleton />
          <ResourceRowSkeleton />
        </div>
      ) : error ? (
        <div className="flex items-center justify-between gap-4 border-l-2 border-danger pl-3 py-2">
          <p className="text-sm text-danger" role="alert">{error}</p>
          <button type="button" onClick={() => void loadRequests()} className="min-h-11 px-3 text-sm underline">
            <RotateCw className="w-4 h-4 inline mr-1" strokeWidth={1.5} aria-hidden="true" />Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          variant="help"
          action={tab === 'mine'
            ? <Button variant="secondary" onClick={() => setCreateOpen(true)}>Ask your first question</Button>
            : <p className="text-sm text-muted">No open requests right now. You can ask the first one.</p>}
        />
      ) : (
        <ul className="space-y-1 list-none p-0 m-0">
          {items.map((item) => (
            <li key={item.id}>
              <HelpRequestRow
                title={item.title}
                course={item.course.name}
                university={item.course.university.shortName}
                status={item.status}
                responseCount={item.responseCount}
                href={`/help/${item.id}`}
              />
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted border-t border-line pt-4">
        Keep it kind and specific. Don’t share passwords, phone numbers, or private documents here.
        {user && <span className="sr-only"> Signed in as {user.fullName}.</span>}
      </p>
      <Link href="/explore" className="sr-only">Explore study resources</Link>
    </div>
  );
}
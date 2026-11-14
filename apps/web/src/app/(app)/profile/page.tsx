'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Laptop, LogOut, RotateCw, ShieldCheck, Trash2, Upload, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Avatar, Button, EmptyState, Input, Textarea, VerifiedStamp } from '@/components/ui';

interface SessionItem {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

interface CourseOption {
  id: string;
  name: string;
  code: string;
  university: { shortName: string };
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, csrfToken, logout, isLoading: authLoading } = useAuth();
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [revokingId, setRevokingId] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [privacyError, setPrivacyError] = useState('');
  const [privacyNotice, setPrivacyNotice] = useState('');

  // Upload notes modal/form state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [uploadedResourceId, setUploadedResourceId] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    setSessionError('');
    try {
      const response = await fetch('/api/auth/sessions', { credentials: 'include' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Your sessions could not be loaded.');
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
    } catch (err) {
      setSessionError(err instanceof Error ? err.message : 'Your sessions could not be loaded.');
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) void loadSessions();
    else if (!authLoading) setLoadingSessions(false);
  }, [authLoading, user, loadSessions]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/courses')
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load course choices');
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data.courses)) setCourses(data.courses);
      })
      .catch(() => {});
  }, [user]);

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
      if (!response.ok) throw new Error(data.error || 'Your notes could not be uploaded.');

      setUploadSuccess('Your notes have been uploaded and published in real time! Other students can view and download them now.');
      setUploadedResourceId(data.resource?.id ?? null);
      event.currentTarget.reset();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Your notes could not be uploaded.');
    } finally {
      setIsUploading(false);
    }
  }

  async function revokeSession(id: string) {
    setRevokingId(id);
    setSessionError('');
    try {
      const response = await fetch(`/api/auth/sessions/${id}`, {
        method: 'DELETE',
        headers: { 'x-csrf-token': csrfToken },
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'That session could not be signed out.');
      setSessions((items) => items.filter((item) => item.id !== id));
    } catch (err) {
      setSessionError(err instanceof Error ? err.message : 'That session could not be signed out.');
    } finally {
      setRevokingId('');
    }
  }

  async function exportAccount() {
    setPrivacyBusy(true);
    setPrivacyError('');
    setPrivacyNotice('');
    try {
      const response = await fetch('/api/me/export', { credentials: 'include' });
      if (!response.ok) throw new Error('Your data could not be exported. Try again.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'learnloop-account-export.json';
      link.click();
      URL.revokeObjectURL(url);
      setPrivacyNotice('Your export is ready.');
    } catch (err) {
      setPrivacyError(err instanceof Error ? err.message : 'Your data could not be exported.');
    } finally {
      setPrivacyBusy(false);
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPrivacyBusy(true);
    setPrivacyError('');
    try {
      const response = await fetch('/api/me/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ password: deletePassword, confirmation: deleteConfirmation }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Your account could not be deleted.');
      await logout();
      router.push('/');
    } catch (err) {
      setPrivacyError(err instanceof Error ? err.message : 'Your account could not be deleted.');
    } finally {
      setPrivacyBusy(false);
    }
  }

  if (authLoading) return <p className="max-w-2xl mx-auto px-4 py-8 text-sm text-muted" role="status">Loading your profile…</p>;

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <EmptyState variant="library" action={<Link href="/login" className="btn-primary inline-flex min-h-11 items-center px-4 no-underline">Sign in to view your profile</Link>} />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-8">
      <header className="border-b border-line pb-4">
        <h1 className="font-serif text-2xl font-bold text-ink">Your profile</h1>
        <p className="text-sm text-muted mt-1">Your student identity and account security.</p>
      </header>

      <section className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-line pb-6">
        <Avatar name={user.fullName} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-lg text-ink">{user.fullName}</h2>
          <p className="text-sm text-muted break-all">{user.email}</p>
          <div className="flex items-center gap-3 mt-2">
            {user.verificationStatus === 'VERIFIED' ? (
              <VerifiedStamp size="sm" />
            ) : (
              <span className="text-xs text-muted">Student verification: {user.verificationStatus.toLowerCase()}</span>
            )}
            <span className="text-xs text-muted">{user.role.toLowerCase()}</span>
          </div>
        </div>
        <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2">
          <button
            type="button"
            onClick={() => setUploadOpen(!uploadOpen)}
            className="btn-primary inline-flex min-h-10 items-center gap-1.5 px-3 py-1.5 text-xs font-semibold no-underline"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploadOpen ? 'Close upload' : 'Upload notes'}
          </button>
          <Link href="/onboarding" className="inline-flex min-h-8 items-center text-xs text-muted underline hover:text-ink">Edit study details</Link>
        </div>
      </section>

      {/* Upload Notes Direct Section in Profile */}
      {uploadOpen && (
        <section className="p-5 border border-line rounded-lg bg-paper-2/40 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-serif text-lg font-bold text-ink">Upload your notes or resources</h2>
              <p className="text-xs text-muted mt-1">
                Upload course notes, cheat sheets, or assignment guides in PDF format. Once uploaded, they become immediately discoverable and downloadable by other students!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="text-muted hover:text-ink text-xs underline font-medium"
            >
              Cancel
            </button>
          </div>

          {uploadSuccess && (
            <div className="p-3 bg-accent-wash text-ink text-xs rounded border border-line flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              <div className="flex-1">
                <p className="font-medium">{uploadSuccess}</p>
                {uploadedResourceId && (
                  <Link
                    href={`/resources/${uploadedResourceId}`}
                    className="inline-block mt-1 font-semibold text-accent underline"
                  >
                    View uploaded resource →
                  </Link>
                )}
              </div>
            </div>
          )}

          {uploadError && <p className="text-xs text-danger" role="alert">{uploadError}</p>}

          <form onSubmit={submitUpload} className="space-y-4 pt-1">
            <label className="flex flex-col gap-1 text-xs font-semibold text-ink">
              Course
              <select name="courseId" required className="input min-h-[44px] text-xs" defaultValue="">
                <option value="" disabled>Choose the matching course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.university.shortName} · {course.code} · {course.name}
                  </option>
                ))}
              </select>
            </label>

            <Input label="Title" name="title" required minLength={5} maxLength={120} placeholder="e.g. Trees and Graphs Complete Exam Summary" />
            <Textarea label="What is it about?" name="description" maxLength={2000} placeholder="Short description of topics covered, exam tips, etc." />
            <Input label="Topic" name="topic" required minLength={2} maxLength={60} placeholder="e.g. Data Structures, Algorithms" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs font-semibold text-ink">
                Semester
                <select name="semester" className="input min-h-[44px] text-xs" defaultValue="">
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
                hint="Set 0 for free download"
              />
            </div>

            <label className="flex flex-col gap-1 text-xs font-semibold text-ink">
              PDF file
              <input
                name="file"
                type="file"
                accept="application/pdf,.pdf"
                required
                className="input min-h-[44px] text-xs"
              />
            </label>

            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" isLoading={isUploading} className="text-xs">
                Upload and publish
              </Button>
              <Button type="button" variant="ghost" onClick={() => setUploadOpen(false)} className="text-xs">
                Close
              </Button>
            </div>
          </form>
        </section>
      )}

      {user.verificationStatus !== 'VERIFIED' && (
        <section className="flex items-start gap-3 border-l-2 border-accent pl-4 py-2">
          <ShieldCheck className="w-5 h-5 text-accent shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold">Verify your student account</h2>
            <p className="text-xs text-muted mt-1">A verified university email unlocks sharing and teaching.</p>
            <Link href="/verify" className="inline-flex min-h-11 items-center text-sm underline">Continue verification</Link>
          </div>
        </section>
      )}

      <section aria-labelledby="sessions-heading">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
          <div>
            <h2 id="sessions-heading" className="font-serif text-lg font-bold">Active sessions</h2>
            <p className="text-xs text-muted mt-1">Sign out of devices you no longer use.</p>
          </div>
          <button type="button" onClick={() => void loadSessions()} aria-label="Refresh sessions" className="min-w-11 min-h-11 flex items-center justify-center text-muted">
            <RotateCw className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
        {sessionError && <p role="alert" className="text-sm text-danger mt-3">{sessionError}</p>}
        {loadingSessions ? (
          <p role="status" className="text-sm text-muted py-4">Loading active sessions…</p>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-muted py-4">No other active sessions.</p>
        ) : (
          <ul className="list-none p-0 m-0 divide-y divide-line">
            {sessions.map((session) => (
              <li key={session.id} className="flex items-center gap-3 py-4">
                <Laptop className="w-5 h-5 text-muted shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink truncate">{session.userAgent || 'Browser session'}</p>
                  <p className="text-xs text-muted">Last active {new Date(session.lastActiveAt).toLocaleString()}{session.isCurrent ? ' · This device' : ''}</p>
                </div>
                {session.isCurrent ? (
                  <span className="text-xs text-muted">Current</span>
                ) : (
                  <button type="button" onClick={() => void revokeSession(session.id)} disabled={revokingId === session.id} className="min-w-11 min-h-11 inline-flex items-center justify-center text-muted hover:text-danger" aria-label="Sign out this session">
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-t border-line pt-5 flex flex-col sm:flex-row gap-3">
        <Link href="/library" className="inline-flex min-h-11 items-center justify-center px-4 border border-line text-sm no-underline">My library</Link>
        <Link href="/sessions" className="inline-flex min-h-11 items-center justify-center px-4 border border-line text-sm no-underline">Sessions</Link>
        <Link href="/transactions" className="inline-flex min-h-11 items-center justify-center px-4 border border-line text-sm no-underline">Transactions</Link>
        <Link href="/offer-skill" className="inline-flex min-h-11 items-center justify-center px-4 border border-line text-sm no-underline">Offer a skill</Link>
        <Button variant="secondary" onClick={() => void logout()} className="sm:ml-auto">
          <LogOut className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Sign out
        </Button>
      </section>

      <section className="border-t border-line pt-5 space-y-4" aria-labelledby="privacy-heading">
        <div>
          <h2 id="privacy-heading" className="font-serif text-lg font-bold">Your data</h2>
          <p className="text-xs text-muted mt-1">Export a copy or remove your account details from LearnLoop.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => void exportAccount()} isLoading={privacyBusy && !deleteOpen}>Export my data</Button>
          <button type="button" onClick={() => setDeleteOpen((open) => !open)} className="inline-flex items-center min-h-11 px-4 text-sm text-danger underline">Delete account</button>
        </div>
        {privacyNotice && <p className="text-sm text-ink" role="status">{privacyNotice}</p>}
        {privacyError && <p className="text-sm text-danger" role="alert">{privacyError}</p>}
        {deleteOpen && (
          <form onSubmit={deleteAccount} className="max-w-md border-l-2 border-danger pl-4 space-y-4">
            <p className="text-sm text-ink">Your profile details and sessions will be removed. This action can’t be undone.</p>
            <Input label="Current password" type="password" autoComplete="current-password" required value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} />
            <Input label="Type DELETE to confirm" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} required />
            <Button type="submit" variant="destructive" isLoading={privacyBusy} disabled={deleteConfirmation !== 'DELETE'}>Delete my account</Button>
          </form>
        )}
      </section>
    </div>
  );
}
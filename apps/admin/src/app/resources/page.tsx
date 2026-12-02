'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Check, Download, X } from 'lucide-react';
import { adminPath } from '../../lib/admin-path';

interface ReviewResource {
  id: string;
  title: string;
  description: string;
  topic: string;
  semester: number | null;
  priceMinor: number;
  status: string;
  createdAt: string;
  owner: { fullName: string; email: string };
  course: { code: string; name: string; university: { shortName: string } };
  files: { id: string; filename: string; mime: string; sizeBytes: number; scanStatus: string }[];
}

export default function ResourceReviewPage() {
  const [resources, setResources] = useState<ReviewResource[]>([]);
  const [csrfToken, setCsrfToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [error, setError] = useState('');
  const [rejectingId, setRejectingId] = useState('');
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState('');

  async function loadQueue() {
    setError('');
    try {
      const session = await fetch(adminPath('/api/auth/me'), { credentials: 'include' });
      if (!session.ok) {
        setUnauthorized(true);
        return;
      }
      const auth = await session.json();
      setCsrfToken(auth.csrfToken);
      const response = await fetch(adminPath('/api/resources/review'), { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The review queue could not be loaded.');
      setResources(Array.isArray(data.resources) ? data.resources : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The review queue could not be loaded.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQueue();
  }, []);

  async function review(resourceId: string, decision: 'approve' | 'reject', rejectionReason?: string) {
    setBusyId(resourceId);
    setError('');
    try {
      const response = await fetch(adminPath(`/api/resources/${resourceId}/review`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ decision, ...(rejectionReason ? { reason: rejectionReason } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The review could not be saved.');
      setResources((items) => items.filter((item) => item.id !== resourceId));
      setRejectingId('');
      setReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The review could not be saved.');
    } finally {
      setBusyId('');
    }
  }

  async function scanResource(resourceId: string) {
    setBusyId(resourceId);
    setError('');
    try {
      const response = await fetch(adminPath(`/api/resources/${resourceId}/scan`), {
        method: 'POST',
        headers: { 'x-csrf-token': csrfToken },
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The file could not be scanned.');
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The file could not be scanned.');
    } finally {
      setBusyId('');
    }
  }

  function submitRejection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rejectingId && reason.trim()) void review(rejectingId, 'reject', reason.trim());
  }

  return (
    <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
      <a href={adminPath('/')} className="text-xs text-muted underline">Admin home</a>
      <header className="border-b border-line pb-4 mt-4 mb-5">
        <h1 className="font-serif text-2xl font-bold">Resource review queue</h1>
        <p className="text-sm text-muted mt-1">Only clean-scanned files can be published.</p>
      </header>
      {error && <p className="text-sm text-danger mb-4" role="alert">{error}</p>}
      {unauthorized ? (
        <p className="text-sm text-muted">Sign in to the admin app to review resources.</p>
      ) : loading ? (
        <p className="text-sm text-muted" role="status">Loading review queue…</p>
      ) : resources.length === 0 ? (
        <p className="text-sm text-muted">The queue is clear for now.</p>
      ) : (
        <ul className="divide-y divide-line">
          {resources.map((resource) => {
            const allClean = resource.files.length > 0 && resource.files.every((file) => file.scanStatus === 'CLEAN');
            return (
              <li key={resource.id} className="py-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted">{resource.course.university.shortName} · {resource.course.code} · {resource.course.name}</p>
                    <h2 className="font-serif text-lg font-bold mt-1 break-words">{resource.title}</h2>
                    <p className="text-sm text-muted mt-1 whitespace-pre-wrap">{resource.description}</p>
                    <p className="text-xs text-muted mt-2">{resource.owner.fullName} · {resource.owner.email}</p>
                    {resource.files.map((file) => (
                      <div key={file.id} className="flex flex-wrap items-center gap-3 mt-3 text-xs">
                        <span className="font-medium">{file.filename}</span>
                        <span className="text-muted">{(file.sizeBytes / 1024 / 1024).toFixed(1)} MB</span>
                        <span className={file.scanStatus === 'CLEAN' ? 'text-ink' : 'text-danger'}>
                          {file.scanStatus === 'CLEAN' ? 'Scan clean' : 'Quarantined · scan unavailable or pending'}
                        </span>
                        {file.scanStatus === 'CLEAN' && (
                          <a href={adminPath(`/api/resources/${resource.id}/file`)} className="inline-flex items-center gap-1 underline">
                            <Download className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" /> Download to review
                          </a>
                        )}
                        {file.scanStatus === 'QUARANTINED' && (
                          <button
                            type="button"
                            disabled={busyId === resource.id}
                            onClick={() => void scanResource(resource.id)}
                            className="min-h-11 px-3 border border-line underline disabled:opacity-50"
                          >
                            {busyId === resource.id ? 'Scanning…' : 'Run security scan'}
                          </button>
                        )}
                      </div>
                    ))}
                    {!allClean && <p className="text-xs text-muted mt-3">This resource cannot be published until every file passes scanning.</p>}
                  </div>
                  <div className="flex sm:flex-col gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!allClean || resource.status !== 'PENDING_REVIEW' || busyId === resource.id}
                      onClick={() => void review(resource.id, 'approve')}
                      className="inline-flex items-center justify-center gap-2 min-h-11 px-3 border border-ink disabled:opacity-40"
                    >
                      <Check className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === resource.id}
                      onClick={() => { setRejectingId(resource.id); setReason(''); }}
                      className="inline-flex items-center justify-center gap-2 min-h-11 px-3 border border-line"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Reject
                    </button>
                  </div>
                </div>
                {rejectingId === resource.id && (
                  <form onSubmit={submitRejection} className="max-w-lg mt-4 space-y-2">
                    <label htmlFor={`reason-${resource.id}`} className="block text-xs font-semibold">Reason for rejection</label>
                    <textarea
                      id={`reason-${resource.id}`}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      maxLength={500}
                      required
                      className="input min-h-20 w-full"
                    />
                    <button type="submit" disabled={busyId === resource.id} className="min-h-11 px-4 border border-ink bg-accent font-semibold btn-press">
                      Confirm rejection
                    </button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { RotateCw } from 'lucide-react';
import { adminPath } from '../../lib/admin-path';

interface ReportItem {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
  reporter: { fullName: string; email: string };
}

export default function AdminReportsPage() {
  const [items, setItems] = useState<ReportItem[]>([]);
  const [csrfToken, setCsrfToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [error, setError] = useState('');
  const [resolvingId, setResolvingId] = useState('');
  const [notes, setNotes] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const auth = await fetch(adminPath('/api/auth/me'), { credentials: 'include' });
      if (!auth.ok) {
        setUnauthorized(true);
        return;
      }
      const session = await auth.json();
      setCsrfToken(session.csrfToken);
      const response = await fetch(adminPath('/api/reports'), { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Reports could not be loaded.');
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reports could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function resolve(event: FormEvent<HTMLFormElement>, id: string, status: 'RESOLVED' | 'DISMISSED') {
    event.preventDefault();
    setBusyId(id);
    setError('');
    try {
      const response = await fetch(adminPath(`/api/reports/${id}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ status, resolutionNotes: notes }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Report status could not be updated.');
      setItems((current) => current.filter((report) => report.id !== id));
      setResolvingId('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report status could not be updated.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
      <a href={adminPath('/')} className="text-xs text-muted underline">Admin home</a>
      <header className="flex items-start justify-between border-b border-line pb-4 mt-4 mb-5">
        <div>
          <h1 className="font-serif text-2xl font-bold">Reports</h1>
          <p className="text-sm text-muted mt-1">Review reports on users and shared content.</p>
        </div>
        <button type="button" onClick={() => void load()} aria-label="Refresh reports" className="min-w-11 min-h-11 flex items-center justify-center text-muted">
          <RotateCw className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </header>
      {error && <p className="text-sm text-danger mb-4" role="alert">{error}</p>}
      {unauthorized ? (
        <p className="text-sm text-muted">Sign in to the admin app to review reports.</p>
      ) : loading ? (
        <p className="text-sm text-muted" role="status">Loading reports…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted">No reports need review.</p>
      ) : (
        <ul className="list-none p-0 m-0 divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold">{item.targetType} · {item.reason}</h2>
                <time className="text-xs text-muted" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
              </div>
              <p className="text-xs text-muted mt-1">Reporter: {item.reporter.fullName} · Target: {item.targetId}</p>
              {item.details && <p className="text-sm text-ink mt-3 whitespace-pre-wrap">{item.details}</p>}
              <div className="flex flex-wrap gap-2 mt-3">
                <button type="button" onClick={() => { setResolvingId(item.id); setNotes(''); }} className="min-h-11 px-3 border border-line text-sm">Resolve</button>
                <button type="button" onClick={(event) => void resolve(event as unknown as FormEvent<HTMLFormElement>, item.id, 'DISMISSED')} disabled={busyId === item.id} className="min-h-11 px-3 text-sm underline">Dismiss</button>
              </div>
              {resolvingId === item.id && (
                <form onSubmit={(event) => void resolve(event, item.id, 'RESOLVED')} className="mt-3 max-w-lg space-y-2">
                  <label htmlFor={`notes-${item.id}`} className="block text-xs font-semibold">Resolution note</label>
                  <textarea id={`notes-${item.id}`} value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={500} className="input min-h-20 w-full" />
                  <button type="submit" disabled={busyId === item.id} className="min-h-11 px-4 border border-ink bg-accent font-semibold btn-press">Confirm resolution</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, RotateCw, X } from 'lucide-react';
import { adminPath } from '../../lib/admin-path';

interface VerificationRequest {
  id: string;
  universityEmail: string;
  idCardStorageKey: string | null;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    university: { name: string; shortName: string } | null;
  };
}

export default function VerificationQueuePage() {
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [csrfToken, setCsrfToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [error, setError] = useState('');
  const [rejectingId, setRejectingId] = useState('');
  const [reason, setReason] = useState('');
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
      const response = await fetch(adminPath('/api/verifications'), { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Verification requests could not be loaded.');
      setRequests(Array.isArray(data.requests) ? data.requests : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification requests could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function decide(id: string, status: 'VERIFIED' | 'REJECTED', rejectionReason = '') {
    setBusyId(id);
    setError('');
    try {
      const response = await fetch(adminPath(`/api/verifications/${id}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ status, rejectionReason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Verification decision could not be saved.');
      setRequests((items) => items.filter((item) => item.id !== id));
      setRejectingId('');
      setReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification decision could not be saved.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
      <a href={adminPath('/')} className="text-xs text-muted underline">Admin home</a>
      <header className="flex items-start justify-between gap-4 border-b border-line pb-4 mt-4 mb-5">
        <div>
          <h1 className="font-serif text-2xl font-bold">Student verification</h1>
          <p className="text-sm text-muted mt-1">Review university email and manual verification requests.</p>
        </div>
        <button type="button" onClick={() => void load()} aria-label="Refresh verification queue" className="min-w-11 min-h-11 flex items-center justify-center text-muted">
          <RotateCw className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </header>
      {error && <p className="text-sm text-danger mb-4" role="alert">{error}</p>}
      {unauthorized ? (
        <p className="text-sm text-muted">Sign in to the admin app to review verification requests.</p>
      ) : loading ? (
        <p className="text-sm text-muted" role="status">Loading verification queue…</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-muted">No verification requests need review.</p>
      ) : (
        <ul className="list-none p-0 m-0 divide-y divide-line">
          {requests.map((request) => (
            <li key={request.id} className="py-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold">{request.user.fullName}</h2>
                  <p className="text-xs text-muted mt-1">Account: {request.user.email}</p>
                  <p className="text-xs text-muted">Student email: {request.universityEmail}</p>
                  <p className="text-xs text-muted">University: {request.user.university?.name ?? 'Not selected'}</p>
                  <p className="text-xs text-muted mt-2">Submitted {new Date(request.createdAt).toLocaleDateString()}</p>
                  {request.idCardStorageKey ? (
                    <p className="text-xs text-muted mt-2">Identity document is stored privately; secure review delivery is not configured.</p>
                  ) : (
                    <p className="text-xs text-muted mt-2">No identity document attached.</p>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button type="button" disabled={busyId === request.id} onClick={() => void decide(request.id, 'VERIFIED')} className="inline-flex items-center gap-2 min-h-11 px-3 border border-ink bg-accent font-semibold">
                    <Check className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Verify
                  </button>
                  <button type="button" disabled={busyId === request.id} onClick={() => { setRejectingId(request.id); setReason(''); }} className="inline-flex items-center gap-2 min-h-11 px-3 border border-line">
                    <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Reject
                  </button>
                </div>
              </div>
              {rejectingId === request.id && (
                <div className="max-w-lg mt-4 space-y-2">
                  <label htmlFor={`reason-${request.id}`} className="block text-xs font-semibold">Reason for rejection</label>
                  <textarea id={`reason-${request.id}`} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} required className="input min-h-20 w-full" />
                  <button type="button" disabled={!reason.trim() || busyId === request.id} onClick={() => void decide(request.id, 'REJECTED', reason.trim())} className="min-h-11 px-4 border border-ink">Confirm rejection</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
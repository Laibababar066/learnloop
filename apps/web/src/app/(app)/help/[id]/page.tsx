'use client';

import { use, useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, MessageCircle } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Avatar, Button, EmptyState, Textarea } from '@/components/ui';

type HelpStatus = 'OPEN' | 'HAS_RESPONSES' | 'ACCEPTED' | 'COMPLETED' | 'CLOSED';

interface HelpResponseItem {
  id: string;
  message: string;
  isAccepted: boolean;
  createdAt: string;
  helper: { id: string; fullName: string; verificationStatus: string };
}

interface HelpRequestDetail {
  id: string;
  title: string;
  details: string;
  status: HelpStatus;
  requester: { id: string; fullName: string };
  requesterId: string;
  viewerId: string | null;
  conversationId: string | null;
  course: { name: string; code: string; university: { shortName: string } };
  createdAt: string;
  responses: HelpResponseItem[];
}

const STATUS_LABEL: Record<HelpStatus, string> = {
  OPEN: 'Open',
  HAS_RESPONSES: 'Responses',
  ACCEPTED: 'Accepted',
  COMPLETED: 'Completed',
  CLOSED: 'Closed',
};

export default function HelpRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, csrfToken } = useAuth();
  const [request, setRequest] = useState<HelpRequestDetail | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/help-requests/${id}`, { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'This request is not available.');
      setRequest(data.request);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'This request is not available.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  async function postResponse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/help-requests/${id}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ message }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your response could not be posted.');
      setMessage('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your response could not be posted.');
    } finally {
      setBusy(false);
    }
  }

  async function acceptResponse(responseId: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/help-requests/${id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ responseId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'That response could not be accepted.');
      window.location.assign(`/messages/${data.conversationId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That response could not be accepted.');
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(status: 'COMPLETED' | 'CLOSED') {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/help-requests/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The request status could not be updated.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The request status could not be updated.');
    } finally {
      setBusy(false);
    }
  }

  const isOwner = Boolean(user && request && user.id === request.requesterId);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <Link href="/help" className="inline-flex items-center gap-2 min-h-11 text-sm text-muted underline">
        <ArrowLeft className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Help requests
      </Link>
      {loading ? (
        <p className="text-sm text-muted" role="status">Loading request…</p>
      ) : error && !request ? (
        <EmptyState variant="help" action={<p className="text-sm text-danger" role="alert">{error}</p>} />
      ) : request ? (
        <>
          <header className="border-b border-line pb-5">
            <p className="text-xs text-muted">{request.course.university.shortName} · {request.course.code} · {request.course.name}</p>
            <div className="flex items-start justify-between gap-4 mt-2">
              <h1 className="font-serif text-2xl font-bold">{request.title}</h1>
              <span className="text-xs text-muted border border-line px-2 py-1 shrink-0">{STATUS_LABEL[request.status]}</span>
            </div>
            <div className="flex items-center gap-2 mt-3">
              <Avatar name={request.requester.fullName} size="sm" />
              <p className="text-xs text-muted">Asked by {request.requester.fullName} · {new Date(request.createdAt).toLocaleDateString()}</p>
            </div>
          </header>

          <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">{request.details}</p>

          {request.conversationId && request.status === 'ACCEPTED' && (
            <Link href={`/messages/${request.conversationId}`} className="inline-flex items-center gap-2 min-h-11 text-sm underline">
              <MessageCircle className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Open private chat
            </Link>
          )}

          <section className="border-t border-line pt-5" aria-labelledby="responses-heading">
            <h2 id="responses-heading" className="font-serif text-lg font-bold">Responses <span className="text-sm font-sans text-muted">({request.responses.length})</span></h2>
            {request.responses.length === 0 ? (
              <p className="text-sm text-muted mt-3">No one has responded yet.</p>
            ) : (
              <ul className="list-none p-0 m-0 divide-y divide-line">
                {request.responses.map((response) => (
                  <li key={response.id} className="py-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold">{response.helper.fullName}</p>
                      <time className="text-xs text-muted" dateTime={response.createdAt}>{new Date(response.createdAt).toLocaleDateString()}</time>
                    </div>
                    <p className="text-sm text-ink whitespace-pre-wrap mt-2">{response.message}</p>
                    {response.isAccepted ? (
                      <span className="inline-flex items-center gap-1 text-xs text-ink mt-3"><Check className="w-4 h-4 text-accent" strokeWidth={1.5} aria-hidden="true" /> Accepted</span>
                    ) : isOwner && ['OPEN', 'HAS_RESPONSES'].includes(request.status) ? (
                      <Button size="sm" className="mt-3" disabled={busy} onClick={() => void acceptResponse(response.id)}>Accept response</Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {!isOwner && user && ['OPEN', 'HAS_RESPONSES'].includes(request.status) && (
            <form onSubmit={postResponse} className="border-t border-line pt-5 space-y-4">
              <h2 className="font-serif text-lg font-bold">Can you help?</h2>
              <Textarea label="Your response" value={message} onChange={(event) => setMessage(event.target.value)} minLength={10} maxLength={2000} required />
              <Button type="submit" isLoading={busy}>Send response</Button>
            </form>
          )}

          {(request.status === 'ACCEPTED' && (isOwner || request.responses.some((response) => response.helper.id === user?.id))) && (
            <div className="border-t border-line pt-5 flex flex-wrap gap-3">
              {request.conversationId && <Link href={`/messages/${request.conversationId}`} className="inline-flex min-h-11 items-center gap-2 px-4 border border-line text-sm no-underline">Open chat</Link>}
              <Button variant="secondary" disabled={busy} onClick={() => void updateStatus('COMPLETED')}>Mark completed</Button>
            </div>
          )}
          {isOwner && ['OPEN', 'HAS_RESPONSES', 'COMPLETED'].includes(request.status) && (
            <button type="button" disabled={busy} onClick={() => void updateStatus('CLOSED')} className="min-h-11 text-sm text-muted underline">Close request</button>
          )}
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        </>
      ) : null}
    </div>
  );
}
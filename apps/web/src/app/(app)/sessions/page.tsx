'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/context/auth-context';
import { Button, EmptyState, Input, Textarea } from '@/components/ui';

interface BookingItem {
  id: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';
  scheduledAt: string;
  durationMinutes: number;
  amountMinor: number;
  courseName: string;
  tutorName: string;
  tutorId: string;
  isStudent: boolean;
  hasReviewed: boolean;
}

const BOOKING_LABEL: Record<BookingItem['status'], string> = {
  PENDING: 'Waiting for tutor',
  ACCEPTED: 'Confirmed',
  REJECTED: 'Declined',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export default function SessionsPage() {
  const { user, csrfToken, isLoading: authLoading } = useAuth();
  const [items, setItems] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewingId, setReviewingId] = useState('');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/me/bookings', { credentials: 'include' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Sessions could not be loaded.');
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sessions could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) void load();
    else if (!authLoading) setLoading(false);
  }, [authLoading, user, load]);

  async function setStatus(id: string, status: 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED') {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/bookings/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Session status could not be updated.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Session status could not be updated.');
    } finally {
      setBusy(false);
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ interactionType: 'TUTOR_SESSION', interactionId: reviewingId, rating: Number(rating), comment }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Your review could not be submitted.');
      setReviewingId('');
      setComment('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your review could not be submitted.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <header className="border-b border-line pb-4">
        <h1 className="font-serif text-2xl font-bold">Sessions</h1>
        <p className="text-sm text-muted mt-1">Your tutor requests and completed sessions.</p>
      </header>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      {loading ? (
        <p className="text-sm text-muted" role="status">Loading sessions…</p>
      ) : items.length === 0 ? (
        <EmptyState variant="search" action={<p className="text-sm text-muted">When you request a tutor session, you’ll find it here.</p>} />
      ) : (
        <ul className="list-none p-0 m-0 divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{item.courseName}</p>
                  <p className="text-xs text-muted mt-1">{item.isStudent ? 'Tutor' : 'Student'}: {item.tutorName}</p>
                  <p className="text-xs text-muted mt-1">{new Date(item.scheduledAt).toLocaleString()} · {item.durationMinutes} min</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-muted border border-line px-2 py-1">{BOOKING_LABEL[item.status]}</span>
                  <p className="text-sm font-semibold tabular-nums mt-2">Rs. {(item.amountMinor / 100).toFixed(0)}</p>
                </div>
              </div>
              {item.status === 'PENDING' && !item.isStudent && (
                <div className="flex flex-wrap gap-2 mt-3">
                  <Button size="sm" disabled={busy} onClick={() => void setStatus(item.id, 'ACCEPTED')}>Accept</Button>
                  <Button variant="secondary" size="sm" disabled={busy} onClick={() => void setStatus(item.id, 'REJECTED')}>Decline</Button>
                </div>
              )}
              {item.status === 'ACCEPTED' && (
                <Button variant="secondary" size="sm" disabled={busy} className="mt-3" onClick={() => void setStatus(item.id, 'COMPLETED')}>Mark session complete</Button>
              )}
              {item.status === 'COMPLETED' && item.isStudent && !item.hasReviewed && (
                <button type="button" className="block min-h-11 text-sm underline mt-2" onClick={() => setReviewingId(item.id)}>Review tutor</button>
              )}
              {reviewingId === item.id && (
                <form onSubmit={submitReview} className="max-w-md mt-3 space-y-3 border-l-2 border-accent pl-4">
                  <Input label="Rating (1 to 5)" type="number" min="1" max="5" value={rating} onChange={(event) => setRating(event.target.value)} required />
                  <Textarea label="Your review" value={comment} onChange={(event) => setComment(event.target.value)} minLength={5} maxLength={1000} required />
                  <Button type="submit" size="sm" isLoading={busy}>Submit review</Button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
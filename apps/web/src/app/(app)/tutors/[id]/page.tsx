'use client';

import { use, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Avatar, Button, EmptyState, Rating, VerifiedStamp } from '@/components/ui';

interface TutorDetail {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  hourlyRateMinor: number;
  isAvailable: boolean;
  isVerifiedTutor: boolean;
  userName: string;
  userVerificationStatus: string;
  universityShortName: string;
  universityName: string;
  subjects: string[];
  avgRating: number | null;
  reviewCount: number;
}

export default function TutorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, csrfToken } = useAuth();
  const [tutor, setTutor] = useState<TutorDetail | null>(null);
  const [scheduledAt, setScheduledAt] = useState('');
  const [duration, setDuration] = useState('60');
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    fetch(`/api/tutors/${id}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Tutor profile could not be found.');
        setTutor(data.tutor);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Tutor profile could not be found.'))
      .finally(() => setLoading(false));
  }, [id]);

  async function requestSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      window.location.assign('/login');
      return;
    }
    setBooking(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/tutors/${id}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ scheduledAt, durationMinutes: Number(duration) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your session request could not be sent.');
      setNotice('Request sent. You’ll see the tutor’s response in Messages.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your session request could not be sent.');
    } finally {
      setBooking(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <Link href="/explore?tab=tutors" className="inline-flex items-center gap-2 min-h-11 text-sm text-muted underline">
        <ArrowLeft className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Tutors
      </Link>
      {loading ? (
        <p className="text-sm text-muted" role="status">Loading tutor profile…</p>
      ) : error && !tutor ? (
        <EmptyState variant="search" action={<p className="text-sm text-danger" role="alert">{error}</p>} />
      ) : tutor ? (
        <>
          <header className="flex items-start gap-4 border-b border-line pb-5">
            <Avatar name={tutor.userName} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl font-bold">{tutor.userName}</h1>
                {tutor.userVerificationStatus === 'VERIFIED' && <VerifiedStamp size="sm" />}
                {tutor.isVerifiedTutor && <span className="text-[10px] uppercase text-accent border border-accent px-1.5 py-1 -rotate-2">Tutor verified</span>}
              </div>
              <p className="text-sm text-muted mt-1">{tutor.universityName || tutor.universityShortName}</p>
              {tutor.avgRating !== null && <div className="mt-2"><Rating value={tutor.avgRating} count={tutor.reviewCount} /></div>}
            </div>
          </header>

          <section className="space-y-3">
            <h2 className="font-serif text-lg font-bold">{tutor.headline}</h2>
            <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">{tutor.bio}</p>
            <ul className="flex flex-wrap gap-x-3 gap-y-1 list-none p-0 m-0" aria-label="Subjects">
              {tutor.subjects.map((subject) => <li key={subject} className="text-xs text-muted">{subject}</li>)}
            </ul>
            <p className="text-sm font-semibold tabular-nums">Rs. {(tutor.hourlyRateMinor / 100).toFixed(0)} / hour</p>
          </section>

          <section className="border-t border-line pt-5" aria-labelledby="request-session-heading">
            <h2 id="request-session-heading" className="font-serif text-lg font-bold">Request a session</h2>
            {!tutor.isAvailable ? (
              <p className="text-sm text-muted mt-2">This tutor isn’t taking requests right now.</p>
            ) : (
              <form onSubmit={requestSession} className="mt-4 space-y-4">
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  Time that works for you
                  <input type="datetime-local" required min={new Date().toISOString().slice(0, 16)} value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} className="input min-h-11" />
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  Session length
                  <select value={duration} onChange={(event) => setDuration(event.target.value)} className="input min-h-11">
                    <option value="30">30 minutes</option>
                    <option value="60">1 hour</option>
                    <option value="90">90 minutes</option>
                  </select>
                </label>
                <p className="text-xs text-muted flex items-center gap-2"><CalendarDays className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />Your request is not confirmed until the tutor accepts.</p>
                {error && <p className="text-sm text-danger" role="alert">{error}</p>}
                {notice && <p className="text-sm text-ink" role="status">{notice}</p>}
                <Button type="submit" isLoading={booking}>Request session · Rs. {((tutor.hourlyRateMinor * Number(duration)) / 60 / 100).toFixed(0)}</Button>
              </form>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
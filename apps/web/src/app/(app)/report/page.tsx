'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Textarea } from '@/components/ui';
import { useAuth } from '@/context/auth-context';

const REASONS = [
  { id: 'unsafe', label: 'Unsafe or harmful content' },
  { id: 'harassment', label: 'Harassment or impersonation' },
  { id: 'copyright', label: 'Copyright or ownership concern' },
  { id: 'spam', label: 'Spam or misleading information' },
  { id: 'other', label: 'Something else' },
];

export default function ReportPage() {
  const router = useRouter();
  const { user, csrfToken } = useAuth();
  const [targetType, setTargetType] = useState('');
  const [targetId, setTargetId] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setTargetType(params.get('targetType') ?? '');
    setTargetId(params.get('targetId') ?? '');
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      router.push('/login');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ targetType, targetId, reason, details }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your report could not be submitted.');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your report could not be submitted.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <header className="border-b border-line pb-4">
        <h1 className="font-serif text-2xl font-bold">Report a concern</h1>
        <p className="text-sm text-muted mt-1">A moderator will review what you send.</p>
      </header>
      {submitted ? (
        <section className="border-l-2 border-accent pl-4 py-2" role="status">
          <h2 className="font-serif text-lg font-bold">Report submitted</h2>
          <p className="text-sm text-muted mt-1">Thanks for helping keep LearnLoop useful and safe.</p>
          <Link href="/home" className="inline-flex min-h-11 items-center text-sm underline mt-2">Back to Home</Link>
        </section>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <fieldset>
            <legend className="text-sm font-semibold mb-2">What happened?</legend>
            <div className="divide-y divide-line border-y border-line">
              {REASONS.map((option) => (
                <label key={option.id} className="flex items-center gap-3 min-h-11 py-2 text-sm">
                  <input type="radio" name="reason" value={option.id} checked={reason === option.id} onChange={() => setReason(option.id)} required className="h-4 w-4 accent-[var(--accent)]" />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
          <Textarea label="Anything else we should know?" value={details} onChange={(event) => setDetails(event.target.value)} maxLength={1000} hint="Don’t include passwords or private contact details." />
          {!targetId && <p className="text-sm text-danger">No report target was provided.</p>}
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" isLoading={busy} disabled={!targetId || !reason}>Submit report</Button>
            <Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}
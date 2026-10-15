'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button, Input } from '@/components/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'We could not process that request.');
      setMessage(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not process that request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="font-serif text-2xl font-bold text-ink">Reset your password</h1>
        <p className="text-sm text-muted mt-1">We’ll send a reset link if this email has an account.</p>
      </header>
      <form onSubmit={submit} className="space-y-4">
        <Input label="University email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        {message && <p className="text-sm text-ink" role="status">{message}</p>}
        <Button type="submit" isLoading={busy} className="w-full">Send reset link</Button>
      </form>
      <Link href="/login" className="text-sm text-ink underline">Back to sign in</Link>
    </section>
  );
}
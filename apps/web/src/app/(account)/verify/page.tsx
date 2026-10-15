'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/context/auth-context';

export default function VerifyEmailPage() {
  const router = useRouter();
  const { verifyOtp, resendOtp } = useAuth();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    setEmail(new URLSearchParams(window.location.search).get('email') ?? '');
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const result = await verifyOtp(email, otp);
    if (result.error) setError(result.error);
    else router.push('/onboarding');
    setBusy(false);
  }

  async function resend() {
    setResending(true);
    setError('');
    setNotice('');
    const result = await resendOtp(email);
    if (result.error) setError(result.error);
    else setNotice('If your email is registered, a new code is on its way.');
    setResending(false);
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="font-serif text-2xl font-bold text-ink">Check your inbox</h1>
        <p className="text-sm text-muted mt-1">Enter the 6-digit code we sent to your university email.</p>
      </header>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <Input label="Verification code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} />
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        {notice && <p className="text-sm text-ink" role="status">{notice}</p>}
        <Button type="submit" isLoading={busy} className="w-full">Verify email</Button>
      </form>
      <button type="button" onClick={resend} disabled={resending || !email} className="min-h-11 text-sm text-ink underline disabled:text-muted">
        {resending ? 'Sending…' : 'Send a new code'}
      </button>
      <p className="text-sm text-muted"><Link href="/login" className="text-ink underline">Back to sign in</Link></p>
    </section>
  );
}
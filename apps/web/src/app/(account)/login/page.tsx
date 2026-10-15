'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Button, Input } from '@/components/ui';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const result = await login(email, password);
    if (result.error) setError(result.error);
    else router.push('/home');
    setBusy(false);
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="font-serif text-2xl font-bold text-ink">Welcome back</h1>
        <p className="text-sm text-muted mt-1">Sign in to pick up where you left off.</p>
      </header>
      <form onSubmit={submit} className="space-y-4">
        <Input label="University email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <Button type="submit" isLoading={busy} className="w-full">
          Sign in <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
        </Button>
      </form>
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <Link href="/forgot-password" className="text-ink underline">Forgot password?</Link>
        <Link href="/signup" className="text-ink underline">Create an account</Link>
      </div>
    </section>
  );
}
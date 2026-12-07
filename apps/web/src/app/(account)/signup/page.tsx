'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Button, Input } from '@/components/ui';

export default function SignupPage() {
  const router = useRouter();
  const { signup, login } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }
    setBusy(true);
    const { error: signupError } = await signup({ fullName, email, password });
    const accountError = signupError ?? (await login(email, password)).error;
    if (accountError) setError(accountError);
    else router.replace('/onboarding');
    setBusy(false);
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="font-serif text-2xl font-bold text-ink">Create your account</h1>
        <p className="text-sm text-muted mt-1">You can verify your student status later from your profile.</p>
      </header>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Full name" autoComplete="name" required minLength={2} maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} />
        <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <Input label="Password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} hint="At least 10 characters. Avoid common or personal words." value={password} onChange={(event) => setPassword(event.target.value)} />
        <Input label="Confirm password" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <Button type="submit" isLoading={busy} className="w-full">Create account</Button>
      </form>
      <p className="text-sm text-muted">Already here? <Link href="/login" className="text-ink underline">Sign in</Link></p>
    </section>
  );
}

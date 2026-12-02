'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, FileText, LockKeyhole, LogOut, ShieldCheck } from 'lucide-react';
import { adminPath } from '../lib/admin-path';

interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: 'MODERATOR' | 'ADMIN';
}

interface TotpSetup {
  secret: string;
  otpauthUrl: string;
}

export default function AdminDashboardPage() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState<TotpSetup | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(adminPath('/api/auth/me'), { credentials: 'include' })
      .then(async (response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          setCsrfToken(data.csrfToken);
        }
      })
      .finally(() => setChecking(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const payload = setup
      ? { email, password, secret: setup.secret, totpCode: code }
      : { email, password, ...(code ? { totpCode: code } : {}) };
    try {
      const response = await fetch(adminPath(setup ? '/api/auth/setup-totp' : '/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (data.setupRequired) {
        setSetup({ secret: data.secret, otpauthUrl: data.otpauthUrl });
        setCode('');
      } else if (!response.ok) {
        setError(data.error || 'Sign in failed.');
      } else {
        const session = await fetch(adminPath('/api/auth/me'), { credentials: 'include' }).then((res) => res.json());
        setUser(data.user);
        setCsrfToken(session.csrfToken ?? '');
        setSetup(null);
        setPassword('');
        setCode('');
      }
    } catch {
      setError('The admin service could not be reached. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch(adminPath('/api/auth/logout'), {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken },
      credentials: 'include',
    });
    setUser(null);
    setCsrfToken('');
  }

  return (
    <div className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
      <header className="flex items-center justify-between gap-4 border-b border-line pb-4 mb-8">
        <div className="flex items-center gap-3">
          <span className="font-serif font-bold text-xl sm:text-2xl">LearnLoop</span>
          <span className="text-[10px] sm:text-xs uppercase px-2 py-1 bg-paper-2 border border-line font-mono">Admin & Moderation</span>
        </div>
        {user && (
          <button type="button" onClick={logout} className="inline-flex items-center gap-2 text-xs text-muted min-h-11">
            <LogOut className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Sign out
          </button>
        )}
      </header>

      {checking ? (
        <p className="text-sm text-muted" role="status">Checking your admin session…</p>
      ) : user ? (
        <main className="space-y-8">
          <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="text-xs text-muted">{user.fullName} · {user.role}</p>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-2">Moderation <span className="bg-accent-wash px-1">Console</span></h1>
              <p className="text-sm text-muted mt-2">Review student uploads and keep shared resources trustworthy.</p>
            </div>
            <span className="flex items-center gap-1.5 text-xs text-muted shrink-0">
              <LockKeyhole className="w-4 h-4 text-accent" strokeWidth={1.5} aria-hidden="true" /> TOTP active
            </span>
          </div>
          <a href={adminPath('/resources')} className="flex items-start gap-4 border-b border-line py-5 no-underline group max-w-2xl">
            <FileText className="w-5 h-5 text-ink mt-1" strokeWidth={1.5} aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-base font-semibold text-ink group-hover:text-accent">Resource review queue</span>
              <span className="block text-sm text-muted mt-1">Inspect scan status, approve clean uploads, or reject unsafe files.</span>
            </span>
            <ArrowRight className="w-4 h-4 text-muted mt-1" strokeWidth={1.5} aria-hidden="true" />
          </a>
          <a href={adminPath('/verifications')} className="flex items-start gap-4 border-b border-line py-5 no-underline group max-w-2xl">
            <ShieldCheck className="w-5 h-5 text-ink mt-1" strokeWidth={1.5} aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-base font-semibold text-ink group-hover:text-accent">Student verification</span>
              <span className="block text-sm text-muted mt-1">Review manual university identity requests.</span>
            </span>
            <ArrowRight className="w-4 h-4 text-muted mt-1" strokeWidth={1.5} aria-hidden="true" />
          </a>
          <a href={adminPath('/reports')} className="flex items-start gap-4 border-b border-line py-5 no-underline group max-w-2xl">
            <AlertTriangle className="w-5 h-5 text-ink mt-1" strokeWidth={1.5} aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-base font-semibold text-ink group-hover:text-accent">Reports queue</span>
              <span className="block text-sm text-muted mt-1">Review and resolve content or account reports.</span>
            </span>
            <ArrowRight className="w-4 h-4 text-muted mt-1" strokeWidth={1.5} aria-hidden="true" />
          </a>
          <a href={adminPath('/wses')} className="flex items-start gap-4 border-b border-line py-5 no-underline group max-w-2xl">
            <ShieldCheck className="w-5 h-5 text-ink mt-1" strokeWidth={1.5} aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-base font-semibold text-ink group-hover:text-accent">WSES security assessment</span>
              <span className="block text-sm text-muted mt-1">Review weighted SR coverage and ranked component scores.</span>
            </span>
            <ArrowRight className="w-4 h-4 text-muted mt-1" strokeWidth={1.5} aria-hidden="true" />
          </a>
        </main>
      ) : (
        <main className="max-w-md space-y-6">
          <div>
            <h1 className="font-serif text-2xl font-bold">Admin sign in</h1>
            <p className="text-sm text-muted mt-2">Use your moderator or admin account.</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-semibold">Email
              <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className="input mt-1" />
            </label>
            <label className="block text-sm font-semibold">Password
              <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="input mt-1" />
            </label>
            {setup && (
              <div className="border-l-2 border-accent pl-3 text-xs text-muted space-y-2">
                <p>Add this account to your authenticator app, then enter its current code.</p>
                <p className="break-all font-mono">{setup.secret}</p>
                <a href={setup.otpauthUrl} className="underline break-all">Open authenticator setup</a>
              </div>
            )}
            <label className="block text-sm font-semibold">Authenticator code
              <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className="input mt-1" />
            </label>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <button type="submit" disabled={busy} className="min-h-11 px-5 border border-ink bg-accent text-ink font-semibold btn-press disabled:opacity-60">
              {busy ? 'Checking…' : setup ? 'Enable TOTP and continue' : 'Sign in'}
            </button>
          </form>
        </main>
      )}
    </div>
  );
}
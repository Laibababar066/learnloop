'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, CreditCard, LoaderCircle } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Button, EmptyState, SegmentedTabs } from '@/components/ui';

interface CheckoutResource {
  id: string;
  title: string;
  priceMinor: number;
  status: string;
  course: { name: string };
  university: { shortName: string };
}

type PaymentState = 'review' | 'processing' | 'success' | 'failure';

const SANDBOX_OUTCOMES = [
  { id: 'success', label: 'Success' },
  { id: 'failure', label: 'Failure' },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { user, csrfToken } = useAuth();
  const [resourceId, setResourceId] = useState('');
  const [resource, setResource] = useState<CheckoutResource | null>(null);
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<PaymentState>('review');
  const [sandboxOutcome, setSandboxOutcome] = useState<'success' | 'failure'>('success');
  const [error, setError] = useState('');

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('resourceId') ?? '';
    setResourceId(id);
    if (!id) {
      setError('Choose a resource before checkout.');
      setLoading(false);
      return;
    }
    fetch(`/api/resources/${id}`, { credentials: 'include' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'This resource is not available.');
        setResource(data.resource);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'This resource is not available.'))
      .finally(() => setLoading(false));
  }, []);

  async function confirmSandboxPayment() {
    if (!user) {
      router.push('/login');
      return;
    }
    if (!resource) return;
    setState('processing');
    setError('');
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({
          resourceId,
          idempotencyKey: crypto.randomUUID(),
          sandboxOutcome,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The sandbox payment failed.');
      if (data.status === 'FAILED') {
        setState('failure');
        setError(data.message || 'The sandbox payment did not go through.');
      } else {
        setState(data.status === 'PROCESSING' ? 'processing' : 'success');
      }
    } catch (err) {
      setState('failure');
      setError(err instanceof Error ? err.message : 'The sandbox payment failed.');
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <header className="border-b border-line pb-4">
        <h1 className="font-serif text-2xl font-bold">Sandbox checkout</h1>
        <p className="text-sm text-muted mt-1">This is a simulated transaction. No real payment is taken.</p>
      </header>
      {loading ? (
        <p className="text-sm text-muted" role="status">Loading secure checkout…</p>
      ) : error && !resource ? (
        <EmptyState variant="search" action={<p className="text-sm text-danger" role="alert">{error}</p>} />
      ) : resource ? (
        state === 'processing' ? (
          <section className="space-y-3" role="status">
            <LoaderCircle className="w-6 h-6 animate-spin text-ink" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="font-serif text-lg font-bold">Payment processing</h2>
            <p className="text-sm text-muted">Keep this page open while the sandbox confirms your transaction.</p>
          </section>
        ) : state === 'success' ? (
          <section className="border-l-2 border-accent pl-4 py-3 space-y-3" role="status">
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-accent" strokeWidth={1.5} aria-hidden="true" />
              <h2 className="font-serif text-lg font-bold">Payment complete & unlocked!</h2>
            </div>
            <p className="text-sm text-muted">
              The notes have been unlocked and added to your library. You can download the PDF right away.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={`/resources/${resourceId}`}
                className="btn-primary inline-flex min-h-11 items-center px-4 text-xs font-semibold no-underline"
              >
                Download resource now &rarr;
              </Link>
              <Link
                href="/library?tab=purchased"
                className="btn-secondary inline-flex min-h-11 items-center px-4 text-xs font-semibold no-underline"
              >
                Go to purchased library
              </Link>
            </div>
          </section>
        ) : (
          <section className="space-y-5">
            <div className="border-b border-line pb-4">
              <p className="text-xs text-muted">{resource.university.shortName} · {resource.course.name}</p>
              <h2 className="font-serif text-lg font-bold mt-1">{resource.title}</h2>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm text-muted">Total</span>
              <span className="text-xl font-bold tabular-nums">Rs. {(resource.priceMinor / 100).toFixed(0)}</span>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold">Sandbox outcome</p>
              <SegmentedTabs tabs={SANDBOX_OUTCOMES} activeId={sandboxOutcome} onChange={(value) => setSandboxOutcome(value as 'success' | 'failure')} />
            </div>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <Button onClick={() => void confirmSandboxPayment()} className="w-full">
              <CreditCard className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              {state === 'failure' ? 'Try sandbox payment again' : 'Confirm sandbox payment'}
            </Button>
            <p className="text-xs text-muted">Price comes from the resource listing. Client-supplied amounts are not used.</p>
          </section>
        )
      ) : null}
    </div>
  );
}
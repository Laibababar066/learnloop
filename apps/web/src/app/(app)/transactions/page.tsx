'use client';

import { useCallback, useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { EmptyState, ResourceRowSkeleton } from '@/components/ui';

interface TransactionItem {
  id: string;
  amountMinor: number;
  status: string;
  type: string;
  createdAt: string;
  title: string;
}

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  SUCCEEDED: 'Complete',
  FAILED: 'Failed',
  REVERSED: 'Reversed',
};

export default function TransactionsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [items, setItems] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/me/transactions', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Transactions could not be loaded.');
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transactions could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) void load();
    else if (!authLoading) setLoading(false);
  }, [authLoading, user, load]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <header className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="font-serif text-2xl font-bold">Transactions</h1>
          <p className="text-sm text-muted mt-1">Sandbox activity and resource access.</p>
        </div>
        <button type="button" onClick={() => void load()} aria-label="Refresh transactions" className="min-w-11 min-h-11 flex items-center justify-center text-muted">
          <RotateCw className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </header>
      {loading ? (
        <div className="space-y-2"><ResourceRowSkeleton /><ResourceRowSkeleton /></div>
      ) : error ? (
        <p className="text-sm text-danger" role="alert">{error}</p>
      ) : items.length === 0 ? (
        <EmptyState variant="library" action={<p className="text-sm text-muted">Your completed and pending sandbox activity will appear here.</p>} />
      ) : (
        <ul className="list-none p-0 m-0 divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 py-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{item.title}</p>
                <p className="text-xs text-muted mt-1">{item.type.replaceAll('_', ' ').toLowerCase()} · {new Date(item.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-semibold tabular-nums">Rs. {(item.amountMinor / 100).toFixed(0)}</p>
                <p className="text-xs text-muted">{STATUS_LABEL[item.status] ?? item.status}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
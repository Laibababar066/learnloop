'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageSquare, RotateCw } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Avatar, EmptyState, ResourceRowSkeleton } from '@/components/ui';

interface ConversationItem {
  id: string;
  title: string;
  participantName: string;
  lastMessage: string;
  updatedAt: string;
  unreadCount: number;
}

export default function MessagesPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [items, setItems] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/conversations', { credentials: 'include' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Your messages could not be loaded.');
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your messages could not be loaded.');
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
      <header className="border-b border-line pb-4">
        <h1 className="font-serif text-2xl font-bold text-ink">Messages</h1>
        <p className="text-sm text-muted mt-1">Private chats after a request is accepted.</p>
      </header>
      {!user && !authLoading ? (
        <EmptyState variant="messages" action={<Link href="/login" className="btn-primary inline-flex min-h-11 items-center px-4 no-underline">Sign in to view messages</Link>} />
      ) : loading ? (
        <div className="space-y-2" aria-label="Loading conversations">
          <ResourceRowSkeleton />
          <ResourceRowSkeleton />
        </div>
      ) : error ? (
        <div className="flex items-center justify-between gap-4 border-l-2 border-danger pl-3 py-2">
          <p className="text-sm text-danger" role="alert">{error}</p>
          <button type="button" onClick={() => void load()} className="min-h-11 px-3 text-sm underline">
            <RotateCw className="w-4 h-4 inline mr-1" strokeWidth={1.5} aria-hidden="true" />Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState variant="messages" action={<p className="text-sm text-muted">Accept a help response or book a tutor session to start a private conversation.</p>} />
      ) : (
        <ul className="list-none p-0 m-0 divide-y divide-line">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={`/messages/${item.id}`} className="flex items-center gap-3 py-4 no-underline group min-h-[76px]">
                <Avatar name={item.participantName} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-sm text-ink group-hover:text-accent truncate">{item.participantName}</span>
                    <time className="text-[11px] text-muted tabular-nums shrink-0" dateTime={item.updatedAt}>
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </time>
                  </span>
                  <span className="block text-xs text-muted mt-0.5 truncate">{item.title}</span>
                  <span className="block text-xs text-muted mt-1 truncate">{item.lastMessage || 'Conversation started'}</span>
                </span>
                {item.unreadCount > 0 && <span className="sr-only">{item.unreadCount} unread messages</span>}
                <MessageSquare className="w-4 h-4 text-muted shrink-0" strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
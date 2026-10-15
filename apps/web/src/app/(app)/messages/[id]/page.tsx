'use client';

import { useCallback, useEffect, use, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCw, Send } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Avatar, Button, EmptyState, Textarea } from '@/components/ui';

interface ThreadMessage {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
}

interface ThreadData {
  id: string;
  title: string;
  participant: { id: string; fullName: string };
  messages: ThreadMessage[];
}

export default function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, csrfToken, isLoading: authLoading } = useAuth();
  const [thread, setThread] = useState<ThreadData | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadThread = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/conversations/${id}`, { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 403 || response.status === 404) {
          throw new Error('This conversation isn’t available to your account.');
        }
        throw new Error(data.error || 'This conversation could not be loaded.');
      }
      setThread(data.conversation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'This conversation could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!authLoading && user) void loadThread();
  }, [authLoading, user, loadThread]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = message.trim();
    if (!content || content.length > 2000) return;
    setSending(true);
    setError('');
    try {
      const response = await fetch(`/api/conversations/${id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ content }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your message could not be sent.');
      setMessage('');
      await loadThread();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your message could not be sent.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 md:py-8 flex flex-col min-h-[calc(100dvh-9rem)]">
      <Link href="/messages" className="inline-flex items-center gap-2 text-sm text-muted underline min-h-11 w-fit">
        <ArrowLeft className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" /> Messages
      </Link>

      {loading ? (
        <p className="text-sm text-muted mt-8" role="status">Loading conversation…</p>
      ) : error && !thread ? (
        <div className="mt-8">
          <EmptyState variant="messages" action={<p className="text-sm text-danger" role="alert">{error}</p>} />
        </div>
      ) : thread ? (
        <>
          <header className="flex items-center gap-3 border-b border-line py-4">
            <Avatar name={thread.participant.fullName} size="md" />
            <div className="min-w-0 flex-1">
              <h1 className="font-semibold text-ink truncate">{thread.participant.fullName}</h1>
              <p className="text-xs text-muted truncate">{thread.title}</p>
            </div>
            <button type="button" onClick={() => void loadThread()} aria-label="Refresh conversation" className="min-w-11 min-h-11 flex items-center justify-center text-muted">
              <RotateCw className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </header>

          <ol className="flex-1 list-none p-0 m-0 py-4 space-y-4" aria-label="Messages">
            {thread.messages.map((item) => {
              const own = item.senderId === user?.id;
              return (
                <li key={item.id} className={`max-w-[88%] ${own ? 'ml-auto text-right' : 'mr-auto'}`}>
                  <div className={`inline-block text-left border border-line px-3 py-2 ${own ? 'bg-paper-2' : 'bg-paper'}`}>
                    <p className="text-sm text-ink whitespace-pre-wrap break-words">{item.content}</p>
                  </div>
                  <time className="block text-[10px] text-muted mt-1 tabular-nums" dateTime={item.createdAt}>
                    {new Date(item.createdAt).toLocaleString()}
                  </time>
                </li>
              );
            })}
          </ol>

          {error && <p className="text-sm text-danger mb-2" role="alert">{error}</p>}
          <form onSubmit={sendMessage} className="border-t border-line pt-4 flex items-end gap-3">
            <Textarea
              label="Your message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={2000}
              rows={2}
              className="min-h-[72px]"
              hint={`${message.length}/2000`}
            />
            <Button type="submit" aria-label="Send message" disabled={!message.trim()} isLoading={sending} className="shrink-0">
              <Send className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            </Button>
          </form>
        </>
      ) : null}
    </div>
  );
}
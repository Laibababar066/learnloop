import Link from 'next/link';
import { ShieldCheck, FileText, AlertTriangle, Lock } from 'lucide-react';

export default function AdminDashboardPage() {
  return (
    <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full px-6 py-8">
      {/* Admin Top Header */}
      <header className="flex items-center justify-between border-b border-line pb-4 mb-8">
        <div className="flex items-center space-x-3">
          <span className="font-serif font-bold text-2xl tracking-tight">LearnLoop</span>
          <span className="text-xs uppercase tracking-wider px-2 py-0.5 bg-paper-2 border border-line rounded font-mono">
            Admin & Moderation
          </span>
        </div>
        <div className="flex items-center space-x-4 text-xs font-mono text-muted">
          <span className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-accent" />
            2FA Active
          </span>
          <span className="border-l border-line pl-4">moderator@learnloop.pk</span>
        </div>
      </header>

      {/* Admin Content */}
      <main className="space-y-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-ink">
            Moderation <span className="bg-accent-wash px-1 rounded">Console</span>
          </h1>
          <p className="text-muted text-sm mt-1">
            Review pending student verifications, flagged course materials, and trust reports.
          </p>
        </div>

        {/* 3 Moderation Queues */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 bg-paper-2 border border-line rounded space-y-3">
            <div className="flex items-center justify-between">
              <ShieldCheck className="w-5 h-5 text-accent stroke-[1.5]" />
              <span className="text-xs font-mono bg-paper border border-line px-2 py-0.5 rounded font-bold">
                1 Pending
              </span>
            </div>
            <div>
              <h2 className="font-serif font-bold text-base text-ink">Student Verifications</h2>
              <p className="text-xs text-muted mt-1">Verify university emails & student ID cards</p>
            </div>
            <Link
              href="/verifications"
              className="inline-block text-xs font-semibold text-accent underline decoration-line pt-2"
            >
              Open verification queue &rarr;
            </Link>
          </div>

          <div className="p-5 bg-paper-2 border border-line rounded space-y-3">
            <div className="flex items-center justify-between">
              <FileText className="w-5 h-5 text-accent stroke-[1.5]" />
              <span className="text-xs font-mono bg-paper border border-line px-2 py-0.5 rounded font-bold">
                0 Pending
              </span>
            </div>
            <div>
              <h2 className="font-serif font-bold text-base text-ink">Resource Review Queue</h2>
              <p className="text-xs text-muted mt-1">Check post-scan academic uploads</p>
            </div>
            <Link
              href="/resources"
              className="inline-block text-xs font-semibold text-accent underline decoration-line pt-2"
            >
              Open review queue &rarr;
            </Link>
          </div>

          <div className="p-5 bg-paper-2 border border-line rounded space-y-3">
            <div className="flex items-center justify-between">
              <AlertTriangle className="w-5 h-5 text-accent stroke-[1.5]" />
              <span className="text-xs font-mono bg-paper border border-line px-2 py-0.5 rounded font-bold">
                0 Reports
              </span>
            </div>
            <div>
              <h2 className="font-serif font-bold text-base text-ink">User & Content Reports</h2>
              <p className="text-xs text-muted mt-1">Handle student disputes & policy violations</p>
            </div>
            <Link
              href="/reports"
              className="inline-block text-xs font-semibold text-accent underline decoration-line pt-2"
            >
              Open reports log &rarr;
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

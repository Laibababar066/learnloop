import Link from 'next/link';
import { BookOpen, Users, HelpCircle, Sparkles, Compass, MessageSquare, User, ArrowRight } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-4 py-6 pb-24 md:pb-8">
      {/* Desktop Header */}
      <header className="hidden md:flex items-center justify-between border-b border-line pb-4 mb-8">
        <div className="flex items-center space-x-3">
          <span className="font-serif font-bold text-2xl tracking-tight">LearnLoop</span>
          <span className="text-xs uppercase tracking-wider px-2 py-0.5 border border-line bg-paper-2 rounded -rotate-2">
            Campus Network
          </span>
        </div>
        <nav className="flex items-center space-x-6 text-sm font-medium">
          <Link href="/" className="text-ink font-semibold border-b-2 border-accent pb-0.5">Home</Link>
          <Link href="/explore" className="text-muted hover:text-ink transition-colors">Explore</Link>
          <Link href="/help" className="text-muted hover:text-ink transition-colors">Help</Link>
          <Link href="/messages" className="text-muted hover:text-ink transition-colors">Messages</Link>
          <Link href="/profile" className="text-muted hover:text-ink transition-colors">Profile</Link>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="space-y-8">
        <div className="space-y-2">
          <div className="inline-block relative">
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-ink leading-tight">
              Kya chahiye <span className="relative z-10 px-1 bg-accent-wash rounded">aaj?</span>
            </h1>
          </div>
          <p className="text-muted text-sm md:text-base">
            Verified study resources and peer help across Pakistani universities.
          </p>
        </div>

        {/* 4 Core Actions */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <Link
            href="/explore?tab=notes"
            className="p-4 bg-paper-2 border border-line rounded hover:border-ink transition-colors group flex flex-col justify-between h-32"
          >
            <BookOpen className="w-5 h-5 text-accent stroke-[1.5]" />
            <div>
              <h2 className="font-semibold text-sm sm:text-base text-ink flex items-center justify-between">
                Find notes
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h2>
              <p className="text-xs text-muted mt-0.5">Exam summaries & past papers</p>
            </div>
          </Link>

          <Link
            href="/explore?tab=tutors"
            className="p-4 bg-paper-2 border border-line rounded hover:border-ink transition-colors group flex flex-col justify-between h-32"
          >
            <Users className="w-5 h-5 text-accent stroke-[1.5]" />
            <div>
              <h2 className="font-semibold text-sm sm:text-base text-ink flex items-center justify-between">
                Find a tutor
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h2>
              <p className="text-xs text-muted mt-0.5">Verified senior students</p>
            </div>
          </Link>

          <Link
            href="/help/new"
            className="p-4 bg-paper-2 border border-line rounded hover:border-ink transition-colors group flex flex-col justify-between h-32"
          >
            <HelpCircle className="w-5 h-5 text-accent stroke-[1.5]" />
            <div>
              <h2 className="font-semibold text-sm sm:text-base text-ink flex items-center justify-between">
                Ask for help
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h2>
              <p className="text-xs text-muted mt-0.5">Get answers from peers</p>
            </div>
          </Link>

          <Link
            href="/explore?tab=skills"
            className="p-4 bg-paper-2 border border-line rounded hover:border-ink transition-colors group flex flex-col justify-between h-32"
          >
            <Sparkles className="w-5 h-5 text-accent stroke-[1.5]" />
            <div>
              <h2 className="font-semibold text-sm sm:text-base text-ink flex items-center justify-between">
                Explore skills
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h2>
              <p className="text-xs text-muted mt-0.5">Code, tools & interview prep</p>
            </div>
          </Link>
        </div>

        {/* Hand-drawn Loop Separator */}
        <div className="py-2 flex justify-center">
          <svg className="w-48 h-6 text-line" viewBox="0 0 200 24" fill="none">
            <path
              d="M 5,12 Q 50,2 100,12 T 195,12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Recommended Items (Max 3) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-serif font-bold text-ink">Recommended for you</h2>
            <Link href="/explore" className="text-xs text-muted hover:text-ink underline decoration-line">
              View all
            </Link>
          </div>

          <div className="space-y-2">
            <div className="ruled-row pl-3 py-3 flex items-start justify-between bg-paper hover:bg-paper-2 transition-colors">
              <div>
                <span className="text-[11px] font-mono text-muted">FAST-NUCES · CS · Sem 3</span>
                <h3 className="font-medium text-sm text-ink mt-0.5">Trees & Graphs Complete Exam Summary</h3>
                <p className="text-xs text-muted">Binary Trees, AVL Rotations, Dijkstra with past exam patterns</p>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 bg-paper-2 border border-line rounded">Free</span>
            </div>

            <div className="ruled-row pl-3 py-3 flex items-start justify-between bg-paper hover:bg-paper-2 transition-colors">
              <div>
                <span className="text-[11px] font-mono text-muted">NUST · CS · Sem 4</span>
                <h3 className="font-medium text-sm text-ink mt-0.5">OS Process Synchronization & Deadlocks Cheat Sheet</h3>
                <p className="text-xs text-muted">Producer-Consumer, Dining Philosophers, Bankers Algorithm</p>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 bg-paper-2 border border-line rounded">Rs. 250</span>
            </div>

            <div className="ruled-row pl-3 py-3 flex items-start justify-between bg-paper hover:bg-paper-2 transition-colors">
              <div>
                <span className="text-[11px] font-mono text-muted">GIKI · SE · Sem 5</span>
                <h3 className="font-medium text-sm text-ink mt-0.5">Subnetting & TCP Sliding Window Visual Walkthrough</h3>
                <p className="text-xs text-muted">CIDR bit calculations and TCP congestion window graphs</p>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 bg-paper-2 border border-line rounded">Free</span>
            </div>
          </div>
        </section>

        {/* Open Help Requests (Max 3) */}
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-serif font-bold text-ink">Open Help Requests</h2>
            <Link href="/help" className="text-xs text-muted hover:text-ink underline decoration-line">
              Browse help
            </Link>
          </div>

          <div className="space-y-2">
            <div className="p-3 bg-paper-2 border border-line rounded flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono text-muted">FAST-NUCES · CS2001 (DSA)</span>
                <h3 className="text-sm font-medium text-ink">Help debugging Red-Black Tree rotation double-black case</h3>
              </div>
              <span className="text-[11px] px-2 py-0.5 border border-line rounded bg-paper">Open</span>
            </div>

            <div className="p-3 bg-paper-2 border border-line rounded flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono text-muted">COMSATS · CS3001 (OS)</span>
                <h3 className="text-sm font-medium text-ink">MLFQ priority boosting and CPU-bound process starvation</h3>
              </div>
              <span className="text-[11px] px-2 py-0.5 border border-line rounded bg-paper">1 response</span>
            </div>
          </div>
        </section>
      </main>

      {/* Mobile Bottom Navigation Bar (Fixed 360px+) */}
      <nav className="fixed md:hidden bottom-0 left-0 right-0 bg-paper border-t border-line px-4 py-2 flex items-center justify-around z-50">
        <Link href="/" className="flex flex-col items-center text-accent">
          <BookOpen className="w-5 h-5 stroke-[1.5]" />
          <span className="text-[10px] mt-1 font-medium">Home</span>
        </Link>
        <Link href="/explore" className="flex flex-col items-center text-muted hover:text-ink">
          <Compass className="w-5 h-5 stroke-[1.5]" />
          <span className="text-[10px] mt-1 font-medium">Explore</span>
        </Link>
        <Link href="/help" className="flex flex-col items-center text-muted hover:text-ink">
          <HelpCircle className="w-5 h-5 stroke-[1.5]" />
          <span className="text-[10px] mt-1 font-medium">Help</span>
        </Link>
        <Link href="/messages" className="flex flex-col items-center text-muted hover:text-ink">
          <MessageSquare className="w-5 h-5 stroke-[1.5]" />
          <span className="text-[10px] mt-1 font-medium">Messages</span>
        </Link>
        <Link href="/profile" className="flex flex-col items-center text-muted hover:text-ink">
          <User className="w-5 h-5 stroke-[1.5]" />
          <span className="text-[10px] mt-1 font-medium">Profile</span>
        </Link>
      </nav>
    </div>
  );
}

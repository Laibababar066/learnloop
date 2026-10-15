import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthProvider } from '@/context/auth-context';

export const metadata: Metadata = {
  title: 'LearnLoop · Account',
  description: 'Sign in or create your student account.',
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <main className="min-h-screen bg-paper flex flex-col items-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="inline-block mb-8 no-underline">
            <span className="font-serif text-2xl font-bold text-ink">LearnLoop</span>
          </Link>
          {children}
        </div>
      </main>
    </AuthProvider>
  );
}
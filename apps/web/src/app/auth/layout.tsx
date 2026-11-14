import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'LearnLoop · Account',
  description: 'Sign up, log in, or manage your LearnLoop account.',
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-[400px]">
        {/* Logo / brand */}
        <div className="text-center mb-8">
          <a href="/" className="inline-block">
            <h1 className="font-display text-2xl font-bold text-ink">
              Learn<span className="text-accent">Loop</span>
            </h1>
          </a>
        </div>

        {children}
      </div>
    </div>
  );
}

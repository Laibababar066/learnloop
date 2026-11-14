import { AuthProvider } from '@/context/auth-context';
import { AppNav } from './app-nav';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-paper flex flex-col">
        <AppNav />
        <main className="flex-1 pb-20 md:pb-8">{children}</main>
      </div>
    </AuthProvider>
  );
}

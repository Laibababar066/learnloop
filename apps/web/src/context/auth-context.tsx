'use client';

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';

interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  verificationStatus: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  csrfToken: string;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  signup: (data: {
    email: string;
    password: string;
    fullName: string;
  }) => Promise<{ error?: string }>;
  verifyOtp: (
    email: string,
    otp: string,
  ) => Promise<{ error?: string; isUniversityVerified?: boolean }>;
  resendOtp: (email: string) => Promise<{ error?: string; cooldownRemainingSeconds?: number }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setCsrfToken(data.csrfToken);
      } else {
        setUser(null);
        setCsrfToken('');
      }
    } catch {
      setUser(null);
      setCsrfToken('');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signup = useCallback(
    async (data: { email: string; password: string; fullName: string }) => {
      try {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(data),
        });

        const json = await res.json();
        if (!res.ok) {
          const fieldError = Object.values(json.fields || {}).flat().join(' ');
          return { error: json.error || fieldError || 'Signup failed.' };
        }
        return {};
      } catch {
        return { error: 'We couldn’t reach the account service. Try again.' };
      }
    },
    [],
  );

  const verifyOtp = useCallback(
    async (email: string, otp: string) => {
      try {
        const res = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
          credentials: 'include',
          body: JSON.stringify({ email, otp }),
        });

        const json = await res.json();
        if (!res.ok) return { error: json.error || 'Verification failed.' };
        await refresh();
        return { isUniversityVerified: json.isUniversityVerified };
      } catch {
        return { error: 'We couldn’t reach the verification service. Try again.' };
      }
    },
    [csrfToken, refresh],
  );

  const resendOtp = useCallback(async (email: string) => {
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ email }),
      });

      const json = await res.json();
      if (!res.ok) return { error: json.error, cooldownRemainingSeconds: json.cooldownRemainingSeconds };
      return {};
    } catch {
      return { error: 'We couldn’t reach the verification service. Try again.' };
    }
  }, [csrfToken]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const json = await res.json();
      if (!res.ok) return { error: json.error || 'Login failed.' };

      setUser(json.user);
      setCsrfToken(json.csrfToken);
      return {};
    } catch {
      return { error: 'We couldn’t reach the account service. Try again.' };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        credentials: 'include',
      });
    } catch {
      // Clear local state even if the server is unreachable.
    } finally {
      setUser(null);
      setCsrfToken('');
    }
  }, [csrfToken]);

  return (
    <AuthContext.Provider
      value={{ user, csrfToken, isLoading, login, signup, verifyOtp, resendOtp, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

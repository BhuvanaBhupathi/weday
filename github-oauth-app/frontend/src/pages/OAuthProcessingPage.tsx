import { useEffect, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function OAuthProcessingPage() {
  const { refreshAuth } = useAuth();
  const navigate = useNavigate();
  const [statusText, setStatusText] = useState('Verifying your GitHub OAuth session...');

  useEffect(() => {
    let cancelled = false;

    async function verifySession() {
      const user = await refreshAuth();
      if (cancelled) return;

      if (user) {
        setStatusText(`Authenticated as @${user.username}. Redirecting to dashboard...`);
        setTimeout(() => {
          if (!cancelled) navigate('/dashboard', { replace: true });
        }, 400);
      } else {
        navigate(
          '/auth/error?reason=session_verification_failed&message=Unable+to+verify+authenticated+session.',
          { replace: true },
        );
      }
    }

    void verifySession();
    return () => {
      cancelled = true;
    };
  }, [navigate, refreshAuth]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-slate-950">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          Completing Sign-In
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{statusText}</p>
        <div className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          <span>HTTP-Only Session Active</span>
        </div>
      </div>
    </div>
  );
}

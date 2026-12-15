import { Github, Lock, ShieldCheck } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/layout/Navbar';

export function LoginPage() {
  const { isAuthenticated, isLoading, loginWithGithub } = useAuth();

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white dark:bg-indigo-600">
              <Github className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Sign in to GitPulse
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Authorize access directly via GitHub OAuth 2.0. Only minimal read permissions are
              requested.
            </p>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
            <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>Protected Authorization Code Flow</span>
            </div>
            <p>
              We generate a cryptographic state parameter, verify it on callback, exchange the
              authorization code server-side, and issue an HTTP-only session cookie.
            </p>
          </div>

          <button
            type="button"
            onClick={loginWithGithub}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            <Github className="h-5 w-5" />
            <span>Continue with GitHub</span>
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Lock className="h-3.5 w-3.5" />
            <span>Tokens never leave the backend session store</span>
          </p>
        </div>
      </main>
    </div>
  );
}

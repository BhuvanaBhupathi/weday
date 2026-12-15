import { AlertOctagon, ArrowLeft, RefreshCw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/layout/Navbar';

const ERROR_TITLES: Record<string, string> = {
  access_denied: 'GitHub Authorization Cancelled',
  invalid_state: 'Security Check Failed (Invalid OAuth State)',
  state_expired: 'Authorization Request Expired',
  missing_code: 'Missing Authorization Code',
  oauth_not_configured: 'GitHub OAuth App Not Configured',
  oauth_token_exchange_failed: 'Token Exchange Failed',
  github_rate_limited: 'GitHub Rate Limit Reached',
};

export function AuthErrorPage() {
  const [searchParams] = useSearchParams();
  const { loginWithGithub } = useAuth();

  const reason = searchParams.get('reason') || 'oauth_failed';
  const message =
    searchParams.get('message') ||
    'Authentication could not be completed. Please try signing in again.';
  const title = ERROR_TITLES[reason] || 'Authentication Failed';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-8 shadow-sm dark:border-rose-900/60 dark:bg-slate-900 space-y-5">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <AlertOctagon className="h-6 w-6" />
            </div>
            <div>
              <span className="font-mono text-xs uppercase tracking-wider text-rose-600 dark:text-rose-400">
                {reason}
              </span>
              <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{title}</h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{message}</p>
            </div>
          </div>

          {reason === 'oauth_not_configured' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 space-y-1.5">
              <p className="font-semibold">Manual Setup Required:</p>
              <p>
                Create a GitHub OAuth App at{' '}
                <code className="font-mono">https://github.com/settings/developers</code>, set the
                callback URL to <code className="font-mono">http://localhost:5000/auth/github/callback</code>
                , and add <code className="font-mono">GITHUB_CLIENT_ID</code> and{' '}
                <code className="font-mono">GITHUB_CLIENT_SECRET</code> to{' '}
                <code className="font-mono">backend/.env</code>.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={loginWithGithub}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Try Again</span>
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Return Home</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

import { ArrowRight, FolderGit2, Github, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';

export function LandingPage() {
  const { isAuthenticated, loginWithGithub } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 text-center">
          <div className="mx-auto max-w-3xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              OAuth 2.0 Authorization Code Flow + PostgreSQL Sessions
            </span>

            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              Authenticate with GitHub{' '}
              <span className="text-indigo-600 dark:text-indigo-400">Securely</span>
            </h1>

            <p className="text-lg text-slate-600 dark:text-slate-400">
              Enterprise-grade GitHub OAuth 2.0 authentication with server-side token custody,
              CSRF-protected session rotation, persistent PostgreSQL storage, and live repository
              exploration.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={loginWithGithub}
                  className="inline-flex items-center gap-2.5 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                >
                  <Github className="h-5 w-5" />
                  <span>Login with GitHub</span>
                </button>
              )}

              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span>Inspect Auth Flow</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Feature Overview */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <KeyRound className="h-8 w-8 text-indigo-500" />
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                State-Verified OAuth 2.0
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Cryptographic random state verified in constant time, preventing CSRF attacks during
                authorization callbacks.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <Lock className="h-8 w-8 text-emerald-500" />
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                Zero Client-Side Tokens
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Access tokens are never stored in localStorage or exposed to browser JS. Sessions are
                backed by PostgreSQL and HTTP-only cookies.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <FolderGit2 className="h-8 w-8 text-sky-500" />
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                Live GitHub Explorer
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Browse authenticated profile metrics and search, filter, sort, and paginate across your
                GitHub repositories.
              </p>
            </div>
          </div>
        </section>

        {/* Security Guarantees */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Security Architecture Highlights
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 text-sm text-slate-600 dark:text-slate-400 sm:grid-cols-2 lg:grid-cols-4">
              <div>• Session ID regeneration post-login</div>
              <div>• Helmet & strict CORS allowlisting</div>
              <div>• Rate-limited OAuth & API endpoints</div>
              <div>• Session-bound CSRF header verification</div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

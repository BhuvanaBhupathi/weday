import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Compass className="h-6 w-6" />
          </div>
          <div>
            <p className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">404</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Page Not Found
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              The route you requested does not exist in this application.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </main>
    </div>
  );
}

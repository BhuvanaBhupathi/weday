import { Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-600 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-emerald-500" />
          <span>GitPulse — Secure GitHub OAuth 2.0 Reference Implementation</span>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white">
            Home
          </Link>
          <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">
            Login
          </Link>
          <Link to="/dashboard" className="hover:text-slate-900 dark:hover:text-white">
            Dashboard
          </Link>
        </div>
      </div>
    </footer>
  );
}

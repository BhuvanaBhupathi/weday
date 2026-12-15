import { LogOut, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';

export function SettingsPage() {
  const { user, sessionMeta, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logout();
    navigate('/');
  }

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Manage appearance preferences, OAuth session custody, and authentication security."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Theme Settings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Appearance</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Choose between light and dark interface themes.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                theme === 'light'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                theme === 'dark'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Dark Mode
            </button>
          </div>
        </section>

        {/* Session & Security Info */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Session & Token Security
            </h2>
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Authenticated Account</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white">
                @{user?.username}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Session Established</dt>
              <dd className="text-slate-900 dark:text-white">
                {sessionMeta?.authenticatedAt
                  ? new Date(sessionMeta.authenticatedAt).toLocaleString()
                  : 'Active'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Token Custody</dt>
              <dd className="text-slate-900 dark:text-white">PostgreSQL Server Store Only</dd>
            </div>
          </dl>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
            >
              <LogOut className="h-4 w-4" />
              <span>Terminate Session & Sign Out</span>
            </button>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

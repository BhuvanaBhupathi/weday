import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ProfileCard } from '../components/github/ProfileCard';

export function ProfilePage() {
  const { user, refreshProfileFromGitHub } = useAuth();
  const { showToast } = useToast();
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await refreshProfileFromGitHub();
    } catch (err) {
      showToast(
        'Refresh failed',
        err instanceof Error ? err.message : 'Unable to refresh GitHub profile.',
        'error',
      );
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <DashboardLayout
      title="GitHub Profile"
      subtitle="Verified user attributes synchronized directly from GitHub REST API."
      actions={
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh from GitHub</span>
        </button>
      }
    >
      {user && (
        <>
          <ProfileCard user={user} />

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Account Metadata
            </h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  GitHub User ID
                </dt>
                <dd className="mt-1 font-mono text-slate-900 dark:text-white">{user.githubId}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Username</dt>
                <dd className="mt-1 font-mono text-slate-900 dark:text-white">@{user.username}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Full Name
                </dt>
                <dd className="mt-1 text-slate-900 dark:text-white">
                  {user.name || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Email</dt>
                <dd className="mt-1 text-slate-900 dark:text-white">
                  {user.email || 'Private / Unavailable'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Location</dt>
                <dd className="mt-1 text-slate-900 dark:text-white">
                  {user.location || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Company</dt>
                <dd className="mt-1 text-slate-900 dark:text-white">
                  {user.company || 'Not specified'}
                </dd>
              </div>
            </dl>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

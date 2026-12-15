import { useEffect, useState } from 'react';
import { Activity, ArrowRight, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { githubService } from '../services/github.service';
import { GitHubRepository, RepoStatsSummary } from '../types';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ProfileCard } from '../components/github/ProfileCard';
import { RepoStats } from '../components/github/RepoStats';
import { RepoCard } from '../components/github/RepoCard';
import { Skeleton } from '../components/common/Skeleton';

export function DashboardPage() {
  const { user, sessionMeta, refreshProfileFromGitHub } = useAuth();
  const { showToast } = useToast();

  const [repos, setRepos] = useState<GitHubRepository[]>([]);
  const [stats, setStats] = useState<RepoStatsSummary>({
    totalRepos: user?.publicRepos ?? 0,
    totalStars: 0,
    totalForks: 0,
    publicCount: user?.publicRepos ?? 0,
    privateCount: 0,
  });
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoadingRepos(true);
      setRepoError(null);
      try {
        const res = await githubService.getRepositories({ sort: 'updated', page: 1, perPage: 6 });
        if (!active) return;
        setRepos(res.repositories);
        setStats(res.stats);
      } catch (err) {
        if (!active) return;
        setRepoError(err instanceof Error ? err.message : 'Unable to load repositories from GitHub.');
      } finally {
        if (active) setLoadingRepos(false);
      }
    }
    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  async function handleRefresh() {
    setSyncing(true);
    try {
      await refreshProfileFromGitHub();
      const res = await githubService.getRepositories({ sort: 'updated', page: 1, perPage: 6 });
      setRepos(res.repositories);
      setStats(res.stats);
    } catch (err) {
      showToast(
        'Sync failed',
        err instanceof Error ? err.message : 'Failed to refresh GitHub data.',
        'error',
      );
    } finally {
      setSyncing(false);
    }
  }

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle="Authenticated GitHub identity, repository overview, and recent repository updates."
      actions={
        <button
          type="button"
          onClick={handleRefresh}
          disabled={syncing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing...' : 'Sync GitHub'}</span>
        </button>
      }
    >
      {user && <ProfileCard user={user} />}

      <RepoStats stats={stats} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Repositories */}
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Recently Updated Repositories
            </h2>
            <Link
              to="/repositories"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              <span>View all</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingRepos ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-36 w-full" />
            </div>
          ) : repoError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
              {repoError}
            </div>
          ) : repos.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              No repositories found on your GitHub account.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {repos.map((repo) => (
                <RepoCard key={repo.id} repo={repo} />
              ))}
            </div>
          )}
        </section>

        {/* Session & Recent Activity Summary */}
        <aside className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Activity</h2>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <Activity className="mt-0.5 h-4 w-4 text-emerald-500 shrink-0" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-slate-900 dark:text-white">
                  OAuth 2.0 Session Active
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {sessionMeta?.authenticatedAt
                    ? `Signed in ${new Date(sessionMeta.authenticatedAt).toLocaleString()}`
                    : 'Verified HTTP-only PostgreSQL session'}
                </p>
              </div>
            </div>

            {repos.slice(0, 4).map((repo) => (
              <div
                key={repo.id}
                className="border-t border-slate-100 pt-3 text-xs dark:border-slate-800"
              >
                <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  Updated <span className="font-semibold">{repo.name}</span>
                </p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                  {new Date(repo.updatedAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </DashboardLayout>
  );
}

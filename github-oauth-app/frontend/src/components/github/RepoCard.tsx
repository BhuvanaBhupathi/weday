import { Clock, ExternalLink, GitFork, Lock, Globe, Star } from 'lucide-react';
import { GitHubRepository } from '../../types';

export function RepoCard({ repo }: { repo: GitHubRepository }) {
  const updatedFormatted = new Date(repo.updatedAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700">
      <div>
        <div className="flex items-start justify-between gap-2">
          <a
            href={repo.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
          >
            <span className="truncate">{repo.name}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" />
          </a>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
              repo.isPrivate
                ? 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
            }`}
          >
            {repo.isPrivate ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
            {repo.visibility}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
          {repo.description || 'No description provided for this repository.'}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        {repo.language && (
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            {repo.language}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <Star className="h-3.5 w-3.5" />
          {repo.stars}
        </span>
        <span className="inline-flex items-center gap-1">
          <GitFork className="h-3.5 w-3.5" />
          {repo.forks}
        </span>
        <span className="ml-auto inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          Updated {updatedFormatted}
        </span>
      </div>
    </article>
  );
}

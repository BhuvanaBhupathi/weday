import { FolderGit2, GitFork, Globe, Star } from 'lucide-react';
import { RepoStatsSummary } from '../../types';

export function RepoStats({ stats }: { stats: RepoStatsSummary }) {
  const cards = [
    { label: 'Accessible Repositories', value: stats.totalRepos, icon: FolderGit2 },
    { label: 'Total Stars', value: stats.totalStars, icon: Star },
    { label: 'Total Forks', value: stats.totalForks, icon: GitFork },
    { label: 'Public / Private', value: `${stats.publicCount} / ${stats.privateCount}`, icon: Globe },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-medium">{card.label}</span>
              <Icon className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{card.value}</p>
          </div>
        );
      })}
    </div>
  );
}

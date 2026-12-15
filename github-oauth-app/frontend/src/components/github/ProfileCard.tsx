import {
  Building2,
  Calendar,
  ExternalLink,
  FolderGit2,
  Mail,
  MapPin,
  Users,
} from 'lucide-react';
import { PublicUser } from '../../types';

export function ProfileCard({ user }: { user: PublicUser }) {
  const joinedDate = user.githubCreatedAt
    ? new Date(user.githubCreatedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.username}
            className="h-24 w-24 rounded-2xl border border-slate-200 object-cover dark:border-slate-700"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-indigo-100 text-2xl font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {user.username.slice(0, 2).toUpperCase()}
          </div>
        )}

        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {user.name || user.username}
              </h2>
              <p className="font-mono text-sm text-slate-500 dark:text-slate-400">
                @{user.username} · ID #{user.githubId}
              </p>
            </div>
            <a
              href={user.profileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <span>View on GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {user.bio && (
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{user.bio}</p>
          )}

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
            {user.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {user.email}
              </span>
            )}
            {user.company && (
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" />
                {user.company}
              </span>
            )}
            {user.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {user.location}
              </span>
            )}
            {joinedDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Joined GitHub {joinedDate}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <FolderGit2 className="h-4 w-4 text-indigo-500" />
              <strong className="text-slate-900 dark:text-white">{user.publicRepos}</strong> Public
              Repos
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <Users className="h-4 w-4 text-emerald-500" />
              <strong className="text-slate-900 dark:text-white">{user.followers}</strong> Followers
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">{user.following}</strong> Following
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

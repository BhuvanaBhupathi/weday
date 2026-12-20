'use client';

import React, { useEffect, useState } from 'react';
import {
  FolderKanban,
  LayoutGrid,
  List,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import {
  AvatarGroup,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageContainer,
  PageTitle,
  PrimaryButton,
  ProjectCard,
  ProgressRing,
  SecondaryButton,
  StatusBadge,
} from '../design-system';

interface BandSummary {
  bandId: string;
  progress: number;
  repoFullName: string | null;
  members: any[];
  taskCount: number;
  updatedAt?: string;
}

/**
 * Page 03 — Dedicated Projects Management view over real WEday Bands.
 */
export default function ProjectsView() {
  const { bands, setBands, activeBand, setActiveBand, setActiveTab } = useWorkspaceStore();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'WITH_REPO' | 'ACTIVE_TASKS'>('ALL');
  const [summaries, setSummaries] = useState<Record<string, BandSummary>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadSummaries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bands.length]);

  async function loadSummaries() {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.all(
        bands.map(async (b: any) => {
          const [dash, members, repo] = await Promise.all([
            api.get(`/intelligence/bands/${b.id}/dashboard`).catch(() => null),
            api.get(`/bands/${b.id}/members`).catch(() => []),
            api.get(`/github/bands/${b.id}/repository`).catch(() => null),
          ]);
          const progress = Number(dash?.widgets?.overallProgress ?? 0);
          const taskCount = Number(dash?.widgets?.activeTasks ?? 0);
          return [
            b.id,
            {
              bandId: b.id,
              progress,
              repoFullName: repo?.fullName || dash?.repo?.fullName || null,
              members: Array.isArray(members) ? members.map((m: any) => m.user || m) : [],
              taskCount,
              updatedAt: b.updatedAt || b.createdAt,
            },
          ] as const;
        }),
      );
      setSummaries(Object.fromEntries(results));
    } catch (err: any) {
      setError(err.message || 'Failed to inspect project summaries');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    try {
      const created = await api.post('/bands', {
        name: newName.trim(),
        description: newDesc.trim() || undefined,
      });
      setBands([created, ...bands]);
      setActiveBand(created);
      setCreateOpen(false);
      setNewName('');
      setNewDesc('');
      setActiveTab('overview');
    } catch (err: any) {
      setError(err.message || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  }

  const filtered = bands.filter((b: any) => {
    const matchesSearch =
      !search.trim() ||
      `${b.name} ${b.description || ''}`.toLowerCase().includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    const sum = summaries[b.id];
    if (filterMode === 'WITH_REPO') return Boolean(sum?.repoFullName);
    if (filterMode === 'ACTIVE_TASKS') return (sum?.taskCount ?? 0) > 0;
    return true;
  });

  return (
    <PageContainer>
      <PageTitle
        title="Projects"
        subtitle="Manage collaborative WEday Bands, GitHub links, members, and delivery progress"
        actions={
          <PrimaryButton onClick={() => setCreateOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            <span>New Project</span>
          </PrimaryButton>
        }
      />

      {/* Search, Status Filter & View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#A0A1B2] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full h-9 bg-white border border-[#E8E8F0] rounded-[9px] pl-9 pr-3 text-xs text-[#191927] placeholder-[#A0A1B2] outline-none focus:border-[#6C5CE7]"
            />
          </div>

          <div className="flex items-center gap-1 bg-white p-1 rounded-[10px] border border-[#E8E8F0] text-xs">
            {[
              { id: 'ALL', label: `All (${bands.length})` },
              { id: 'WITH_REPO', label: 'Connected Repo' },
              { id: 'ACTIVE_TASKS', label: 'Active Work' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id as any)}
                className={`h-7 px-3 rounded-[8px] font-medium transition-colors ${
                  filterMode === f.id
                    ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold'
                    : 'text-[#737487] hover:text-[#191927]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 bg-white p-1 rounded-[10px] border border-[#E8E8F0]">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`h-7 px-2.5 rounded-[8px] flex items-center gap-1 text-xs ${
              viewMode === 'grid' ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold' : 'text-[#737487]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="List view"
            className={`h-7 px-2.5 rounded-[8px] flex items-center gap-1 text-xs ${
              viewMode === 'list' ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold' : 'text-[#737487]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadSummaries} />}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-6 h-6" />}
          title="No matching projects"
          description="Create a new WEday Band workspace or clear your active search/filter criteria."
          action={
            <PrimaryButton onClick={() => setCreateOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              <span>Create Project</span>
            </PrimaryButton>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((b: any) => {
            const sum = summaries[b.id];
            return (
              <ProjectCard
                key={b.id}
                name={b.name}
                description={b.description}
                status={sum?.repoFullName ? 'ONLINE' : 'ACTIVE'}
                progress={sum?.progress ?? 0}
                repoFullName={sum?.repoFullName}
                members={sum?.members || []}
                updatedAt={sum?.updatedAt}
                isActive={activeBand?.id === b.id}
                onOpen={() => {
                  setActiveBand(b);
                  setActiveTab('overview');
                }}
                onSettings={() => {
                  setActiveBand(b);
                  setActiveTab('settings');
                }}
              />
            );
          })}
        </div>
      ) : (
        <div className="rounded-[16px] bg-white border border-[#E8E8F0] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F6FA] border-b border-[#E8E8F0] text-[#737487] uppercase font-mono">
              <tr>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Repository</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4">Progress</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5F6FA]">
              {filtered.map((b: any) => {
                const sum = summaries[b.id];
                return (
                  <tr key={b.id} className="hover:bg-[#F4F1FF]/50">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#191927]">{b.name}</p>
                      <p className="text-[11px] text-[#737487] truncate max-w-xs">{b.description || '—'}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#6C5CE7]">
                      {sum?.repoFullName || 'Not linked'}
                    </td>
                    <td className="py-3 px-4">
                      <AvatarGroup users={sum?.members || []} max={4} size="xs" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <ProgressRing value={sum?.progress ?? 0} size={24} strokeWidth={3} />
                        <span className="font-mono">{sum?.progress ?? 0}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={sum?.repoFullName ? 'ONLINE' : 'ACTIVE'} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <SecondaryButton
                        size="sm"
                        onClick={() => {
                          setActiveBand(b);
                          setActiveTab('overview');
                        }}
                      >
                        Open
                      </SecondaryButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Project Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-[#191927]/35 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E8E8F0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#191927]">New Project</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-[#737487]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#737487] mb-1">Project name</label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  placeholder="WEday Core"
                  className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#737487] mb-1">Description</label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  rows={3}
                  placeholder="What are we shipping?"
                  className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927] outline-none focus:border-[#6C5CE7] resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <SecondaryButton type="button" size="sm" onClick={() => setCreateOpen(false)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" size="sm" loading={creating}>
                  {creating ? 'Creating...' : 'Create Project'}
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageContainer>
  );
}

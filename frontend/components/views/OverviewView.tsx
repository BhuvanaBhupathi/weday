'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CheckSquare,
  FileText,
  FolderKanban,
  GitCommit,
  Plus,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import { WedaySparkLogo } from '../ui/weday-illustrations';
import { PrimaryButton, ProgressRing } from '../design-system';

function timeAgo(dateInput?: string) {
  if (!dateInput) return '';
  const diffMs = Date.now() - new Date(dateInput).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function formatActivityTitle(a: any): string {
  if (a?.summary) return String(a.summary);
  const payloadTitle =
    a?.payload?.title || a?.payload?.name || a?.payload?.message || a?.payload?.summary;
  const rawType = typeof a?.type === 'string' && a.type.trim() ? a.type : a?.action;
  const prettyType = rawType
    ? String(rawType)
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/^\w/, (c) => c.toUpperCase())
    : 'Workspace event';
  const actor = a?.user?.displayName || a?.user?.username;
  if (payloadTitle) return `${prettyType}: ${payloadTitle}`;
  if (a?.relatedArtifactType && actor) {
    return `${actor} · ${prettyType} (${String(a.relatedArtifactType).toLowerCase()})`;
  }
  return actor ? `${actor} · ${prettyType}` : prettyType;
}

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  IN_PROGRESS: { label: 'In progress', cls: 'bg-[#EEEAFE] text-[#6435E9]' },
  IN_REVIEW: { label: 'In review', cls: 'bg-[#FFF7ED] text-[#D97706]' },
  TODO: { label: 'To do', cls: 'bg-[#F3F4F8] text-[#737487]' },
  BACKLOG: { label: 'Refine', cls: 'bg-[#F3F4F8] text-[#737487]' },
  DONE: { label: 'Completed', cls: 'bg-[#ECFDF5] text-[#20C997]' },
};

export default function OverviewView() {
  const { user, bands, setBands, activeBand, setActiveBand, setActiveTab } = useWorkspaceStore();
  const [intel, setIntel] = useState<any | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const [windowDays, setWindowDays] = useState<7 | 30>(7);

  useEffect(() => {
    if (!activeBand) return;
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBand?.id]);

  async function loadDashboardData() {
    if (!activeBand) return;
    try {
      const [tasksData, intelData, actData] = await Promise.all([
        api.get(`/bands/${activeBand.id}/tasks`).catch(() => []),
        api.get(`/intelligence/bands/${activeBand.id}/dashboard`).catch(() => null),
        api.get(`/bands/${activeBand.id}/activity?limit=12`).catch(() => ({ data: [] })),
      ]);
      setTasks(Array.isArray(tasksData) ? tasksData : []);
      setIntel(intelData);
      const actList = Array.isArray(actData) ? actData : Array.isArray(actData?.data) ? actData.data : [];
      setActivities(actList);
    } catch (err) {
      console.error('Failed to load overview data', err);
    }
  }

  async function handleToggleTask(task: any) {
    if (!task?.id || togglingTaskId) return;
    const isDone = task.status === 'DONE';
    const nextStatus = isDone ? 'TODO' : 'DONE';
    setTogglingTaskId(task.id);
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    try {
      await api.patch(`/tasks/${task.id}`, { status: nextStatus });
      loadDashboardData();
    } catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t)));
      console.error('Failed to update task status', err);
    } finally {
      setTogglingTaskId(null);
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
      setIsNewModalOpen(false);
      setNewName('');
      setNewDesc('');
    } catch (err: any) {
      alert(err.message || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  }

  const widgets = intel?.widgets || {};
  const completedCount = tasks.filter((t) => t.status === 'DONE').length;
  const activeCount = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').length;
  const failedTestsCount = Number(widgets.failedTests ?? 0);
  const openRisks = intel?.openRisks || [];
  const recentCommits = intel?.recentCommits || [];
  const testRuns = intel?.testingAnalytics?.runs || [];
  const healthPct = widgets.projectHealth != null ? Number(widgets.projectHealth) : null;
  const taskCompletionPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  // Sort active tasks first so My Tasks surfaces actionable items cleanly
  const prioritizedTasks = [...tasks]
    .filter((t) => t.status !== 'CANCELLED')
    .sort((a, b) => {
      if (a.status === 'DONE' && b.status !== 'DONE') return 1;
      if (a.status !== 'DONE' && b.status === 'DONE') return -1;
      return 0;
    })
    .slice(0, 4);

  // Weekly activity computation from live workspace events
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  const weekCutoff = Date.now() - windowDays * 24 * 60 * 60 * 1000;
  [...tasks, ...testRuns, ...activities, ...recentCommits].forEach((item: any) => {
    const dt = item.createdAt || item.executedAt || item.committedAt || item.updatedAt;
    if (!dt) return;
    const ms = new Date(dt).getTime();
    if (ms >= weekCutoff) {
      const jsDay = new Date(ms).getDay();
      const monIdx = jsDay === 0 ? 6 : jsDay - 1;
      dayCounts[monIdx] += 1;
    }
  });
  const maxDayCount = Math.max(1, ...dayCounts);
  const peakDayIdx = dayCounts.indexOf(Math.max(...dayCounts));

  // Recent activity entries
  const timelineItems =
    activities.length > 0
      ? activities.slice(0, 4).map((a: any) => ({
          id: a.id,
          title: formatActivityTitle(a),
          meta: timeAgo(a.createdAt),
          kind: String(a.type || a.action || '').includes('COMMIT') ? 'commit' : 'doc',
        }))
      : [
          ...recentCommits.slice(0, 2).map((c: any) => ({
            id: c.sha,
            title: `Commit: ${c.message}`,
            meta: timeAgo(c.committedAt),
            kind: 'commit',
          })),
          ...tasks.slice(0, 2).map((t: any) => ({
            id: t.id,
            title: `Task · ${t.title}`,
            meta: timeAgo(t.updatedAt || t.createdAt),
            kind: 'task',
          })),
        ].slice(0, 4);

  const greetingName = (user?.displayName || user?.username || 'Engineer').split(' ')[0];
  const attentionText =
    activeCount === 0 && openRisks.length === 0
      ? `All tasks and risk checks in ${activeBand?.name || 'this workspace'} are up to date.`
      : `${activeCount} active task${activeCount === 1 ? '' : 's'} and ${openRisks.length} open risk${openRisks.length === 1 ? '' : 's'} need your attention.`;

  return (
    <div className="flex-1 p-5 md:p-6 overflow-y-auto bg-[#FAFAFC] text-[#111427] select-none">
      <div className="max-w-[1400px] mx-auto space-y-5">
        {/* 1. Personalized Hero Banner with Lavender Mountain Landscape */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="relative overflow-hidden rounded-[16px] bg-white border border-[#E8E8F0] shadow-[0_2px_12px_rgba(17,20,39,0.03)] min-h-[168px] flex items-center"
        >
          <img
            src="/hero-lavender-banner.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/15 md:via-white/85 md:to-transparent pointer-events-none"
          />

          <div className="relative z-10 w-full px-6 md:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <h1 className="text-2xl md:text-[30px] font-bold tracking-tight text-[#111427] leading-tight">
                {getGreeting()}, {greetingName}!
              </h1>
              <p className="text-sm text-[#4B5565]">{attentionText}</p>
              <div className="pt-1.5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="h-9 px-4 rounded-full bg-white/95 hover:bg-white border border-[#6435E9]/45 text-xs font-semibold text-[#6435E9] inline-flex items-center gap-1.5 shadow-xs transition-all"
                >
                  <span>Open task board</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(true)}
                  className="h-9 px-4 rounded-full bg-[#6435E9] hover:bg-[#5328D4] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New project</span>
                </button>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 2. Unified Statistics Strip */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.05 }}
          className="rounded-[16px] bg-white border border-[#E8E8F0] shadow-[0_2px_10px_rgba(17,20,39,0.025)] grid grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 lg:divide-x divide-[#F0F1F5]"
        >
          {/* Projects */}
          <div className="p-4 md:px-5 md:py-4 flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-[12px] bg-[#F4F1FF] text-[#6435E9] flex items-center justify-center shrink-0">
              <FolderKanban className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#737487] truncate">Projects</p>
              <p className="text-2xl font-bold text-[#111427] tabular-nums leading-tight mt-0.5">
                {bands.length}
              </p>
            </div>
          </div>

          {/* Active tasks */}
          <div className="p-4 md:px-5 md:py-4 flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-[12px] bg-[#EFF6FF] text-[#4C91E8] flex items-center justify-center shrink-0">
              <CheckSquare className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#737487] truncate">Active tasks</p>
              <p className="text-2xl font-bold text-[#111427] tabular-nums leading-tight mt-0.5">
                {activeCount}
              </p>
            </div>
          </div>

          {/* Completed */}
          <div className="p-4 md:px-5 md:py-4 flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-[12px] bg-[#ECFDF5] text-[#20C997] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#737487] truncate">Completed</p>
              <p className="text-2xl font-bold text-[#111427] tabular-nums leading-tight mt-0.5">
                {completedCount}
              </p>
            </div>
          </div>

          {/* Failed tests */}
          <div className="p-4 md:px-5 md:py-4 flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-[12px] bg-[#FEF2F2] text-[#EF6675] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#737487] truncate">Failed tests</p>
              <p className="text-2xl font-bold text-[#111427] tabular-nums leading-tight mt-0.5">
                {failedTestsCount}
              </p>
              <p className="text-[11px] text-[#737487] truncate">
                {testRuns.length > 0 ? `${testRuns.length} CI runs` : 'No CI runs'}
              </p>
            </div>
          </div>

          {/* Project health */}
          <div className="col-span-2 lg:col-span-1 p-4 md:px-5 md:py-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#737487] truncate">Project health</p>
              <p className="text-2xl font-bold text-[#111427] tabular-nums leading-tight mt-0.5">
                {healthPct != null ? `${healthPct}%` : 'N/A'}
              </p>
            </div>
            <ProgressRing
              value={healthPct ?? 0}
              size={52}
              strokeWidth={5.5}
              color="#20C997"
              trackColor="#E8E8F0"
            />
          </div>
        </motion.section>

        {/* 3. Main Split Grid: My Tasks (Left) + Weekly Activity (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Actionable My Tasks Card */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.1 }}
            className="lg:col-span-7 rounded-[16px] bg-white border border-[#E8E8F0] shadow-[0_2px_10px_rgba(17,20,39,0.025)] p-5 md:p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-[#111427]">My tasks</h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#EEEAFE] text-[#6435E9] text-xs font-semibold tabular-nums">
                    {tasks.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="text-xs font-semibold text-[#6435E9] hover:underline inline-flex items-center gap-1"
                >
                  <span>View all</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {prioritizedTasks.length > 0 ? (
                <div className="divide-y divide-[#F0F1F5]">
                  {prioritizedTasks.map((task) => {
                    const isDone = task.status === 'DONE';
                    const meta = STATUS_BADGE[task.status] || STATUS_BADGE.TODO;
                    return (
                      <div
                        key={task.id}
                        className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => handleToggleTask(task)}
                            disabled={togglingTaskId === task.id}
                            aria-label={isDone ? `Mark "${task.title}" active` : `Complete "${task.title}"`}
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              isDone
                                ? 'bg-[#20C997] border-[#20C997] text-white'
                                : 'border-[#CBD5E1] hover:border-[#6435E9] bg-white'
                            }`}
                          >
                            {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTab('tasks')}
                            className={`text-left text-sm font-medium truncate transition-colors ${
                              isDone
                                ? 'line-through text-[#A0A1B2]'
                                : 'text-[#111427] group-hover:text-[#6435E9]'
                            }`}
                          >
                            {task.title}
                          </button>
                        </div>

                        <span className={`px-2.5 py-1 rounded-[8px] text-[11px] font-medium shrink-0 ${meta.cls}`}>
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 text-center space-y-2">
                  <p className="text-xs text-[#737487]">No tasks tracked in {activeBand?.name || 'this Band'} yet.</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('tasks')}
                    className="text-xs font-semibold text-[#6435E9] hover:underline"
                  >
                    + Add your first task
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Progress Footer */}
            <div className="pt-2 flex items-center gap-3">
              <div className="flex-1 h-2 rounded-full bg-[#F1F2F6] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${taskCompletionPct}%` }}
                  transition={{ duration: 0.4 }}
                  className="h-full rounded-full bg-[#6435E9]"
                />
              </div>
              <span className="text-xs font-medium text-[#737487] tabular-nums shrink-0">
                {completedCount} of {tasks.length} completed
              </span>
            </div>
          </motion.section>

          {/* Simplified Weekly Activity Card */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.14 }}
            className="lg:col-span-5 rounded-[16px] bg-white border border-[#E8E8F0] shadow-[0_2px_10px_rgba(17,20,39,0.025)] p-5 md:p-6 flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#111427]">Weekly activity</h2>
              <select
                value={windowDays}
                onChange={(e) => setWindowDays(Number(e.target.value) as 7 | 30)}
                aria-label="Weekly analytics window"
                className="h-8 px-3 rounded-[10px] bg-white border border-[#E8E8F0] text-xs font-medium text-[#111427] outline-none focus:border-[#6435E9] cursor-pointer"
              >
                <option value={7}>This week</option>
                <option value={30}>Last 30 days</option>
              </select>
            </div>

            <div className="grid grid-cols-7 gap-2.5 items-end pt-2">
              {dayNames.map((day, idx) => {
                const count = dayCounts[idx];
                const isPeak = count > 0 && idx === peakDayIdx;
                const fillPct = count > 0 ? Math.max(22, Math.round((count / maxDayCount) * 100)) : 0;
                return (
                  <div key={day} className="flex flex-col items-center gap-2">
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isPeak ? 'font-bold text-[#111427]' : 'text-[#737487]'
                      }`}
                    >
                      {count}
                    </span>
                    <div className="w-full max-w-[30px] h-28 rounded-[10px] bg-[#F3F4F8] flex items-end overflow-hidden">
                      {fillPct > 0 && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${fillPct}%` }}
                          transition={{ duration: 0.35, delay: idx * 0.03 }}
                          className={`w-full rounded-[10px] ${
                            isPeak ? 'bg-[#6435E9]' : 'bg-[#8B7CF6]/65'
                          }`}
                        />
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-[#737487]">{day}</span>
                  </div>
                );
              })}
            </div>
          </motion.section>
        </div>

        {/* 4. Bottom Row: Recent Activity + AI Hub Intelligent Spotlight */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Recent Activity Card */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.18 }}
            className="lg:col-span-7 rounded-[16px] bg-white border border-[#E8E8F0] shadow-[0_2px_10px_rgba(17,20,39,0.025)] p-5 md:p-6 space-y-3"
          >
            <h2 className="text-base font-bold text-[#111427]">Recent activity</h2>
            {timelineItems.length > 0 ? (
              <div className="divide-y divide-[#F0F1F5]">
                {timelineItems.map((item) => (
                  <div key={item.id} className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-[10px] bg-[#F4F5F8] text-[#737487] flex items-center justify-center shrink-0">
                        {item.kind === 'commit' ? (
                          <GitCommit className="w-4 h-4" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-[#111427] truncate">{item.title}</span>
                    </div>
                    <span className="text-xs text-[#737487] font-mono shrink-0">{item.meta}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#737487] py-2">No recent workspace activity recorded yet.</p>
            )}
          </motion.section>

          {/* AI Hub Spotlight Banner */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.22 }}
            className="lg:col-span-5 rounded-[16px] bg-white border border-[#E8E8F0] shadow-[0_2px_10px_rgba(17,20,39,0.025)] px-6 py-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <WedaySparkLogo className="w-7 h-7 shrink-0" />
              <div className="min-w-0">
                <p className="text-base font-bold text-[#6435E9] truncate">AI Hub</p>
                <p className="text-xs text-[#737487] truncate">
                  {openRisks.length > 0
                    ? `${openRisks.length} open risk${openRisks.length === 1 ? '' : 's'} detected`
                    : `${widgets.aiRecommendedPending ?? 0} draft recommendation${(widgets.aiRecommendedPending ?? 0) === 1 ? '' : 's'}`}
                </p>
              </div>
            </div>

            <div className="h-8 w-px bg-[#E8E8F0] hidden sm:block shrink-0" />

            <button
              type="button"
              onClick={() => setActiveTab(openRisks.length > 0 ? 'risks' : 'intelligence')}
              className="text-sm font-semibold text-[#6435E9] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>
                {openRisks.length > 0
                  ? `Review ${openRisks.length} open risk${openRisks.length === 1 ? '' : 's'}`
                  : 'Open recommendations'}
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </motion.section>
        </div>
      </div>

      {/* New Project Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#111427]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E8F0] rounded-[16px] max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111427]">Create New Project</h3>
              <button onClick={() => setIsNewModalOpen(false)} className="text-[#737487] hover:text-[#111427]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-3">
              <div>
                <label className="block text-xs text-[#737487] mb-1">Project Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. WEday Core v2"
                  required
                  autoFocus
                  className="w-full bg-[#FAFAFC] border border-[#E8E8F0] rounded-xl px-3.5 py-2 text-xs text-[#111427] outline-none focus:border-[#6435E9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#737487] mb-1">Description (optional)</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Project scope and engineering objectives"
                  className="w-full bg-[#FAFAFC] border border-[#E8E8F0] rounded-xl px-3.5 py-2 text-xs text-[#111427] outline-none focus:border-[#6435E9]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="h-9 px-4 rounded-full border border-[#E8E8F0] text-xs text-[#737487] hover:text-[#111427]"
                >
                  Cancel
                </button>
                <PrimaryButton type="submit" disabled={creating || !newName.trim()}>
                  {creating ? 'Creating...' : 'Create Project'}
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  FolderKanban,
  GitCommit,
  Plus,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import {
  ActivityTimeline,
  ChartCard,
  MetricCard,
  ProgressRing,
  PrimaryButton,
  SecondaryButton,
} from '../design-system';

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
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function OverviewView() {
  const { user, bands, setBands, activeBand, setActiveBand, setActiveTab } = useWorkspaceStore();
  const [summary, setSummary] = useState<any | null>(null);
  const [intel, setIntel] = useState<any | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [concerns, setConcerns] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const [windowDays, setWindowDays] = useState<7 | 30>(7);

  useEffect(() => {
    if (!activeBand) return;
    loadDashboardData();
  }, [activeBand?.id]);

  async function loadDashboardData() {
    if (!activeBand) return;
    try {
      const [sumData, tasksData, concernsData, intelData, actData] = await Promise.all([
        api.get(`/bands/${activeBand.id}/memory/summary`).catch(() => null),
        api.get(`/bands/${activeBand.id}/tasks`).catch(() => []),
        api.get(`/bands/${activeBand.id}/concerns`).catch(() => []),
        api.get(`/intelligence/bands/${activeBand.id}/dashboard`).catch(() => null),
        api.get(`/bands/${activeBand.id}/activity?limit=12`).catch(() => ({ data: [] })),
      ]);
      setSummary(sumData);
      setTasks(Array.isArray(tasksData) ? tasksData : []);
      setConcerns(Array.isArray(concernsData) ? concernsData : []);
      setIntel(intelData);
      const actList = Array.isArray(actData) ? actData : Array.isArray(actData?.data) ? actData.data : [];
      setActivities(actList);
    } catch (err) {
      console.error('Failed to load overview data', err);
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
  const healthPct = widgets.projectHealth != null ? Number(widgets.projectHealth) : null;
  const progressPct =
    widgets.overallProgress != null
      ? Number(widgets.overallProgress)
      : tasks.length > 0
      ? Math.round((completedCount / tasks.length) * 100)
      : 0;

  const openRisks = intel?.openRisks || [];
  const recentCommits = intel?.recentCommits || [];
  const testRuns = intel?.testingAnalytics?.runs || [];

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

  const timelineItems =
    activities.length > 0
      ? activities.slice(0, 4).map((a: any) => ({
          id: a.id,
          title: formatActivityTitle(a),
          meta: timeAgo(a.createdAt),
          tone: String(a.type || a.action || '').includes('FAIL') ? ('warn' as const) : ('ok' as const),
        }))
      : [
          ...recentCommits.slice(0, 2).map((c: any) => ({
            id: c.sha,
            title: `Commit: ${c.message}`,
            meta: timeAgo(c.committedAt),
            tone: 'git' as const,
          })),
          ...tasks.slice(0, 2).map((t: any) => ({
            id: t.id,
            title: `Task [${t.status}]: ${t.title}`,
            meta: timeAgo(t.updatedAt || t.createdAt),
            tone: 'task' as const,
          })),
        ].slice(0, 4);

  const greetingName = (user?.displayName || user?.username || 'Engineer').split(' ')[0];

  return (
    <div className="flex-1 p-5 md:p-7 overflow-y-auto bg-[#F5F6FA] text-[#191927] select-none">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Top Greeting Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-2xl md:text-[28px] font-bold tracking-tight text-[#191927] truncate">
              {getGreeting()}, {greetingName}!
            </h1>
            <p className="text-xs md:text-sm text-[#737487] truncate">
              Let&apos;s make this week productive and impactful · {activeBand?.name} ·{' '}
              {intel?.repo?.fullName || 'No repository linked'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <svg viewBox="0 0 84 36" className="hidden lg:block w-20 h-9 opacity-80" fill="none">
              <path d="M4 26C18 32 32 24 44 16" stroke="#A0A1B2" strokeWidth="1.5" strokeDasharray="3 4" strokeLinecap="round" />
              <path d="M78 6L46 18L58 22L78 6ZM58 22L60 31L66 24" stroke="#191927" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>

            <select
              value={windowDays}
              onChange={(e) => setWindowDays(Number(e.target.value) as 7 | 30)}
              aria-label="Dashboard timeframe"
              className="h-9 px-3 rounded-[9px] bg-white border border-[#E8E8F0] text-xs font-medium text-[#191927] outline-none focus:border-[#6C5CE7]"
            >
              <option value={7}>This Week (7d)</option>
              <option value={30}>This Month (30d)</option>
            </select>

            <PrimaryButton onClick={() => setIsNewModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </PrimaryButton>
          </div>
        </div>

        {/* 5 Crisp Design-System MetricCards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <MetricCard
            label="Total Projects"
            value={bands.length}
            hint="Active workspaces"
            tone="success"
            icon={
              <span className="w-8 h-8 rounded-[10px] bg-[#EEEAFE] text-[#6C5CE7] flex items-center justify-center">
                <FolderKanban className="w-4 h-4" />
              </span>
            }
          />
          <MetricCard
            label="Active Tasks"
            value={activeCount}
            hint={`${widgets.aiRecommendedPending ?? 0} awaiting approval`}
            tone="info"
            icon={
              <span className="w-8 h-8 rounded-[10px] bg-[#EFF6FF] text-[#4C91E8] flex items-center justify-center">
                <CheckSquare className="w-4 h-4" />
              </span>
            }
          />
          <MetricCard
            label="Completed Tasks"
            value={completedCount}
            hint={`${tasks.length} total tracked`}
            tone="success"
            icon={
              <span className="w-8 h-8 rounded-[10px] bg-[#ECFDF5] text-[#2DBD85] flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            }
          />
          <MetricCard
            label="Failed Tests"
            value={failedTestsCount}
            hint={`Across ${testRuns.length} CI runs`}
            tone={failedTestsCount > 0 ? 'danger' : 'default'}
            icon={
              <span className="w-8 h-8 rounded-[10px] bg-[#FEE2E2] text-[#EF6675] flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </span>
            }
          />
          <MetricCard
            label="Project Health"
            value={healthPct != null ? `${healthPct}%` : 'Unavailable'}
            hint={`${openRisks.length} open risks`}
            tone="success"
            rightSlot={
              <ProgressRing
                value={healthPct ?? 0}
                size={52}
                strokeWidth={5}
                color="#2DBD85"
                trackColor="#E8E8F0"
              />
            }
          />
        </div>

        {/* Lower 3 Design-System ChartCards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <ChartCard
            className="lg:col-span-4 min-h-[260px]"
            title="Project Progress"
            rightSlot={
              <button onClick={() => setActiveTab('tasks')} className="text-xs text-[#6C5CE7] hover:underline font-medium">
                Task Board
              </button>
            }
          >
            <div className="flex items-center gap-6 py-3">
              <ProgressRing value={progressPct} size={104} strokeWidth={9} showLabel />
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-semibold text-[#191927]">Overall Progress</p>
                <p className={`text-xs font-mono font-medium ${failedTestsCount > 0 ? 'text-[#F3A63B]' : 'text-[#2DBD85]'}`}>
                  {tasks.length === 0 ? 'Awaiting tasks' : failedTestsCount > 0 ? 'Attention Needed' : 'On Track'}
                </p>
                <p className="text-xs text-[#737487] pt-1">
                  {completedCount}/{tasks.length} tasks done · {concerns.length} open gates
                </p>
              </div>
            </div>
            <SecondaryButton size="sm" onClick={() => setActiveTab('traceability')} className="w-full">
              <span>Inspect Traceability Matrix</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </SecondaryButton>
          </ChartCard>

          <ChartCard
            className="lg:col-span-4 min-h-[260px]"
            title="Recent Activity"
            rightSlot={
              <button
                onClick={() => setActiveTab('traceability')}
                className="text-xs text-[#6C5CE7] hover:underline font-medium flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            }
          >
            <ActivityTimeline items={timelineItems} />
          </ChartCard>

          <ChartCard
            className="lg:col-span-4 min-h-[260px] overflow-hidden"
            title="Weekly Overview"
            subtitle={`Commits, tasks & test runs (${windowDays}d)`}
            rightSlot={
              <button onClick={() => setActiveTab('intelligence')} className="text-xs text-[#6C5CE7] hover:underline font-medium">
                AI Hub
              </button>
            }
          >
            <div className="flex-1 grid grid-cols-7 gap-2 items-end pt-3 pb-1">
              {dayNames.map((day, idx) => {
                const count = dayCounts[idx];
                const isPeak = count > 0 && idx === peakDayIdx;
                const heightPct = count > 0 ? Math.max(18, Math.round((count / maxDayCount) * 100)) : 10;
                return (
                  <div key={day} className="flex flex-col items-center gap-1.5 h-full justify-end min-w-0">
                    {isPeak ? (
                      <span className="px-1.5 py-0.5 rounded bg-[#191927] text-white text-[10px] font-mono leading-none">
                        {count}
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-[#737487] h-4 leading-none flex items-center">
                        {count > 0 ? count : ''}
                      </span>
                    )}
                    <div className="w-full max-w-[24px] h-28 bg-[#F5F6FA] rounded-lg flex items-end p-0.5 overflow-hidden border border-[#E8E8F0]">
                      <div
                        className={`w-full rounded-md transition-all ${
                          isPeak
                            ? 'bg-[#6C5CE7]'
                            : count > 0
                            ? 'bg-[#8B7CF6]/55'
                            : 'bg-[#E8E8F0]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-[#737487]">{day}</span>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        </div>

        {/* Open Risks Strip */}
        {openRisks.length > 0 && (
          <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#D97706]" />
                <h2 className="text-sm font-semibold text-[#111827]">Active Project Risks ({openRisks.length})</h2>
              </div>
              <button
                onClick={() => setActiveTab('intelligence')}
                className="text-xs text-[#5B4BDF] hover:underline font-medium flex items-center gap-1"
              >
                <span>Open Risk Engine</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {openRisks.slice(0, 3).map((risk: any) => (
                <div key={risk.id} className="p-3 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#111827] truncate">{risk.title}</p>
                    <p className="text-[11px] font-mono text-[#6B7280] truncate mt-0.5">
                      {risk.affectedComponent} · {risk.isConfirmed ? 'confirmed' : 'observation'}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono shrink-0 bg-[#FEF3C7] text-[#D97706]">
                    {risk.severity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* New Project Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111827]">Create New Project Band</h3>
              <button onClick={() => setIsNewModalOpen(false)} className="text-[#6B7280] hover:text-[#111827]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-3">
              <div>
                <label className="block text-xs text-[#4B5565] mb-1">Project Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. WEday Core v2"
                  required
                  autoFocus
                  className="w-full bg-[#F5F6FA] border border-[#E5E7EB] rounded-xl px-3.5 py-2 text-xs text-[#111827] outline-none focus:border-[#6C5CE7]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B5565] mb-1">Description (optional)</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Project scope and engineering objectives"
                  className="w-full bg-[#F5F6FA] border border-[#E5E7EB] rounded-xl px-3.5 py-2 text-xs text-[#111827] outline-none focus:border-[#6C5CE7]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="h-9 px-4 rounded-full border border-[#E5E7EB] text-xs text-[#4B5565]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newName.trim()}
                  className="h-9 px-5 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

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

function timeAgo(dateInput?: string) {
  if (!dateInput) return '';
  const diffMs = Date.now() - new Date(dateInput).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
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

  // + New Project modal state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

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

  // Weekly 7-day real activity histogram (Mon..Sun of current window)
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  const weekCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  [...tasks, ...testRuns, ...activities, ...recentCommits].forEach((item: any) => {
    const dt = item.createdAt || item.executedAt || item.committedAt || item.updatedAt;
    if (!dt) return;
    const ms = new Date(dt).getTime();
    if (ms >= weekCutoff) {
      const jsDay = new Date(ms).getDay(); // 0=Sun..6=Sat
      const monIdx = jsDay === 0 ? 6 : jsDay - 1;
      dayCounts[monIdx] += 1;
    }
  });
  const maxDayCount = Math.max(1, ...dayCounts);

  // Build real timeline items if activity log is sparse
  const timelineItems =
    activities.length > 0
      ? activities.slice(0, 4).map((a: any) => ({
          id: a.id,
          title: a.summary || `${a.action} · ${a.targetType}`,
          meta: timeAgo(a.createdAt),
          tone: a.action?.includes('FAILED') ? 'warn' : 'ok',
        }))
      : [
          ...recentCommits.slice(0, 2).map((c: any) => ({
            id: c.sha,
            title: `Commit: ${c.message}`,
            meta: timeAgo(c.committedAt),
            tone: 'git',
          })),
          ...tasks.slice(0, 2).map((t: any) => ({
            id: t.id,
            title: `Task [${t.status}]: ${t.title}`,
            meta: timeAgo(t.updatedAt || t.createdAt),
            tone: 'task',
          })),
        ].slice(0, 4);

  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;
  const progressOffset = ringCirc - (Math.min(100, Math.max(0, progressPct)) / 100) * ringCirc;

  const miniRadius = 22;
  const miniCirc = 2 * Math.PI * miniRadius;
  const healthOffset =
    healthPct != null ? miniCirc - (Math.min(100, Math.max(0, healthPct)) / 100) * miniCirc : miniCirc;

  return (
    <div className="flex-1 p-6 md:p-8 overflow-y-auto bg-[#080912] text-[#F8FAFC] select-none">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top Greeting & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-white">
              {getGreeting()}, {user?.displayName || user?.username || 'Engineer'}
            </h1>
            <p className="text-xs md:text-sm text-[#94A3B8]">
              {activeBand?.name} · {intel?.repo?.fullName || 'No repository linked'} · PRD v
              {summary?.prd?.latestVersion ?? '1'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {bands.length > 0 && (
              <select
                value={activeBand?.id || ''}
                onChange={(e) => {
                  const found = bands.find((b) => b.id === e.target.value);
                  if (found) setActiveBand(found);
                }}
                className="h-9 px-3 rounded-xl bg-[#10121E] border border-[rgba(139,92,246,0.2)] text-xs text-[#F8FAFC] outline-none focus:border-[#8B5CF6]"
              >
                {bands.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#10121E]">
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] hover:from-[#7C3AED] hover:to-[#5B21B6] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-violet-900/40 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </button>
          </div>
        </div>

        {/* 5 KPI Cards Row matching Reference Screen 2 */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          <div className="p-4 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#A78BFA]">
                <FolderKanban className="w-4 h-4" />
              </span>
              <span className="text-xs text-[#94A3B8]">Total Projects</span>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-white">{bands.length}</p>
              <p className="text-[11px] font-mono text-[#64748B] mt-0.5">Active workspaces</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
                <CheckSquare className="w-4 h-4" />
              </span>
              <span className="text-xs text-[#94A3B8]">Active Tasks</span>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-white">{activeCount}</p>
              <p className="text-[11px] font-mono text-[#64748B] mt-0.5">
                {widgets.aiRecommendedPending ?? 0} awaiting approval
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 flex items-center justify-center text-[#22C55E]">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <span className="text-xs text-[#94A3B8]">Completed Tasks</span>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-white">{completedCount}</p>
              <p className="text-[11px] font-mono text-[#22C55E] mt-0.5">
                {tasks.length} total tracked
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B]">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <span className="text-xs text-[#94A3B8]">Failed Tests</span>
            </div>
            <div>
              <p
                className={`text-2xl font-semibold tabular-nums ${
                  failedTestsCount > 0 ? 'text-[#EF4444]' : 'text-white'
                }`}
              >
                {failedTestsCount}
              </p>
              <p className="text-[11px] font-mono text-[#64748B] mt-0.5">
                Across {testRuns.length} CI runs
              </p>
            </div>
          </div>

          <div className="col-span-2 md:col-span-1 p-4 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#94A3B8]">Project Health</p>
              <p className="text-2xl font-semibold tabular-nums text-white mt-1.5">
                {healthPct != null ? `${healthPct}%` : '--'}
              </p>
              <p className="text-[11px] font-mono text-[#22C55E] mt-0.5">
                {openRisks.length} open risks
              </p>
            </div>
            <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90 shrink-0">
              <circle cx="28" cy="28" r={miniRadius} fill="none" stroke="#1E2235" strokeWidth="5" />
              <circle
                cx="28"
                cy="28"
                r={miniRadius}
                fill="none"
                stroke="#22C55E"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={miniCirc}
                strokeDashoffset={healthOffset}
              />
            </svg>
          </div>
        </div>

        {/* Lower 3-Panel Row: Project Progress Donut | Recent Activity | Weekly Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 1. Project Progress Donut */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex flex-col justify-between min-h-[260px]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Project Progress</h2>
              <button
                onClick={() => setActiveTab('tasks')}
                className="text-xs text-[#A78BFA] hover:underline"
              >
                Task Board
              </button>
            </div>

            <div className="flex items-center gap-6 py-4">
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 112 112" className="w-28 h-28 -rotate-90">
                  <defs>
                    <linearGradient id="wedayDonutGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#22D3EE" />
                    </linearGradient>
                  </defs>
                  <circle cx="56" cy="56" r={ringRadius} fill="none" stroke="#1A1E30" strokeWidth="10" />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#wedayDonutGrad)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={progressOffset}
                  />
                </svg>
                <span className="absolute text-xl font-semibold tabular-nums text-white">
                  {progressPct}%
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium text-white">Overall Progress</p>
                <p
                  className={`text-xs font-mono ${
                    failedTestsCount > 0 ? 'text-[#F59E0B]' : 'text-[#22C55E]'
                  }`}
                >
                  {tasks.length === 0
                    ? 'Awaiting tasks'
                    : failedTestsCount > 0
                    ? 'Attention Needed'
                    : 'On Track'}
                </p>
                <p className="text-xs text-[#94A3B8] pt-1">
                  {completedCount}/{tasks.length} tasks completed · {concerns.length} open gates
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('traceability')}
              className="w-full h-9 rounded-xl bg-[#0B0D18] hover:bg-[#171B2C] border border-[rgba(255,255,255,0.08)] text-xs text-[#94A3B8] hover:text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Inspect Traceability Matrix</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 2. Recent Activity */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex flex-col justify-between min-h-[260px]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-white">Recent Activity</h2>
              <button
                onClick={() => setActiveTab('traceability')}
                className="text-xs text-[#94A3B8] hover:text-white flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5">
              {timelineItems.map((item: any) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-[#0B0D18] border border-[rgba(255,255,255,0.06)] flex items-center gap-3"
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      item.tone === 'git'
                        ? 'bg-[#3B82F6]/15 text-[#60A5FA]'
                        : item.tone === 'warn'
                        ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                        : 'bg-[#22C55E]/15 text-[#22C55E]'
                    }`}
                  >
                    {item.tone === 'git' ? (
                      <GitCommit className="w-3.5 h-3.5" />
                    ) : (
                      <Activity className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#F8FAFC] truncate">{item.title}</p>
                    <p className="text-[11px] font-mono text-[#64748B]">{item.meta || 'Recent'}</p>
                  </div>
                </div>
              ))}
              {timelineItems.length === 0 && (
                <div className="h-full flex items-center justify-center text-xs text-[#64748B] py-8">
                  No activity recorded in this Band yet
                </div>
              )}
            </div>
          </div>

          {/* 3. Weekly Overview Bar Chart */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex flex-col justify-between min-h-[260px]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-semibold text-white">Weekly Overview</h2>
                <p className="text-[11px] text-[#64748B]">Real commits, tasks &amp; test runs (7d)</p>
              </div>
              <button
                onClick={() => setActiveTab('intelligence')}
                className="text-xs text-[#A78BFA] hover:underline"
              >
                AI Hub
              </button>
            </div>

            <div className="flex-1 flex items-end justify-between gap-2.5 pt-4 pb-1 px-1">
              {dayNames.map((day, idx) => {
                const count = dayCounts[idx];
                const heightPct = count > 0 ? Math.max(16, Math.round((count / maxDayCount) * 100)) : 8;
                return (
                  <div key={day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[10px] font-mono text-[#94A3B8] tabular-nums">
                      {count > 0 ? count : ''}
                    </span>
                    <div className="w-full max-w-[26px] h-32 bg-[#0B0D18] rounded-lg flex items-end p-0.5 overflow-hidden border border-[rgba(255,255,255,0.05)]">
                      <div
                        className={`w-full rounded-md transition-all ${
                          count > 0
                            ? 'bg-gradient-to-t from-[#6D28D9] to-[#A78BFA]'
                            : 'bg-[#171B2C]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-[#64748B]">{day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Open Risks Strip (when risks exist) */}
        {openRisks.length > 0 && (
          <div className="p-5 rounded-2xl bg-[#10121E] border border-[rgba(139,92,246,0.16)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />
                <h2 className="text-sm font-semibold text-white">Active Project Risks ({openRisks.length})</h2>
              </div>
              <button
                onClick={() => setActiveTab('intelligence')}
                className="text-xs text-[#A78BFA] hover:underline flex items-center gap-1"
              >
                <span>Open Risk Engine</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {openRisks.slice(0, 3).map((risk: any) => (
                <div
                  key={risk.id}
                  className="p-3 rounded-xl bg-[#0B0D18] border border-[rgba(255,255,255,0.06)] flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">{risk.title}</p>
                    <p className="text-[11px] font-mono text-[#64748B] truncate mt-0.5">
                      {risk.affectedComponent} · {risk.isConfirmed ? 'confirmed' : 'observation'}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono shrink-0 ${
                      risk.severity === 'CRITICAL'
                        ? 'bg-[#EF4444]/15 text-[#EF4444]'
                        : risk.severity === 'HIGH'
                        ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                        : 'bg-[#171B2C] text-[#94A3B8]'
                    }`}
                  >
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
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#10121E] border border-[rgba(139,92,246,0.28)] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Create New Project Band</h3>
              <button onClick={() => setIsNewModalOpen(false)} className="text-[#94A3B8] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-3">
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1">Project Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. WEday Core v2"
                  required
                  autoFocus
                  className="w-full bg-[#080912] border border-[rgba(139,92,246,0.2)] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#8B5CF6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1">Description (optional)</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Project scope and engineering objectives"
                  className="w-full bg-[#080912] border border-[rgba(139,92,246,0.2)] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#8B5CF6]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-[rgba(255,255,255,0.1)] text-xs text-[#94A3B8] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newName.trim()}
                  className="h-9 px-5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] text-white text-xs font-semibold disabled:opacity-50"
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

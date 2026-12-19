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
  const weekCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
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
          tone: String(a.type || a.action || '').includes('FAIL') ? 'warn' : 'ok',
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

  const miniRadius = 21;
  const miniCirc = 2 * Math.PI * miniRadius;
  const healthOffset =
    healthPct != null ? miniCirc - (Math.min(100, Math.max(0, healthPct)) / 100) * miniCirc : miniCirc;

  const greetingName = (user?.displayName || user?.username || 'Engineer').split(' ')[0];

  return (
    <div className="flex-1 p-5 md:p-7 overflow-y-auto bg-[#F5F6FA] text-[#111827] select-none">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Top Greeting Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-2xl md:text-[28px] font-bold tracking-tight text-[#111827] truncate">
              {getGreeting()}, {greetingName}!
            </h1>
            <p className="text-xs md:text-sm text-[#6B7280] truncate">
              {activeBand?.name} · {intel?.repo?.fullName || 'No repository linked'} · PRD v
              {summary?.prd?.latestVersion ?? '1'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Subtle paper plane accent */}
            <svg viewBox="0 0 84 36" className="hidden lg:block w-20 h-9 text-[#374151] opacity-80" fill="none">
              <path d="M4 26C18 32 32 24 44 16" stroke="#9CA3AF" strokeWidth="1.5" strokeDasharray="3 4" strokeLinecap="round" />
              <path d="M78 6L46 18L58 22L78 6ZM58 22L60 31L66 24" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>

            {bands.length > 0 && (
              <select
                value={activeBand?.id || ''}
                onChange={(e) => {
                  const found = bands.find((b) => b.id === e.target.value);
                  if (found) setActiveBand(found);
                }}
                className="h-9 px-3.5 rounded-full bg-white border border-[#E5E7EB] text-xs font-medium text-[#111827] outline-none focus:border-[#6C5CE7]"
              >
                {bands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="h-9 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4C3DC9] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-[#6C5CE7]/25 transition-all whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </button>
          </div>
        </div>

        {/* 5 Crisp White KPI Cards matching Template Screen 2 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#5B4BDF] flex items-center justify-center shrink-0">
                <FolderKanban className="w-4 h-4" />
              </span>
              <span className="text-xs font-medium text-[#6B7280] truncate">Total Projects</span>
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-[#111827]">{bands.length}</p>
              <p className="text-[11px] font-mono text-[#16A34A] mt-0.5 truncate">Active workspaces</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-[#F0F7FF] border border-[#DBEAFE] shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
                <CheckSquare className="w-4 h-4" />
              </span>
              <span className="text-xs font-medium text-[#6B7280] truncate">Active Tasks</span>
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-[#111827]">{activeCount}</p>
              <p className="text-[11px] font-mono text-[#16A34A] mt-0.5 truncate">
                {widgets.aiRecommendedPending ?? 0} awaiting approval
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <span className="text-xs font-medium text-[#6B7280] truncate">Completed Tasks</span>
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-[#111827]">{completedCount}</p>
              <p className="text-[11px] font-mono text-[#16A34A] mt-0.5 truncate">
                {tasks.length} total tracked
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-[#FFF5F5] border border-[#FFE4E6] shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <span className="text-xs font-medium text-[#6B7280] truncate">Failed Tests</span>
            </div>
            <div>
              <p
                className={`text-2xl font-bold tabular-nums ${
                  failedTestsCount > 0 ? 'text-[#DC2626]' : 'text-[#111827]'
                }`}
              >
                {failedTestsCount}
              </p>
              <p className="text-[11px] font-mono text-[#DC2626]/80 mt-0.5 truncate">
                Across {testRuns.length} CI runs
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3 min-w-0 overflow-hidden">
            <svg width="52" height="52" viewBox="0 0 52 52" className="-rotate-90 shrink-0">
              <circle cx="26" cy="26" r={miniRadius} fill="none" stroke="#E5E7EB" strokeWidth="5" />
              <circle
                cx="26"
                cy="26"
                r={miniRadius}
                fill="none"
                stroke="#22C55E"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={miniCirc}
                strokeDashoffset={healthOffset}
              />
            </svg>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#6B7280] truncate">Project Health</p>
              <p className="text-2xl font-bold tabular-nums text-[#111827] leading-tight mt-0.5">
                {healthPct != null ? `${healthPct}%` : '--'}
              </p>
              <p className="text-[11px] font-mono text-[#16A34A] mt-0.5 truncate">
                {openRisks.length} open risks
              </p>
            </div>
          </div>
        </div>

        {/* Lower 3 White Cards: Project Progress | Recent Activity | Weekly Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 1. Project Progress */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col justify-between min-h-[260px]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827]">Project Progress</h2>
              <button onClick={() => setActiveTab('tasks')} className="text-xs text-[#5B4BDF] hover:underline font-medium">
                Task Board
              </button>
            </div>

            <div className="flex items-center gap-6 py-4">
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 112 112" className="w-28 h-28 -rotate-90">
                  <defs>
                    <linearGradient id="wedayLightDonut" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#6C5CE7" />
                      <stop offset="100%" stopColor="#38BDF8" />
                    </linearGradient>
                  </defs>
                  <circle cx="56" cy="56" r={ringRadius} fill="none" stroke="#EEF2FF" strokeWidth="10" />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#wedayLightDonut)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={progressOffset}
                  />
                </svg>
                <span className="absolute text-xl font-semibold tabular-nums text-[#111827]">
                  {progressPct}%
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#111827]">Overall Progress</p>
                <p
                  className={`text-xs font-mono font-medium ${
                    failedTestsCount > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
                  }`}
                >
                  {tasks.length === 0
                    ? 'Awaiting tasks'
                    : failedTestsCount > 0
                    ? 'Attention Needed'
                    : 'On Track'}
                </p>
                <p className="text-xs text-[#6B7280] pt-1">
                  {completedCount}/{tasks.length} tasks done · {concerns.length} open gates
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('traceability')}
              className="w-full h-9 rounded-full bg-[#F5F6FA] hover:bg-[#EEF2FF] border border-[#E5E7EB] text-xs font-medium text-[#4B5565] hover:text-[#5B4BDF] flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Inspect Traceability Matrix</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 2. Recent Activity */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col justify-between min-h-[260px]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#111827]">Recent Activity</h2>
              <button
                onClick={() => setActiveTab('traceability')}
                className="text-xs text-[#5B4BDF] hover:underline font-medium flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5">
              {timelineItems.map((item: any) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] flex items-center gap-3"
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      item.tone === 'git'
                        ? 'bg-[#EEF2FF] text-[#5B4BDF]'
                        : item.tone === 'warn'
                        ? 'bg-[#FEF3C7] text-[#D97706]'
                        : 'bg-[#DCFCE7] text-[#16A34A]'
                    }`}
                  >
                    {item.tone === 'git' ? (
                      <GitCommit className="w-3.5 h-3.5" />
                    ) : (
                      <Activity className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#111827] truncate">{item.title}</p>
                    <p className="text-[11px] font-mono text-[#6B7280]">{item.meta || 'Recent'}</p>
                  </div>
                </div>
              ))}
              {timelineItems.length === 0 && (
                <div className="h-full flex items-center justify-center text-xs text-[#6B7280] py-8">
                  No activity recorded yet
                </div>
              )}
            </div>
          </div>

          {/* 3. Weekly Overview */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col justify-between min-h-[260px] overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#111827]">Weekly Overview</h2>
                <p className="text-[11px] text-[#6B7280] truncate">Commits, tasks &amp; test runs (7d)</p>
              </div>
              <button onClick={() => setActiveTab('intelligence')} className="text-xs text-[#5B4BDF] hover:underline font-medium shrink-0 whitespace-nowrap">
                AI Hub
              </button>
            </div>

            <div className="flex-1 grid grid-cols-7 gap-2 items-end pt-3 pb-1">
              {dayNames.map((day, idx) => {
                const count = dayCounts[idx];
                const isPeak = count > 0 && idx === peakDayIdx;
                const heightPct = count > 0 ? Math.max(18, Math.round((count / maxDayCount) * 100)) : 10;
                return (
                  <div key={day} className="flex flex-col items-center gap-1.5 h-full justify-end min-w-0">
                    {isPeak ? (
                      <span className="px-1.5 py-0.5 rounded bg-[#111827] text-white text-[10px] font-mono leading-none">
                        {count}
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-[#6B7280] h-4 leading-none flex items-center">
                        {count > 0 ? count : ''}
                      </span>
                    )}
                    <div className="w-full max-w-[24px] h-28 bg-[#F5F6FA] rounded-lg flex items-end p-0.5 overflow-hidden border border-[#E5E7EB]">
                      <div
                        className={`w-full rounded-md transition-all ${
                          isPeak
                            ? 'bg-gradient-to-t from-[#5B4BDF] to-[#8B5CF6]'
                            : count > 0
                            ? 'bg-[#C7D2FE]'
                            : 'bg-[#E5E7EB]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-[#6B7280]">{day}</span>
                  </div>
                );
              })}
            </div>
          </div>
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

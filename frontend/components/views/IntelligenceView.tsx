'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  CalendarClock,
  Cpu,
  Download,
  FileBarChart2,
  FileCode2,
  FlaskConical,
  Link2,
  Play,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlink,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import ScrollableHeader from '../ui/scrollable-header';
import { AgentBotIcon } from '../ui/weday-illustrations';
import {
  AgentCard,
  DetailDrawer,
  StatusBadge,
  PrimaryButton,
  SecondaryButton,
} from '../design-system';
import { api } from '../../lib/api';

export type IntelligenceSection = 'analysis' | 'testing' | 'risks' | 'reports' | 'planning' | 'security';
type SubSection = IntelligenceSection;

const SEVERITY_TEXT: Record<string, string> = {
  CRITICAL: 'text-[#EF6675]',
  HIGH: 'text-[#F3A63B]',
  MEDIUM: 'text-[#4C91E8]',
  LOW: 'text-[#737487]',
};

export default function IntelligenceView({ forcedSection }: { forcedSection?: SubSection } = {}) {
  const { activeBand, setActiveTab } = useWorkspaceStore();
  const [section, setSection] = useState<SubSection>(forcedSection || 'analysis');
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reportWindowDays, setReportWindowDays] = useState<7 | 30 | 90>(30);
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'CONFIRMED' | 'OBSERVATION' | 'OPEN' | 'MITIGATED'>('ALL');
  const [selectedAgent, setSelectedAgent] = useState<any | null>(null);

  useEffect(() => {
    if (forcedSection) {
      setSection(forcedSection);
    }
  }, [forcedSection]);

  const [analyses, setAnalyses] = useState<any[]>([]);
  const [testingData, setTestingData] = useState<any | null>(null);
  const [risks, setRisks] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [weeklyPlans, setWeeklyPlans] = useState<any[]>([]);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editingSummary, setEditingSummary] = useState('');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [dashboardData, setDashboardData] = useState<any | null>(null);

  const [ingestWorkflow, setIngestWorkflow] = useState('Manual CI verification');
  const [ingestCoverage, setIngestCoverage] = useState('');
  const [ingestCasesText, setIngestCasesText] = useState(
    'auth flow works|passed|\noauth callback state check|passed|',
  );

  const [connectGhUser, setConnectGhUser] = useState('');
  const [connectGhToken, setConnectGhToken] = useState('');

  useEffect(() => {
    if (!activeBand) return;
    loadAll();
  }, [activeBand]);

  async function loadAll() {
    if (!activeBand) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [anaRes, testRes, riskRes, repRes, planRes, accRes, logRes, notifRes, schedRes, dashRes] =
        await Promise.all([
          api.get(`/intelligence/bands/${activeBand.id}/analyses`).catch(() => []),
          api.get(`/intelligence/bands/${activeBand.id}/testing`).catch(() => null),
          api.get(`/intelligence/bands/${activeBand.id}/risks`).catch(() => []),
          api.get(`/intelligence/bands/${activeBand.id}/reports`).catch(() => []),
          api.get(`/intelligence/bands/${activeBand.id}/weekly-plans`).catch(() => []),
          api.get('/auth/accounts').catch(() => []),
          api.get(`/auth/audit-logs?bandId=${activeBand.id}`).catch(() => []),
          api.get('/notifications').catch(() => []),
          api.get(`/intelligence/bands/${activeBand.id}/schedules`).catch(() => null),
          api.get(`/intelligence/bands/${activeBand.id}/dashboard`).catch(() => null),
        ]);

      setAnalyses(Array.isArray(anaRes) ? anaRes : []);
      setTestingData(testRes);
      setRisks(Array.isArray(riskRes) ? riskRes : []);
      setReports(Array.isArray(repRes) ? repRes : []);
      if (Array.isArray(repRes) && repRes.length > 0 && !selectedReport) {
        setSelectedReport(repRes[0]);
      }
      setWeeklyPlans(Array.isArray(planRes) ? planRes : []);
      setAccounts(Array.isArray(accRes) ? accRes : []);
      setAuditLogs(Array.isArray(logRes) ? logRes : []);
      setNotifications(Array.isArray(notifRes) ? notifRes : []);
      if (schedRes) setSchedule(schedRes);
      if (dashRes) setDashboardData(dashRes);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load workspace intelligence');
    } finally {
      setLoading(false);
    }
  }

  async function handleRunAnalysis() {
    if (!activeBand) return;
    setLoading(true);
    setErrorMsg(null);
    setActionMsg(null);
    try {
      const res = await api.post(`/intelligence/bands/${activeBand.id}/analyze`, {
        generateTasks: true,
      });
      setActionMsg(
        `Analysis complete: inspected ${res.analysis?.inspectedFiles?.length || 0} of ${res.analysis?.totalRepoFiles || 0} files, proposed ${res.proposedTasksCount || 0} backlog tasks, flagged ${res.risksCount || 0} risks.`,
      );
      await loadAll();
    } catch (err: any) {
      setErrorMsg(
        err.message || 'Analysis failed. Connect a GitHub repository in Git and traceability first.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSyncTests() {
    if (!activeBand) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.post(`/intelligence/bands/${activeBand.id}/testing/sync`, {});
      setTestingData(data);
      setActionMsg('GitHub Actions workflows synced.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to sync GitHub Actions workflows');
    } finally {
      setLoading(false);
    }
  }

  async function handleIngestTestRun(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const cases = ingestCasesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [name, rawStatus, errText] = line.split('|').map((s) => s.trim());
          const status =
            rawStatus === 'failed' || rawStatus === 'skipped' ? rawStatus : 'passed';
          return {
            name: name || 'Unnamed case',
            status,
            errorMessage: errText || undefined,
          };
        });

      const coveragePercent = ingestCoverage.trim() ? Number(ingestCoverage.trim()) : null;
      await api.post(`/intelligence/bands/${activeBand.id}/testing/ingest`, {
        workflowName: ingestWorkflow.trim() || 'CI Suite',
        framework: 'vitest',
        coveragePercent: Number.isFinite(coveragePercent) ? coveragePercent : null,
        cases,
      });
      setActionMsg(`Recorded ${cases.length} test cases.`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to ingest test report');
    } finally {
      setLoading(false);
    }
  }

  async function handleAssessRisks() {
    if (!activeBand) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await api.post(`/intelligence/bands/${activeBand.id}/risks/assess`, {});
      setActionMsg('Risk scan updated.');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to assess risks');
    } finally {
      setLoading(false);
    }
  }

  async function handleRiskStatus(riskId: string, status: 'OPEN' | 'MITIGATED' | 'ACCEPTED') {
    if (!activeBand) return;
    try {
      await api.patch(`/intelligence/bands/${activeBand.id}/risks/${riskId}`, { status });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update risk');
    }
  }

  async function handleGenerateReport(type: 'DAILY' | 'WEEKLY' | 'PROJECT_ANALYSIS') {
    if (!activeBand) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const rep = await api.post(`/intelligence/bands/${activeBand.id}/reports`, { type });
      setSelectedReport(rep);
      setActionMsg(`Generated ${type.toLowerCase().replace('_', ' ')} report.`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  }

  async function handleDownloadCsv(reportId: string) {
    if (!activeBand) return;
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000/api';
      const res = await fetch(`${apiBase}/intelligence/bands/${activeBand.id}/reports/${reportId}/csv`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `weday-report-${reportId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to download CSV');
    }
  }

  async function handleGenerateWeeklyPlan() {
    if (!activeBand) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await api.post(`/intelligence/bands/${activeBand.id}/weekly-plans/generate`, {});
      setActionMsg('Draft plan created. Review and approve before publishing.');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate weekly plan');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveSchedule() {
    if (!activeBand || !schedule) return;
    setSavingSchedule(true);
    setErrorMsg(null);
    try {
      const updated = await api.put(`/intelligence/bands/${activeBand.id}/schedules`, {
        enabled: schedule.enabled,
        dailyEnabled: schedule.dailyEnabled,
        weeklyEnabled: schedule.weeklyEnabled,
        planEnabled: schedule.planEnabled,
        dailyHour: schedule.dailyHour,
        weeklyDay: schedule.weeklyDay,
        weeklyHour: schedule.weeklyHour,
        timezone: schedule.timezone,
      });
      setSchedule(updated);
      setActionMsg(`Automated schedule saved (${updated.timezone}).`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save schedule settings (Admin required)');
    } finally {
      setSavingSchedule(false);
    }
  }

  async function handleRunScheduleNow() {
    if (!activeBand) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.post(`/intelligence/bands/${activeBand.id}/schedules/run-now`, {});
      setActionMsg(`Scheduled sweep finished: ${(res.executed || []).join(', ') || 'No report types enabled'}.`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to run scheduled check');
    } finally {
      setLoading(false);
    }
  }

  async function handleSavePlanSummary(planId: string) {
    if (!activeBand) return;
    try {
      await api.patch(`/intelligence/bands/${activeBand.id}/weekly-plans/${planId}`, {
        summary: editingSummary,
      });
      setEditingPlanId(null);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update weekly plan');
    }
  }

  async function handleApprovePlan(planId: string, publish: boolean) {
    if (!activeBand) return;
    try {
      await api.post(`/intelligence/bands/${activeBand.id}/weekly-plans/${planId}/approve`, {
        publish,
      });
      setActionMsg(publish ? 'Weekly plan published.' : 'Weekly plan approved.');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to approve plan');
    }
  }

  async function handleConnectGithubAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!connectGhUser.trim()) return;
    try {
      await api.post('/auth/accounts/github/connect', {
        username: connectGhUser.trim(),
        token: connectGhToken.trim() || undefined,
      });
      setConnectGhToken('');
      setActionMsg('GitHub account linked with AES-256-GCM encryption.');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to connect GitHub account');
    }
  }

  async function handleDisconnectProvider(provider: 'GITHUB' | 'GOOGLE') {
    try {
      await api.delete(`/auth/accounts/${provider}`);
      setActionMsg(`Disconnected ${provider.toLowerCase()} account.`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message || `Failed to disconnect ${provider}`);
    }
  }

  async function handleMarkAllRead() {
    try {
      await api.patch('/notifications/read-all', {});
      await loadAll();
    } catch {
      // non-fatal
    }
  }

  const latestAnalysis = analyses[0] || null;
  const metrics = latestAnalysis?.metrics || {};
  const unreadCount = notifications.filter((n) => !n.readAt).length;
  const openRisksCount = risks.filter((r) => r.status === 'OPEN').length;
  const recentRuns = (testingData?.runs || []).slice(0, 8).reverse();
  const recentExecutions: any[] = dashboardData?.recentExecutions || [];

  const agentCards = [
    {
      name: 'Project Analyst',
      matchKey: 'Project Analyst',
      role: latestAnalysis
        ? `${latestAnalysis.inspectedFiles?.length || 0}/${latestAnalysis.totalRepoFiles || 0} files inspected`
        : 'Inspects repository structure',
      metricLabel: latestAnalysis ? `${latestAnalysis.inspectedFiles?.length || 0} files` : 'Standby',
      target: 'analysis' as SubSection,
      description: 'Inspects repository file tree, languages, frameworks, and architectural components.',
    },
    {
      name: 'Code Intelligence',
      matchKey: 'Code Intelligence',
      role: latestAnalysis
        ? `${metrics.securityFindings?.length || 0} secrets · ${metrics.dependencyAlerts?.length || 0} dep alerts`
        : 'Reviews code quality & debt',
      metricLabel: latestAnalysis ? `${metrics.securityFindings?.length || 0} alerts` : 'Standby',
      target: 'analysis' as SubSection,
      description: 'Detects exposed secrets, vulnerable dependencies, code smells, and TODO/FIXME technical debt.',
    },
    {
      name: 'Task Planner',
      matchKey: 'Task Planner',
      role: 'Breaks requirements into backlog',
      metricLabel: `${dashboardData?.widgets?.aiRecommendedPending ?? 0} draft`,
      target: 'planning' as SubSection,
      description: 'Proposes structured development tasks from PRD and codebase gaps (human-gated approval required).',
    },
    {
      name: 'Task Coordinator',
      matchKey: 'Task Coordinator',
      role: `${dashboardData?.widgets?.activeTasks ?? 0} active tasks tracked`,
      metricLabel: `${dashboardData?.widgets?.activeTasks ?? 0} active`,
      target: 'tasks-tab' as const,
      description: 'Monitors task progress, highlights blocked items, and recommends ownership.',
    },
    {
      name: 'Testing Analyst',
      matchKey: 'Testing Analyst',
      role: `${testingData?.totalRuns ?? 0} CI workflow runs`,
      metricLabel: testingData?.averagePassRate != null ? `${testingData.averagePassRate}% pass` : 'Standby',
      target: 'testing' as SubSection,
      description: 'Collects CI test execution results, analyzes failure logs, and tracks pass trajectories.',
    },
    {
      name: 'Risk Assessment',
      matchKey: 'Risk Assessment',
      role: `${openRisksCount} open project risks`,
      metricLabel: openRisksCount > 0 ? `${openRisksCount} open` : 'Clear',
      target: 'risks' as SubSection,
      description: 'Distinguishes confirmed repository/CI risks from AI observations requiring human verification.',
    },
    {
      name: 'Reporting Agent',
      matchKey: 'Reporting',
      role: `${reports.length} snapshots archived`,
      metricLabel: `${reports.length} reports`,
      target: 'reports' as SubSection,
      description: 'Generates daily, weekly, and project health reports with CSV and print PDF exports.',
    },
    {
      name: 'Weekly Planner',
      matchKey: 'Planning',
      role: `${weeklyPlans.length} sprint plan(s)`,
      metricLabel: weeklyPlans[0]?.status || 'Standby',
      target: 'planning' as SubSection,
      description: 'Synthesizes completed tasks, open risks, and test failures into editable draft weekly plans.',
    },
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-[#F5F6FA] text-[#111827] overflow-hidden select-none">
      {/* Header + Slide-Bar Navigation with Close */}
      <ScrollableHeader
        onClose={() => setActiveTab('overview')}
        closeLabel="Close Intelligence hub"
      >
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <Cpu className="w-4 h-4 text-[#5B4BDF]" strokeWidth={1.5} />
            <span className="text-sm font-semibold text-[#111827] whitespace-nowrap">
              AI Hub
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#F5F6FA] p-1 rounded-full border border-[#E5E7EB] shrink-0">
            {[
              { id: 'analysis', label: 'Project analysis', icon: FileCode2 },
              { id: 'testing', label: 'Testing', icon: FlaskConical },
              { id: 'risks', label: `Risks (${openRisksCount})`, icon: ShieldAlert },
              { id: 'reports', label: `Reports (${reports.length})`, icon: FileBarChart2 },
              { id: 'planning', label: `Weekly plans (${weeklyPlans.length})`, icon: CalendarClock },
              { id: 'security', label: `Accounts and audit (${unreadCount})`, icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSection(tab.id as SubSection)}
                  className={`h-7 px-3 rounded-full text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors tabular-nums ${
                    active
                      ? 'bg-[#6C5CE7] text-white'
                      : 'text-[#4B5565] hover:text-[#111827]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-[#6B7280]'}`} strokeWidth={1.5} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('traceability')}
            className="h-7 px-3 rounded-full bg-white hover:bg-[#F5F6FA] border border-[#E5E7EB] text-xs font-medium text-[#111827] whitespace-nowrap"
          >
            Select repository
          </button>
          <button
            onClick={handleRunAnalysis}
            disabled={loading}
            className="h-7 px-3.5 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
            ) : (
              <Play className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span>Run analysis</span>
          </button>
        </div>
      </ScrollableHeader>

      {/* Feedback Banner */}
      {(actionMsg || errorMsg) && (
        <div className="px-6 pt-4 shrink-0">
          {actionMsg && (
            <div className="px-4 py-2.5 rounded-lg bg-[#4CC38A]/10 border border-[#4CC38A]/30 text-[#4CC38A] text-xs flex items-center justify-between">
              <span>{actionMsg}</span>
              <button onClick={() => setActionMsg(null)} className="underline">
                Dismiss
              </button>
            </div>
          )}
          {errorMsg && (
            <div className="px-4 py-2.5 rounded-lg bg-[#E5484D]/10 border border-[#E5484D]/30 text-[#E5484D] text-xs flex items-center justify-between">
              <span>{errorMsg}</span>
              <button onClick={() => setErrorMsg(null)} className="underline">
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8 select-text">
        <div className="max-w-[1440px] mx-auto space-y-6">
          {/* Screen 4: AI Agent Center 8-Agent Bot Cards + Sparklines */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold text-[#111827]">AI Agent Center</h1>
                <p className="text-xs text-[#6B7280]">
                  Your intelligent development assistants · Real-time AgentExecution telemetry
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-8 px-3.5 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-[#16A34A] text-xs font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                  <span>8 Agents Online</span>
                </span>
                <button
                  onClick={handleRunAnalysis}
                  disabled={loading}
                  className="h-8 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4C3DC9] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Run Plan</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {agentCards.map((ag) => {
                const exec = recentExecutions.find((e) =>
                  String(e.agentName || '').toLowerCase().includes(ag.matchKey.toLowerCase()),
                );
                const sparkValues = recentRuns.length > 1
                  ? recentRuns.map((r: any) => Number(r.passRate ?? 0))
                  : exec
                  ? [40, 65, 58, 82, 76, 90]
                  : [20, 22, 20, 24, 22, 26];
                return (
                  <AgentCard
                    key={ag.name}
                    name={ag.name}
                    description={ag.role}
                    icon={<AgentBotIcon accent="#6C5CE7" />}
                    statusLabel={exec?.status || (latestAnalysis ? 'COMPLETED' : 'READY')}
                    metricLabel={ag.metricLabel}
                    lastExecutedAt={exec?.createdAt || null}
                    sparkPoints={sparkValues}
                    onClick={() => setSelectedAgent({ ...ag, exec })}
                  />
                );
              })}
            </div>

            {/* Current Execution Plan Bar */}
            <div className="p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1 min-w-[240px]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#111827]">
                    {weeklyPlans[0]
                      ? `Current Execution Plan: ${weeklyPlans[0].title} (${weeklyPlans[0].status})`
                      : recentExecutions[0]
                      ? `Latest Agent Run: ${recentExecutions[0].agentName}`
                      : 'Current Execution Plan'}
                  </span>
                  <span className="font-mono text-[#5B4BDF] font-semibold tabular-nums">
                    {dashboardData?.widgets?.overallProgress ?? 0}% complete
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#EEF2FF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#6C5CE7] to-[#38BDF8]"
                    style={{ width: `${Math.max(8, dashboardData?.widgets?.overallProgress ?? 0)}%` }}
                  />
                </div>
              </div>

              <button
                onClick={() => setSection('planning')}
                className="h-8 px-4 rounded-full bg-[#F5F6FA] hover:bg-[#EEF2FF] border border-[#E5E7EB] text-xs font-medium text-[#111827] shrink-0"
              >
                View Details -&gt;
              </button>
            </div>
          </div>

          {/* 1. PROJECT ANALYSIS */}
          {section === 'analysis' && (
            <div className="space-y-6">
              {!latestAnalysis ? (
                <div className="p-8 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm text-center space-y-3">
                  <FileCode2 className="w-6 h-6 text-[#6C5CE7] mx-auto" strokeWidth={1.5} />
                  <h2 className="text-base font-semibold text-[#111827]">No project analysis snapshot yet</h2>
                  <p className="text-xs text-[#6B7280] max-w-lg mx-auto">
                    Connect a repository in Git and traceability, then run project analysis to inspect source metrics, classify modules, and propose backlog tasks for team approval.
                  </p>
                  <button
                    onClick={handleRunAnalysis}
                    disabled={loading}
                    className="h-9 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold shadow-sm"
                  >
                    Analyze connected repository
                  </button>
                </div>
              ) : (
                <>
                  <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-[#5B4BDF] tabular-nums">
                          {latestAnalysis.repoFullName} · branch {latestAnalysis.branch}
                        </p>
                        <h2 className="text-base font-semibold text-[#111827] mt-1">Project and architecture summary</h2>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#F8F9FC] border border-[#E5E7EB] text-xs font-mono text-[#4B5563] tabular-nums">
                        Inspected {latestAnalysis.inspectedFiles?.length || 0} of{' '}
                        {latestAnalysis.totalRepoFiles || 0} files
                      </span>
                    </div>
                    <p className="text-sm text-[#111827] leading-relaxed">
                      {latestAnalysis.projectOverview}
                    </p>
                    <p className="text-xs text-[#6B7280] leading-relaxed">
                      {latestAnalysis.architectureSummary}
                    </p>
                  </div>

                  {/* Calibrated Metrics Row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-3">
                      <h3 className="text-xs font-semibold text-[#6B7280]">Detected stack</h3>
                      <div className="flex flex-wrap gap-2">
                        {(latestAnalysis.techStack?.frameworks || []).map((fw: string) => (
                          <span
                            key={fw}
                            className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#5B4BDF] text-xs font-mono"
                          >
                            {fw}
                          </span>
                        ))}
                        {(latestAnalysis.techStack?.languages || []).slice(0, 6).map((lang: string) => (
                          <span
                            key={lang}
                            className="px-2.5 py-0.5 rounded-full bg-[#F8F9FC] border border-[#E5E7EB] text-[#4B5563] text-xs font-mono"
                          >
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-2 text-xs">
                      <h3 className="text-xs font-semibold text-[#6B7280]">Measured codebase counts</h3>
                      <div className="flex justify-between tabular-nums">
                        <span className="text-[#4B5563]">Source files</span>
                        <span className="font-mono font-semibold text-[#111827]">{metrics.sourceFilesCount ?? 0}</span>
                      </div>
                      <div className="flex justify-between tabular-nums">
                        <span className="text-[#4B5563]">Test files</span>
                        <span className="font-mono font-semibold text-[#111827]">{metrics.testFilesCount ?? 0}</span>
                      </div>
                      <div className="flex justify-between tabular-nums">
                        <span className="text-[#4B5563]">CI workflow config</span>
                        <span className="font-mono text-[#111827]">{metrics.hasCiConfig ? 'Present' : 'Missing'}</span>
                      </div>
                      <div className="flex justify-between tabular-nums">
                        <span className="text-[#4B5563]">TODO and FIXME markers</span>
                        <span className="font-mono text-[#111827]">{metrics.todoMarkers?.length ?? 0}</span>
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-2">
                      <h3 className="text-xs font-semibold text-[#6B7280]">Inspected file scope</h3>
                      <div className="max-h-24 overflow-y-auto space-y-1 text-xs font-mono text-[#4B5563]">
                        {(latestAnalysis.inspectedFiles || []).map((f: string) => (
                          <div key={f} className="truncate">
                            {f}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Modules & Observations */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-3">
                      <h3 className="text-xs font-semibold text-[#6B7280]">Module classification</h3>
                      <div className="divide-y divide-[#F3F4F6]">
                        {(latestAnalysis.moduleClassification || []).map((m: any) => (
                          <div key={m.name} className="py-2.5 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-mono font-semibold text-[#111827]">{m.name}</span>
                              <span className="ml-2 text-[#6B7280]">({m.category})</span>
                            </div>
                            <span className="text-xs font-mono text-[#4B5563] tabular-nums">
                              {m.fileCount} files · {m.completeness.toLowerCase()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-4 text-xs">
                      <div>
                        <h3 className="text-xs font-semibold text-[#6B7280] mb-1.5">Missing components and quality notes</h3>
                        <ul className="list-disc pl-4 space-y-1 text-[#4B5563]">
                          {(latestAnalysis.missingComponents || []).map((x: string, i: number) => (
                            <li key={i} className="text-[#DC2626]">
                              {x}
                            </li>
                          ))}
                          {(latestAnalysis.codeQualityNotes || []).map((x: string, i: number) => (
                            <li key={`q-${i}`}>{x}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-[#6B7280] mb-1.5">Next recommendations</h3>
                        <ul className="list-disc pl-4 space-y-1 text-[#16A34A]">
                          {(latestAnalysis.recommendations || []).map((x: string, i: number) => (
                            <li key={i}>{x}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 2. TESTING & QUALITY */}
          {section === 'testing' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#111827]">Testing and CI quality</h2>
                  <p className="text-xs text-[#6B7280]">
                    Pass rate measures test execution assertions; code coverage remains Unavailable until explicit coverage metrics are reported.
                  </p>
                </div>
                <button
                  onClick={handleSyncTests}
                  disabled={loading}
                  className="h-8 px-3.5 rounded-full bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-xs font-medium text-[#111827] flex items-center gap-2 transition-colors duration-150"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#5B4BDF]" strokeWidth={1.5} />
                  <span>Sync GitHub Actions</span>
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm">
                  <p className="text-xs text-[#6B7280]">Recorded runs</p>
                  <p className="text-3xl font-bold text-[#111827] tabular-nums mt-2 leading-none">
                    {testingData?.totalRuns ?? 0}
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm">
                  <p className="text-xs text-[#6B7280]">Average pass rate</p>
                  <p className="text-3xl font-bold tabular-nums mt-2 leading-none text-[#16A34A]">
                    {testingData?.averagePassRate ?? 0}%
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm">
                  <p className="text-xs text-[#6B7280]">Latest failed cases</p>
                  <p
                    className={`text-3xl font-bold tabular-nums mt-2 leading-none ${
                      (testingData?.latestRun?.failedTests ?? 0) > 0
                        ? 'text-[#DC2626]'
                        : 'text-[#111827]'
                    }`}
                  >
                    {testingData?.latestRun?.failedTests ?? 0}
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm">
                  <p className="text-xs text-[#6B7280]">Code coverage</p>
                  <p className="text-3xl font-bold tabular-nums mt-2 leading-none text-[#111827]">
                    {testingData?.latestRun?.coveragePercent != null
                      ? `${testingData.latestRun.coveragePercent}%`
                      : 'Unavailable'}
                  </p>
                </div>
              </div>

              {/* Calibrated Bar Chart + Structured Test Ingestion */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-4">
                  <h3 className="text-sm font-semibold text-[#111827]">Run pass rate comparison</h3>
                  {recentRuns.length > 0 ? (
                    <div className="h-[220px] flex items-end gap-3 pt-4 border-b border-[#E5E7EB] pb-2">
                      {recentRuns.map((run: any, idx: number) => {
                        const isLatest = idx === recentRuns.length - 1;
                        const hasFailures = (run.failedTests ?? 0) > 0 || run.buildStatus === 'failure';
                        const heightPct = Math.max(8, Math.round(run.passRate ?? 0));
                        return (
                          <div key={run.id} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                            <span className="text-xs font-mono tabular-nums text-[#4B5563]">
                              {run.passRate}%
                            </span>
                            <div
                              className="w-full max-w-[44px] rounded-t-md transition-[height,background-color] duration-200"
                              style={{
                                height: `${heightPct}%`,
                                backgroundColor: hasFailures
                                  ? '#EF4444'
                                  : isLatest
                                  ? '#6C5CE7'
                                  : '#DDD6FE',
                              }}
                              title={`${run.workflowName}: ${run.passRate}%`}
                            />
                            <span className="text-xs font-mono text-[#6B7280] truncate max-w-full">
                              #{idx + 1}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-xs text-[#6B7280]">
                      No test runs recorded yet
                    </div>
                  )}

                  {/* Run Diagnostics List */}
                  <div className="divide-y divide-[#E8E8F0] max-h-56 overflow-y-auto">
                    {(testingData?.runs || []).map((run: any) => (
                      <div key={run.id} className="py-3 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#191927]">{run.workflowName}</span>
                          <span
                            className={`font-mono tabular-nums font-medium ${
                              run.failedTests > 0 || run.buildStatus === 'failure'
                                ? 'text-[#EF6675]'
                                : 'text-[#2DBD85]'
                            }`}
                          >
                            {run.buildStatus} · {run.passRate}%
                          </span>
                        </div>
                        <p className="text-xs text-[#737487] font-mono tabular-nums">
                          {run.passedTests} passed · {run.failedTests} failed · {run.skippedTests} skipped · {run.branch}
                        </p>
                        {run.failureAnalysis && (
                          <p className="text-xs text-[#EF6675] pt-1">{run.failureAnalysis}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={handleIngestTestRun}
                  className="p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-3 text-xs self-start"
                >
                  <h3 className="text-sm font-semibold text-[#111827]">Record test results</h3>
                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">Suite or workflow</label>
                    <input
                      value={ingestWorkflow}
                      onChange={(e) => setIngestWorkflow(e.target.value)}
                      className="w-full bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg px-3 py-2 text-xs text-[#111827] focus:outline-none focus:border-[#6C5CE7]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">Measured coverage %</label>
                    <input
                      value={ingestCoverage}
                      onChange={(e) => setIngestCoverage(e.target.value)}
                      placeholder="Leave empty if unmeasured"
                      className="w-full bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg px-3 py-2 text-xs text-[#111827] focus:outline-none focus:border-[#6C5CE7]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">
                      Cases (name|status|error per line)
                    </label>
                    <textarea
                      rows={5}
                      value={ingestCasesText}
                      onChange={(e) => setIngestCasesText(e.target.value)}
                      className="w-full bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg p-3 font-mono text-xs text-[#111827] focus:outline-none focus:border-[#6C5CE7]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-9 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white font-semibold transition-all duration-150 shadow-sm"
                  >
                    Save and analyze test run
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* 3. RISK MANAGEMENT */}
          {section === 'risks' && (() => {
            const filteredRisks = risks.filter((r) => {
              if (riskFilter === 'CONFIRMED') return Boolean(r.isConfirmed);
              if (riskFilter === 'OBSERVATION') return !r.isConfirmed;
              if (riskFilter === 'OPEN') return r.status === 'OPEN';
              if (riskFilter === 'MITIGATED') return r.status !== 'OPEN';
              return true;
            });
            return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-[#191927]">Project risk ledger</h2>
                  <p className="text-xs text-[#737487]">
                    Confirmed build/issue evidence is separated from unconfirmed AI observations requiring human verification.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 bg-white p-1 rounded-[9px] border border-[#E8E8F0]">
                    {[
                      { id: 'ALL', label: `All (${risks.length})` },
                      { id: 'CONFIRMED', label: `Confirmed (${risks.filter((r) => r.isConfirmed).length})` },
                      { id: 'OBSERVATION', label: `AI Observations (${risks.filter((r) => !r.isConfirmed).length})` },
                      { id: 'OPEN', label: `Open (${openRisksCount})` },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setRiskFilter(f.id as any)}
                        className={`h-7 px-2.5 rounded-[7px] text-xs font-medium transition-colors ${
                          riskFilter === f.id
                            ? 'bg-[#EEEAFE] text-[#6C5CE7]'
                            : 'text-[#737487] hover:text-[#191927]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleAssessRisks}
                    disabled={loading}
                    className="h-8 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold shadow-sm"
                  >
                    Re-evaluate risks
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#E8E8F0] rounded-2xl bg-white border border-[#E8E8F0] shadow-sm">
                {filteredRisks.map((risk) => (
                  <div key={risk.id} className="p-5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-[6px] font-semibold uppercase tracking-wide text-[10px] border ${
                            risk.severity === 'CRITICAL'
                              ? 'bg-[#EF6675]/10 text-[#EF6675] border-[#EF6675]/30'
                              : risk.severity === 'HIGH'
                              ? 'bg-[#F3A63B]/10 text-[#F3A63B] border-[#F3A63B]/30'
                              : 'bg-[#4C91E8]/10 text-[#4C91E8] border-[#4C91E8]/30'
                          }`}
                        >
                          {risk.severity}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-[6px] font-semibold uppercase tracking-wide text-[10px] border ${
                            risk.isConfirmed
                              ? 'bg-[#2DBD85]/10 text-[#2DBD85] border-[#2DBD85]/30'
                              : 'bg-[#EEEAFE] text-[#6C5CE7] border-[#8B7CF6]/30'
                          }`}
                        >
                          {risk.isConfirmed ? 'CONFIRMED EVIDENCE' : 'AI OBSERVATION'}
                        </span>
                        <span className="text-sm font-semibold text-[#191927]">{risk.title}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusBadge status={risk.status} />
                        {risk.status === 'OPEN' && (
                          <>
                            <button
                              onClick={() => handleRiskStatus(risk.id, 'MITIGATED')}
                              className="h-7 px-3 rounded-full bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#15803D] border border-[#A7F3D0] font-medium"
                            >
                              Mitigate
                            </button>
                            <button
                              onClick={() => handleRiskStatus(risk.id, 'ACCEPTED')}
                              className="h-7 px-3 rounded-full bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]"
                            >
                              Accept
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <p className="text-[#4B5563]">{risk.description}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs text-[#737487]">
                      <div>
                        <span className="text-[#191927] font-medium">Component:</span> {risk.affectedComponent}
                      </div>
                      <div>
                        <span className="text-[#191927] font-medium">Evidence:</span> {risk.evidence}
                      </div>
                      <div>
                        <span className="text-[#191927] font-medium">Action:</span> {risk.recommendedSolution}
                      </div>
                    </div>
                  </div>
                ))}
                {filteredRisks.length === 0 && (
                  <div className="p-8 text-center text-xs text-[#737487]">
                    No project risks match this filter
                  </div>
                )}
              </div>
            </div>
            );
          })()}

          {/* 4. REPORTS & ANALYTICS */}
          {section === 'reports' && (() => {
            const cutoffMs = Date.now() - reportWindowDays * 24 * 60 * 60 * 1000;
            const windowRuns = recentRuns.filter((r: any) => !r.executedAt || new Date(r.executedAt).getTime() >= cutoffMs);
            const windowReports = reports.filter((rep: any) => !rep.generatedAt || new Date(rep.generatedAt).getTime() >= cutoffMs);
            return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#191927]">Reports &amp; Analytics</h2>
                  <p className="text-xs text-[#737487]">Track your progress and get live project insights</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-white border border-[#E8E8F0] rounded-[9px] p-0.5">
                    {([7, 30, 90] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setReportWindowDays(d)}
                        className={`h-7 px-2.5 rounded-[7px] text-xs font-semibold transition-colors ${
                          reportWindowDays === d
                            ? 'bg-[#EEEAFE] text-[#6C5CE7]'
                            : 'text-[#737487] hover:text-[#191927]'
                        }`}
                      >
                        {d}D
                      </button>
                    ))}
                  </div>
                  {(['DAILY', 'WEEKLY', 'PROJECT_ANALYSIS'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => handleGenerateReport(t)}
                      className="h-8 px-3.5 rounded-full bg-white hover:bg-[#EEEAFE] border border-[#E8E8F0] text-xs font-medium text-[#191927]"
                    >
                      Generate {t.toLowerCase().replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Screen 8: Development Activity Chart + Key Insights Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 p-5 rounded-2xl bg-white border border-[#E8E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#191927]">Development Activity &amp; Pass Trajectory</h3>
                      <p className="text-xs text-[#737487]">
                        Last {reportWindowDays} days · {windowRuns.length} workflow run(s)
                      </p>
                    </div>
                  </div>

                  {windowRuns.length > 0 ? (() => {
                    const w = 640;
                    const h = 150;
                    const px = 28;
                    const py = 14;
                    const pw = w - px * 2;
                    const ph = h - py * 2;
                    const pts = windowRuns.map((run: any, idx: number) => {
                      const x = windowRuns.length > 1 ? px + (idx / (windowRuns.length - 1)) * pw : px + pw / 2;
                      const rate = Math.max(0, Math.min(100, Number(run.passRate ?? 0)));
                      const y = py + ph - (rate / 100) * ph;
                      return { x, y, rate };
                    });
                    const dLine = pts.map((p: any, i: number) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
                    const dArea = pts.length > 1
                      ? `${dLine} L ${pts[pts.length - 1].x.toFixed(1)} ${(py + ph).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(py + ph).toFixed(1)} Z`
                      : '';
                    return (
                      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-36 overflow-visible">
                        <defs>
                          <linearGradient id="wedayLightArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6C5CE7" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#6C5CE7" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        {[0, 50, 100].map((tick) => {
                          const y = py + ph - (tick / 100) * ph;
                          return (
                            <line key={tick} x1={px} y1={y} x2={w - px} y2={y} stroke="#E8E8F0" />
                          );
                        })}
                        {dArea && <path d={dArea} fill="url(#wedayLightArea)" />}
                        {pts.length > 1 && <path d={dLine} fill="none" stroke="#6C5CE7" strokeWidth="2.5" />}
                        {pts.map((p: any, i: number) => (
                          <circle key={i} cx={p.x} cy={p.y} r="4" fill="#6C5CE7" stroke="#FFFFFF" strokeWidth="1.5" />
                        ))}
                      </svg>
                    );
                  })() : (
                    <p className="text-xs text-[#737487] py-6 text-center">
                      No CI test runs recorded within the last {reportWindowDays} days.
                    </p>
                  )}
                </div>

                {/* Key Insights Card */}
                <div className="p-5 rounded-2xl bg-white border border-[#E8E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between space-y-3 text-xs">
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-[#191927]">Key Insights</h3>
                    <div className="p-2.5 rounded-xl bg-[#2DBD85]/10 text-[#2DBD85] font-medium">
                      {dashboardData?.widgets?.overallProgress ?? 0}% Task Completion
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#EEEAFE] text-[#6C5CE7] font-medium">
                      {testingData?.averagePassRate ?? 0}% Test Pass Rate
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#EF6675]/10 text-[#EF6675] font-medium">
                      {openRisksCount} Open Project Risk(s)
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => window.print()}
                      className="flex-1 h-8 rounded-full bg-white border border-[#E8E8F0] hover:bg-[#F5F6FA] text-[#191927] font-medium"
                    >
                      Download PDF
                    </button>
                    {selectedReport && (
                      <button
                        onClick={() => handleDownloadCsv(selectedReport.id)}
                        className="flex-1 h-8 rounded-full bg-[#6C5CE7] hover:bg-[#5B4BDF] text-white font-semibold"
                      >
                        Export CSV
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  {windowReports.map((rep) => (
                    <button
                      key={rep.id}
                      onClick={() => setSelectedReport(rep)}
                      className={`w-full text-left p-4 rounded-2xl border transition-colors text-xs ${
                        selectedReport?.id === rep.id
                          ? 'bg-[#EEEAFE] border-[#6C5CE7]'
                          : 'bg-white border-[#E8E8F0] hover:border-[#6C5CE7]/40'
                      }`}
                    >
                      <div className="font-semibold text-[#191927]">{rep.title}</div>
                      <div className="text-xs font-mono text-[#737487] mt-1 tabular-nums">
                        {new Date(rep.generatedAt).toLocaleString()} · {rep.type.toLowerCase()}
                      </div>
                    </button>
                  ))}
                  {windowReports.length === 0 && (
                    <p className="text-xs text-[#737487] p-4 bg-white rounded-2xl border border-[#E8E8F0] text-center">
                      No reports in the last {reportWindowDays} days
                    </p>
                  )}
                </div>

                <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-[#E5E7EB] space-y-4 text-xs">
                  {selectedReport ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                        <div>
                          <h3 className="text-base font-semibold text-[#111827]">
                            {selectedReport.title}
                          </h3>
                          <p className="text-xs font-mono text-[#6B7280] tabular-nums mt-0.5">
                            Generated {new Date(selectedReport.generatedAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDownloadCsv(selectedReport.id)}
                            className="h-8 px-3 rounded-full bg-[#F5F6FA] hover:bg-[#EEF2FF] border border-[#E5E7EB] text-[#111827] flex items-center gap-1.5"
                          >
                            <Download className="w-4 h-4 text-[#5B4BDF]" strokeWidth={1.5} />
                            <span>Export CSV</span>
                          </button>
                          <button
                            onClick={() => window.print()}
                            className="h-8 px-3 rounded-full bg-[#F5F6FA] hover:bg-[#EEF2FF] border border-[#E5E7EB] text-[#111827] flex items-center gap-1.5"
                          >
                            <Printer className="w-4 h-4 text-[#5B4BDF]" strokeWidth={1.5} />
                            <span>Print PDF</span>
                          </button>
                          <button
                            onClick={() => setSelectedReport(null)}
                            title="Close report preview"
                            aria-label="Close report preview"
                            className="h-8 w-8 rounded-full bg-[#F5F6FA] hover:bg-[#E5E7EB] border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:text-[#111827]"
                          >
                            <X className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-[#111827] leading-relaxed">
                        {selectedReport.summary}
                      </p>
                      <div>
                        <span className="text-xs text-[#6B7280]">Data sources:</span>
                        <div className="flex flex-wrap gap-2 mt-1.5">
                          {(selectedReport.dataSources || []).map((ds: string) => (
                            <span
                              key={ds}
                              className="px-2.5 py-0.5 rounded-full bg-[#F5F6FA] border border-[#E5E7EB] font-mono text-xs text-[#4B5565]"
                            >
                              {ds}
                            </span>
                          ))}
                        </div>
                      </div>
                      {selectedReport.content?.recommendations?.length > 0 && (
                        <div>
                          <span className="text-xs text-[#7A8296]">Recommendations:</span>
                          <ul className="list-disc pl-4 mt-1.5 space-y-1 text-[#4CC38A]">
                            {selectedReport.content.recommendations.map((r: string, i: number) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-[#7A8296] text-center py-8">
                      Generate or select a report to view metrics and export CSV/PDF
                    </p>
                  )}
                </div>
              </div>

              {/* Automated Report Scheduling */}
              {schedule && (
                <div className="p-5 rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-[#111827]">Automated Report Schedule</h3>
                      <p className="text-xs text-[#6B7280]">
                        Configure recurring daily, weekly, and next-week plan generation with explicit timezone control.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleSaveSchedule}
                        disabled={savingSchedule}
                        className="h-8 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold disabled:opacity-60"
                      >
                        {savingSchedule ? 'Saving...' : 'Save Schedule'}
                      </button>
                      <button
                        onClick={handleRunScheduleNow}
                        disabled={loading}
                        className="h-8 px-3.5 rounded-full bg-[#F5F6FA] hover:bg-[#EEF2FF] border border-[#E5E7EB] text-xs font-medium text-[#111827]"
                      >
                        Run Due Check Now
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                    <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(schedule.enabled)}
                        onChange={(e) => setSchedule({ ...schedule, enabled: e.target.checked })}
                        className="accent-[#6C5CE7]"
                      />
                      <span className="text-[#111827] font-medium">Scheduler Enabled</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(schedule.dailyEnabled)}
                        onChange={(e) => setSchedule({ ...schedule, dailyEnabled: e.target.checked })}
                        className="accent-[#6C5CE7]"
                      />
                      <span className="text-[#4B5565]">Daily Report ({schedule.dailyHour ?? 9}:00)</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(schedule.weeklyEnabled)}
                        onChange={(e) => setSchedule({ ...schedule, weeklyEnabled: e.target.checked })}
                        className="accent-[#6C5CE7]"
                      />
                      <span className="text-[#4B5565]">Weekly Report</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(schedule.planEnabled)}
                        onChange={(e) => setSchedule({ ...schedule, planEnabled: e.target.checked })}
                        className="accent-[#6C5CE7]"
                      />
                      <span className="text-[#4B5565]">Auto Next-Week Plan</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="block text-[#6B7280] mb-1">Timezone</span>
                      <select
                        value={schedule.timezone || 'UTC'}
                        onChange={(e) => setSchedule({ ...schedule, timezone: e.target.value })}
                        className="w-full h-8 px-2.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] text-[#111827]"
                      >
                        <option value="UTC">UTC</option>
                        <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                        <option value="America/New_York">America/New_York (ET)</option>
                        <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                        <option value="Europe/London">Europe/London (UK)</option>
                      </select>
                    </div>
                    <div>
                      <span className="block text-[#6B7280] mb-1">Weekly Run Day</span>
                      <select
                        value={schedule.weeklyDay ?? 5}
                        onChange={(e) => setSchedule({ ...schedule, weeklyDay: Number(e.target.value) })}
                        className="w-full h-8 px-2.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] text-[#111827]"
                      >
                        <option value={1}>Monday</option>
                        <option value={3}>Wednesday</option>
                        <option value={5}>Friday</option>
                        <option value={6}>Saturday</option>
                        <option value={0}>Sunday</option>
                      </select>
                    </div>
                    <div>
                      <span className="block text-[#6B7280] mb-1">Last Run Status</span>
                      <div className="h-8 px-2.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] flex items-center text-[#4B5565] font-mono truncate">
                        {schedule.lastWeeklyRunAt
                          ? `Weekly: ${new Date(schedule.lastWeeklyRunAt).toLocaleDateString()}`
                          : schedule.lastDailyRunAt
                          ? `Daily: ${new Date(schedule.lastDailyRunAt).toLocaleDateString()}`
                          : 'No automated run yet'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            );
          })()}

          {/* 5. WEEKLY PLANNING */}
          {section === 'planning' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-medium">Next-week sprint plans</h2>
                  <p className="text-xs text-[#7A8296]">
                    Generated drafts remain editable until approved and published by a team lead.
                  </p>
                </div>
                <button
                  onClick={handleGenerateWeeklyPlan}
                  disabled={loading}
                  className="h-8 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white text-xs font-semibold shadow-sm"
                >
                  Generate draft plan
                </button>
              </div>

              <div className="space-y-4">
                {weeklyPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[#5B4BDF] bg-[#EEF2FF] px-2.5 py-0.5 rounded-full">
                          {plan.status.toLowerCase()}
                        </span>
                        <span className="text-base font-semibold text-[#111827]">{plan.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {plan.status === 'DRAFT' && (
                          <>
                            <button
                              onClick={() => {
                                setEditingPlanId(plan.id);
                                setEditingSummary(plan.summary);
                              }}
                              className="h-8 px-3 rounded-full bg-[#F8F9FC] border border-[#E5E7EB] text-[#111827]"
                            >
                              Edit summary
                            </button>
                            <button
                              onClick={() => handleApprovePlan(plan.id, false)}
                              className="h-8 px-3 rounded-full bg-[#ECFDF5] text-[#15803D] border border-[#A7F3D0] font-medium"
                            >
                              Approve
                            </button>
                          </>
                        )}
                        {plan.status !== 'PUBLISHED' && (
                          <button
                            onClick={() => handleApprovePlan(plan.id, true)}
                            className="h-8 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-white font-semibold shadow-sm"
                          >
                            Publish
                          </button>
                        )}
                      </div>
                    </div>

                    {editingPlanId === plan.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={editingSummary}
                          onChange={(e) => setEditingSummary(e.target.value)}
                          className="w-full bg-[#F8F9FC] border border-[#6C5CE7] rounded-lg p-3 text-[#111827]"
                        />
                        <button
                          onClick={() => handleSavePlanSummary(plan.id)}
                          className="h-8 px-4 rounded-full bg-[#6C5CE7] text-white font-semibold"
                        >
                          Save edits
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-[#4B5563]">{plan.summary}</p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] space-y-1.5">
                        <h4 className="font-semibold text-[#111827] mb-2">Priority tasks</h4>
                        {(plan.priorityTasks || []).map((pt: any, i: number) => (
                          <div key={i} className="flex justify-between py-1 text-xs tabular-nums">
                            <span className="truncate pr-2 text-[#111827]">{pt.title}</span>
                            <span className="font-mono text-[#6B7280] shrink-0">
                              {pt.priority.toLowerCase()} · due {pt.suggestedDueDate}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="p-4 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] space-y-1.5">
                        <h4 className="font-semibold text-[#111827] mb-2">Testing and critical fixes</h4>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-[#4B5563]">
                          {(plan.testingRequirements || []).map((req: string, i: number) => (
                            <li key={i}>{req}</li>
                          ))}
                          {(plan.criticalBugFixes || []).map((fix: any, i: number) => (
                            <li key={`f-${i}`} className="text-[#DC2626]">
                              {fix.title}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. ACCOUNTS, NOTIFICATIONS & AUDIT */}
          {section === 'security' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-4">
                <h3 className="text-sm font-semibold text-[#111827] flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
                  <span>Connected accounts</span>
                </h3>
                <div className="divide-y divide-[#F3F4F6]">
                  {accounts.map((acc) => (
                    <div key={acc.id} className="py-3 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-[#111827]">{acc.provider}</span>
                        <span className="ml-2 font-mono text-[#6B7280]">
                          {acc.username || acc.email || acc.providerUserId}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDisconnectProvider(acc.provider)}
                        className="h-7 px-2.5 rounded-full bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] flex items-center gap-1"
                      >
                        <Unlink className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Disconnect</span>
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleConnectGithubAccount}
                  className="pt-3 space-y-2 border-t border-[#E5E7EB]"
                >
                  <p className="text-[#4B5563]">Connect or rotate encrypted GitHub PAT</p>
                  <div className="flex gap-2">
                    <input
                      value={connectGhUser}
                      onChange={(e) => setConnectGhUser(e.target.value)}
                      placeholder="GitHub username"
                      className="flex-1 bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg px-3 py-1.5 text-[#111827]"
                    />
                    <input
                      type="password"
                      value={connectGhToken}
                      onChange={(e) => setConnectGhToken(e.target.value)}
                      placeholder="Access token"
                      className="flex-1 bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg px-3 py-1.5 text-[#111827]"
                    />
                    <button
                      type="submit"
                      className="h-8 px-4 rounded-full bg-[#6C5CE7] text-white font-semibold"
                    >
                      Save
                    </button>
                  </div>
                </form>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#111827] flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
                    <span>Notifications ({unreadCount} unread)</span>
                  </h3>
                  {unreadCount > 0 && (
                    <button onClick={handleMarkAllRead} className="text-[#5B4BDF] font-medium hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="divide-y divide-[#F3F4F6] max-h-56 overflow-y-auto">
                  {notifications.slice(0, 15).map((n) => (
                    <div key={n.id} className="py-2.5">
                      <div className={n.readAt ? 'text-[#6B7280]' : 'text-[#111827] font-semibold'}>
                        {n.title}
                      </div>
                      {n.body && <div className="text-xs text-[#6B7280] mt-0.5">{n.body}</div>}
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <p className="text-[#6B7280] py-6 text-center">No notifications</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm space-y-3">
                <h3 className="text-sm font-semibold text-[#111827] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
                  <span>Security audit log</span>
                </h3>
                <div className="max-h-56 overflow-y-auto divide-y divide-[#F3F4F6] font-mono text-xs tabular-nums">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                      <span>
                        <span className="text-[#5B4BDF] font-semibold">{log.action}</span> · {log.resourceType}
                        {log.resourceId ? `#${log.resourceId}` : ''}
                      </span>
                      <span className="text-[#6B7280]">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {auditLogs.length === 0 && (
                    <p className="text-[#6B7280] py-4 text-center">No audit events logged yet</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Agent Detail Drawer */}
      <DetailDrawer
        open={Boolean(selectedAgent)}
        onClose={() => setSelectedAgent(null)}
        title={selectedAgent?.name || 'Agent Telemetry'}
        subtitle={selectedAgent?.role}
      >
        {selectedAgent && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-[#F5F6FA] border border-[#E8E8F0] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#191927]">Responsibilities</span>
                <StatusBadge status={selectedAgent.exec?.status || 'READY'} />
              </div>
              <p className="text-[#737487] leading-relaxed">{selectedAgent.description}</p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-[#E8E8F0] space-y-2">
              <h4 className="font-semibold text-[#191927]">Latest Execution Record</h4>
              {selectedAgent.exec ? (
                <div className="space-y-1.5 text-[#737487]">
                  <div className="flex justify-between">
                    <span>Agent Run ID</span>
                    <span className="font-mono text-[#191927]">{selectedAgent.exec.id?.slice(0, 12)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status</span>
                    <span className="font-mono text-[#191927]">{selectedAgent.exec.status}</span>
                  </div>
                  {selectedAgent.exec.summary && (
                    <p className="pt-2 border-t border-[#E8E8F0] text-[#191927]">{selectedAgent.exec.summary}</p>
                  )}
                </div>
              ) : (
                <p className="text-[#A0A1B2]">
                  No recent AgentExecution log yet for this agent. Click &ldquo;Run Analysis&rdquo; to execute against the linked repository.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E8E8F0]">
              <SecondaryButton
                onClick={() => {
                  const target = selectedAgent.target;
                  setSelectedAgent(null);
                  if (target === 'tasks-tab') {
                    setActiveTab('tasks');
                  } else {
                    setSection(target);
                  }
                }}
              >
                Open Agent Workspace
              </SecondaryButton>
              <PrimaryButton
                onClick={() => {
                  setSelectedAgent(null);
                  handleRunAnalysis();
                }}
              >
                Run Analysis
              </PrimaryButton>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}

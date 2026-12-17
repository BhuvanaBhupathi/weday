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
import { api } from '../../lib/api';

type SubSection = 'analysis' | 'testing' | 'risks' | 'reports' | 'planning' | 'security';

const SEVERITY_TEXT: Record<string, string> = {
  CRITICAL: 'text-[#E5484D]',
  HIGH: 'text-[#D99B26]',
  MEDIUM: 'text-[#3B82F6]',
  LOW: 'text-[#A3A9B8]',
};

export default function IntelligenceView() {
  const { activeBand, setActiveTab } = useWorkspaceStore();
  const [section, setSection] = useState<SubSection>('analysis');
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      const [anaRes, testRes, riskRes, repRes, planRes, accRes, logRes, notifRes, schedRes] =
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

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0B0D14] text-[#EEF0F5] overflow-hidden select-none">
      {/* Header + Slide-Bar Navigation with Close */}
      <ScrollableHeader
        onClose={() => setActiveTab('overview')}
        closeLabel="Close Intelligence hub"
      >
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <Cpu className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
            <span className="text-sm font-medium text-[#EEF0F5] whitespace-nowrap">
              Intelligence
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#11141C] p-0.5 rounded-lg border border-[rgba(238,240,245,0.1)] shrink-0">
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
                  className={`h-7 px-2.5 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors duration-150 tabular-nums ${
                    active
                      ? 'bg-[#1A1E28] text-[#EEF0F5]'
                      : 'text-[#A3A9B8] hover:text-[#EEF0F5]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#7A8296]" strokeWidth={1.5} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('traceability')}
            className="h-7 px-2.5 rounded-md bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.1)] text-xs font-medium text-[#EEF0F5] whitespace-nowrap transition-colors duration-150"
          >
            Select repository
          </button>
          <button
            onClick={handleRunAnalysis}
            disabled={loading}
            className="h-7 px-3 rounded-md bg-[#EEF0F5] hover:bg-white text-[#0B0D14] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors duration-150 disabled:opacity-50"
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
          {/* 1. PROJECT ANALYSIS */}
          {section === 'analysis' && (
            <div className="space-y-6">
              {!latestAnalysis ? (
                <div className="p-8 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] text-center space-y-3">
                  <FileCode2 className="w-6 h-6 text-[#7A8296] mx-auto" strokeWidth={1.5} />
                  <h2 className="text-base font-medium">No project analysis snapshot yet</h2>
                  <p className="text-xs text-[#A3A9B8] max-w-lg mx-auto">
                    Connect a repository in Git and traceability, then run project analysis to inspect source metrics, classify modules, and propose backlog tasks for team approval.
                  </p>
                  <button
                    onClick={handleRunAnalysis}
                    disabled={loading}
                    className="h-9 px-4 rounded-lg bg-[#EEF0F5] hover:bg-white text-[#0B0D14] text-xs font-medium"
                  >
                    Analyze connected repository
                  </button>
                </div>
              ) : (
                <>
                  <div className="p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-[#3B82F6] tabular-nums">
                          {latestAnalysis.repoFullName} · branch {latestAnalysis.branch}
                        </p>
                        <h2 className="text-base font-medium mt-1">Project and architecture summary</h2>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-[#0B0D14] border border-[rgba(238,240,245,0.08)] text-xs font-mono text-[#A3A9B8] tabular-nums">
                        Inspected {latestAnalysis.inspectedFiles?.length || 0} of{' '}
                        {latestAnalysis.totalRepoFiles || 0} files
                      </span>
                    </div>
                    <p className="text-sm text-[#EEF0F5] leading-relaxed">
                      {latestAnalysis.projectOverview}
                    </p>
                    <p className="text-xs text-[#A3A9B8] leading-relaxed">
                      {latestAnalysis.architectureSummary}
                    </p>
                  </div>

                  {/* Calibrated Metrics Row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3">
                      <h3 className="text-xs text-[#7A8296]">Detected stack</h3>
                      <div className="flex flex-wrap gap-2">
                        {(latestAnalysis.techStack?.frameworks || []).map((fw: string) => (
                          <span
                            key={fw}
                            className="px-2 py-0.5 rounded bg-[#1A1E28] border border-[rgba(238,240,245,0.1)] text-[#EEF0F5] text-xs font-mono"
                          >
                            {fw}
                          </span>
                        ))}
                        {(latestAnalysis.techStack?.languages || []).slice(0, 6).map((lang: string) => (
                          <span
                            key={lang}
                            className="px-2 py-0.5 rounded bg-[#0B0D14] border border-[rgba(238,240,245,0.06)] text-[#A3A9B8] text-xs font-mono"
                          >
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-2 text-xs">
                      <h3 className="text-xs text-[#7A8296]">Measured codebase counts</h3>
                      <div className="flex justify-between tabular-nums">
                        <span className="text-[#A3A9B8]">Source files</span>
                        <span className="font-mono font-medium">{metrics.sourceFilesCount ?? 0}</span>
                      </div>
                      <div className="flex justify-between tabular-nums">
                        <span className="text-[#A3A9B8]">Test files</span>
                        <span className="font-mono font-medium">{metrics.testFilesCount ?? 0}</span>
                      </div>
                      <div className="flex justify-between tabular-nums">
                        <span className="text-[#A3A9B8]">CI workflow config</span>
                        <span className="font-mono">{metrics.hasCiConfig ? 'Present' : 'Missing'}</span>
                      </div>
                      <div className="flex justify-between tabular-nums">
                        <span className="text-[#A3A9B8]">TODO and FIXME markers</span>
                        <span className="font-mono">{metrics.todoMarkers?.length ?? 0}</span>
                      </div>
                    </div>

                    <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-2">
                      <h3 className="text-xs text-[#7A8296]">Inspected file scope</h3>
                      <div className="max-h-24 overflow-y-auto space-y-1 text-xs font-mono text-[#A3A9B8]">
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
                    <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3">
                      <h3 className="text-xs text-[#7A8296]">Module classification</h3>
                      <div className="divide-y divide-[rgba(238,240,245,0.06)]">
                        {(latestAnalysis.moduleClassification || []).map((m: any) => (
                          <div key={m.name} className="py-2.5 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-mono font-medium text-[#EEF0F5]">{m.name}</span>
                              <span className="ml-2 text-[#7A8296]">({m.category})</span>
                            </div>
                            <span className="text-xs font-mono text-[#A3A9B8] tabular-nums">
                              {m.fileCount} files · {m.completeness.toLowerCase()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-4 text-xs">
                      <div>
                        <h3 className="text-xs text-[#7A8296] mb-1.5">Missing components and quality notes</h3>
                        <ul className="list-disc pl-4 space-y-1 text-[#A3A9B8]">
                          {(latestAnalysis.missingComponents || []).map((x: string, i: number) => (
                            <li key={i} className="text-[#E5484D]">
                              {x}
                            </li>
                          ))}
                          {(latestAnalysis.codeQualityNotes || []).map((x: string, i: number) => (
                            <li key={`q-${i}`}>{x}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3 className="text-xs text-[#7A8296] mb-1.5">Next recommendations</h3>
                        <ul className="list-disc pl-4 space-y-1 text-[#4CC38A]">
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
                  <h2 className="text-base font-medium">Testing and CI quality</h2>
                  <p className="text-xs text-[#7A8296]">
                    Pass rate measures test execution assertions; code coverage remains Unavailable until explicit coverage metrics are reported.
                  </p>
                </div>
                <button
                  onClick={handleSyncTests}
                  disabled={loading}
                  className="h-8 px-3 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.1)] text-xs font-medium text-[#EEF0F5] flex items-center gap-2 transition-colors duration-150"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#7A8296]" strokeWidth={1.5} />
                  <span>Sync GitHub Actions</span>
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
                  <p className="text-xs text-[#7A8296]">Recorded runs</p>
                  <p className="text-3xl font-medium tabular-nums mt-2 leading-none">
                    {testingData?.totalRuns ?? 0}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
                  <p className="text-xs text-[#7A8296]">Average pass rate</p>
                  <p className="text-3xl font-medium tabular-nums mt-2 leading-none text-[#4CC38A]">
                    {testingData?.averagePassRate ?? 0}%
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
                  <p className="text-xs text-[#7A8296]">Latest failed cases</p>
                  <p
                    className={`text-3xl font-medium tabular-nums mt-2 leading-none ${
                      (testingData?.latestRun?.failedTests ?? 0) > 0
                        ? 'text-[#E5484D]'
                        : 'text-[#EEF0F5]'
                    }`}
                  >
                    {testingData?.latestRun?.failedTests ?? 0}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
                  <p className="text-xs text-[#7A8296]">Code coverage</p>
                  <p className="text-3xl font-medium tabular-nums mt-2 leading-none text-[#EEF0F5]">
                    {testingData?.latestRun?.coveragePercent != null
                      ? `${testingData.latestRun.coveragePercent}%`
                      : 'Unavailable'}
                  </p>
                </div>
              </div>

              {/* Calibrated Bar Chart + Structured Test Ingestion */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-4">
                  <h3 className="text-sm font-medium">Run pass rate comparison</h3>
                  {recentRuns.length > 0 ? (
                    <div className="h-[220px] flex items-end gap-3 pt-4 border-b border-[rgba(238,240,245,0.08)] pb-2">
                      {recentRuns.map((run: any, idx: number) => {
                        const isLatest = idx === recentRuns.length - 1;
                        const hasFailures = (run.failedTests ?? 0) > 0 || run.buildStatus === 'failure';
                        const heightPct = Math.max(8, Math.round(run.passRate ?? 0));
                        return (
                          <div key={run.id} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                            <span className="text-xs font-mono tabular-nums text-[#A3A9B8]">
                              {run.passRate}%
                            </span>
                            <div
                              className="w-full max-w-[44px] rounded-t-md transition-[height,background-color] duration-200"
                              style={{
                                height: `${heightPct}%`,
                                backgroundColor: hasFailures
                                  ? '#E5484D'
                                  : isLatest
                                  ? '#3B82F6'
                                  : '#262C3B',
                              }}
                              title={`${run.workflowName}: ${run.passRate}%`}
                            />
                            <span className="text-xs font-mono text-[#7A8296] truncate max-w-full">
                              #{idx + 1}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-xs text-[#7A8296]">
                      No test runs recorded yet
                    </div>
                  )}

                  {/* Run Diagnostics List */}
                  <div className="divide-y divide-[rgba(238,240,245,0.06)] max-h-56 overflow-y-auto">
                    {(testingData?.runs || []).map((run: any) => (
                      <div key={run.id} className="py-3 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#EEF0F5]">{run.workflowName}</span>
                          <span
                            className={`font-mono tabular-nums ${
                              run.failedTests > 0 || run.buildStatus === 'failure'
                                ? 'text-[#E5484D]'
                                : 'text-[#4CC38A]'
                            }`}
                          >
                            {run.buildStatus} · {run.passRate}%
                          </span>
                        </div>
                        <p className="text-xs text-[#7A8296] font-mono tabular-nums">
                          {run.passedTests} passed · {run.failedTests} failed · {run.skippedTests} skipped · {run.branch}
                        </p>
                        {run.failureAnalysis && (
                          <p className="text-xs text-[#E5484D] pt-1">{run.failureAnalysis}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={handleIngestTestRun}
                  className="p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3 text-xs self-start"
                >
                  <h3 className="text-sm font-medium">Record test results</h3>
                  <div>
                    <label className="block text-xs text-[#A3A9B8] mb-1">Suite or workflow</label>
                    <input
                      value={ingestWorkflow}
                      onChange={(e) => setIngestWorkflow(e.target.value)}
                      className="w-full bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg px-3 py-2 text-xs text-[#EEF0F5] focus:outline-none focus:border-[#3B82F6]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A3A9B8] mb-1">Measured coverage %</label>
                    <input
                      value={ingestCoverage}
                      onChange={(e) => setIngestCoverage(e.target.value)}
                      placeholder="Leave empty if unmeasured"
                      className="w-full bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg px-3 py-2 text-xs text-[#EEF0F5] focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A3A9B8] mb-1">
                      Cases (name|status|error per line)
                    </label>
                    <textarea
                      rows={5}
                      value={ingestCasesText}
                      onChange={(e) => setIngestCasesText(e.target.value)}
                      className="w-full bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg p-3 font-mono text-xs text-[#EEF0F5] focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-9 rounded-lg bg-[#EEF0F5] hover:bg-white text-[#0B0D14] font-medium transition-colors duration-150"
                  >
                    Save and analyze test run
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* 3. RISK MANAGEMENT */}
          {section === 'risks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-medium">Project risk ledger</h2>
                  <p className="text-xs text-[#7A8296]">
                    Confirmed build/issue risks are tagged separately from unconfirmed heuristic observations.
                  </p>
                </div>
                <button
                  onClick={handleAssessRisks}
                  disabled={loading}
                  className="h-8 px-3.5 rounded-lg bg-[#EEF0F5] hover:bg-white text-[#0B0D14] text-xs font-medium"
                >
                  Re-evaluate risks
                </button>
              </div>

              <div className="divide-y divide-[rgba(238,240,245,0.08)] rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
                {risks.map((risk) => (
                  <div key={risk.id} className="p-5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`font-mono font-medium ${
                            SEVERITY_TEXT[risk.severity] || SEVERITY_TEXT.MEDIUM
                          }`}
                        >
                          {risk.severity.toLowerCase()}
                        </span>
                        <span className="font-mono text-[#7A8296]">
                          {risk.isConfirmed ? 'confirmed' : 'observation'}
                        </span>
                        <span className="text-sm font-medium text-[#EEF0F5]">{risk.title}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[#7A8296]">{risk.status.toLowerCase()}</span>
                        {risk.status === 'OPEN' && (
                          <>
                            <button
                              onClick={() => handleRiskStatus(risk.id, 'MITIGATED')}
                              className="h-7 px-2.5 rounded-md bg-[#1A1E28] hover:bg-[#232836] text-[#4CC38A] border border-[rgba(238,240,245,0.08)]"
                            >
                              Mitigate
                            </button>
                            <button
                              onClick={() => handleRiskStatus(risk.id, 'ACCEPTED')}
                              className="h-7 px-2.5 rounded-md bg-[#1A1E28] hover:bg-[#232836] text-[#A3A9B8] border border-[rgba(238,240,245,0.08)]"
                            >
                              Accept
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <p className="text-[#A3A9B8]">{risk.description}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs text-[#7A8296]">
                      <div>
                        <span className="text-[#EEF0F5]">Component:</span> {risk.affectedComponent}
                      </div>
                      <div>
                        <span className="text-[#EEF0F5]">Evidence:</span> {risk.evidence}
                      </div>
                      <div>
                        <span className="text-[#EEF0F5]">Action:</span> {risk.recommendedSolution}
                      </div>
                    </div>
                  </div>
                ))}
                {risks.length === 0 && (
                  <div className="p-8 text-center text-xs text-[#7A8296]">
                    No project risks recorded yet
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. REPORTS */}
          {section === 'reports' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-medium">Engineering reports</h2>
                <div className="flex items-center gap-2">
                  {(['DAILY', 'WEEKLY', 'PROJECT_ANALYSIS'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => handleGenerateReport(t)}
                      className="h-8 px-3 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.1)] text-xs font-medium text-[#EEF0F5]"
                    >
                      Generate {t.toLowerCase().replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  {reports.map((rep) => (
                    <button
                      key={rep.id}
                      onClick={() => setSelectedReport(rep)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors duration-150 text-xs ${
                        selectedReport?.id === rep.id
                          ? 'bg-[#1A1E28] border-[#3B82F6]/60'
                          : 'bg-[#11141C] border-[rgba(238,240,245,0.08)] hover:border-[rgba(238,240,245,0.18)]'
                      }`}
                    >
                      <div className="font-medium text-[#EEF0F5]">{rep.title}</div>
                      <div className="text-xs font-mono text-[#7A8296] mt-1 tabular-nums">
                        {new Date(rep.generatedAt).toLocaleString()} · {rep.type.toLowerCase()}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="lg:col-span-2 p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-4 text-xs">
                  {selectedReport ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(238,240,245,0.08)] pb-4">
                        <div>
                          <h3 className="text-base font-medium text-[#EEF0F5]">
                            {selectedReport.title}
                          </h3>
                          <p className="text-xs font-mono text-[#7A8296] tabular-nums mt-0.5">
                            Generated {new Date(selectedReport.generatedAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDownloadCsv(selectedReport.id)}
                            className="h-8 px-3 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.1)] flex items-center gap-1.5"
                          >
                            <Download className="w-4 h-4 text-[#A3A9B8]" strokeWidth={1.5} />
                            <span>Export CSV</span>
                          </button>
                          <button
                            onClick={() => window.print()}
                            className="h-8 px-3 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.1)] flex items-center gap-1.5"
                          >
                            <Printer className="w-4 h-4 text-[#A3A9B8]" strokeWidth={1.5} />
                            <span>Print PDF</span>
                          </button>
                          <button
                            onClick={() => setSelectedReport(null)}
                            title="Close report preview"
                            aria-label="Close report preview"
                            className="h-8 w-8 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.1)] flex items-center justify-center text-[#A3A9B8] hover:text-white"
                          >
                            <X className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-[#EEF0F5] leading-relaxed">
                        {selectedReport.summary}
                      </p>
                      <div>
                        <span className="text-xs text-[#7A8296]">Data sources:</span>
                        <div className="flex flex-wrap gap-2 mt-1.5">
                          {(selectedReport.dataSources || []).map((ds: string) => (
                            <span
                              key={ds}
                              className="px-2 py-0.5 rounded bg-[#0B0D14] border border-[rgba(238,240,245,0.08)] font-mono text-xs text-[#A3A9B8]"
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
                <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-medium text-[#EEF0F5]">Automated Report Schedule</h3>
                      <p className="text-xs text-[#7A8296]">
                        Configure recurring daily, weekly, and next-week plan generation with explicit timezone control.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleSaveSchedule}
                        disabled={savingSchedule}
                        className="h-8 px-3 rounded-lg bg-[#EEF0F5] hover:bg-white text-[#0B0D14] text-xs font-medium disabled:opacity-60"
                      >
                        {savingSchedule ? 'Saving...' : 'Save Schedule'}
                      </button>
                      <button
                        onClick={handleRunScheduleNow}
                        disabled={loading}
                        className="h-8 px-3 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.1)] text-xs font-medium text-[#EEF0F5]"
                      >
                        Run Due Check Now
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                    <label className="flex items-center gap-2 p-3 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.08)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(schedule.enabled)}
                        onChange={(e) => setSchedule({ ...schedule, enabled: e.target.checked })}
                        className="accent-violet-500"
                      />
                      <span className="text-[#EEF0F5] font-medium">Scheduler Enabled</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.08)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(schedule.dailyEnabled)}
                        onChange={(e) => setSchedule({ ...schedule, dailyEnabled: e.target.checked })}
                        className="accent-violet-500"
                      />
                      <span className="text-[#A3A9B8]">Daily Report ({schedule.dailyHour ?? 9}:00)</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.08)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(schedule.weeklyEnabled)}
                        onChange={(e) => setSchedule({ ...schedule, weeklyEnabled: e.target.checked })}
                        className="accent-violet-500"
                      />
                      <span className="text-[#A3A9B8]">Weekly Report</span>
                    </label>
                    <label className="flex items-center gap-2 p-3 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.08)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(schedule.planEnabled)}
                        onChange={(e) => setSchedule({ ...schedule, planEnabled: e.target.checked })}
                        className="accent-violet-500"
                      />
                      <span className="text-[#A3A9B8]">Auto Next-Week Plan</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="block text-[#7A8296] mb-1">Timezone</span>
                      <select
                        value={schedule.timezone || 'UTC'}
                        onChange={(e) => setSchedule({ ...schedule, timezone: e.target.value })}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] text-[#EEF0F5]"
                      >
                        <option value="UTC">UTC</option>
                        <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                        <option value="America/New_York">America/New_York (ET)</option>
                        <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                        <option value="Europe/London">Europe/London (UK)</option>
                      </select>
                    </div>
                    <div>
                      <span className="block text-[#7A8296] mb-1">Weekly Run Day</span>
                      <select
                        value={schedule.weeklyDay ?? 5}
                        onChange={(e) => setSchedule({ ...schedule, weeklyDay: Number(e.target.value) })}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] text-[#EEF0F5]"
                      >
                        <option value={1}>Monday</option>
                        <option value={3}>Wednesday</option>
                        <option value={5}>Friday</option>
                        <option value={6}>Saturday</option>
                        <option value={0}>Sunday</option>
                      </select>
                    </div>
                    <div>
                      <span className="block text-[#7A8296] mb-1">Last Run Status</span>
                      <div className="h-8 px-2.5 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.08)] flex items-center text-[#A3A9B8] font-mono truncate">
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
          )}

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
                  className="h-8 px-3.5 rounded-lg bg-[#EEF0F5] hover:bg-white text-[#0B0D14] text-xs font-medium"
                >
                  Generate draft plan
                </button>
              </div>

              <div className="space-y-4">
                {weeklyPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[#3B82F6]">{plan.status.toLowerCase()}</span>
                        <span className="text-base font-medium text-[#EEF0F5]">{plan.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {plan.status === 'DRAFT' && (
                          <>
                            <button
                              onClick={() => {
                                setEditingPlanId(plan.id);
                                setEditingSummary(plan.summary);
                              }}
                              className="h-8 px-3 rounded-lg bg-[#1A1E28] border border-[rgba(238,240,245,0.1)]"
                            >
                              Edit summary
                            </button>
                            <button
                              onClick={() => handleApprovePlan(plan.id, false)}
                              className="h-8 px-3 rounded-lg bg-[#1A1E28] text-[#4CC38A] border border-[rgba(238,240,245,0.1)]"
                            >
                              Approve
                            </button>
                          </>
                        )}
                        {plan.status !== 'PUBLISHED' && (
                          <button
                            onClick={() => handleApprovePlan(plan.id, true)}
                            className="h-8 px-3.5 rounded-lg bg-[#EEF0F5] text-[#0B0D14] font-medium"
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
                          className="w-full bg-[#0B0D14] border border-[#3B82F6] rounded-lg p-3 text-[#EEF0F5]"
                        />
                        <button
                          onClick={() => handleSavePlanSummary(plan.id)}
                          className="h-8 px-3 rounded-lg bg-[#3B82F6] text-white font-medium"
                        >
                          Save edits
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-[#A3A9B8]">{plan.summary}</p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.06)] space-y-1.5">
                        <h4 className="font-medium text-[#EEF0F5] mb-2">Priority tasks</h4>
                        {(plan.priorityTasks || []).map((pt: any, i: number) => (
                          <div key={i} className="flex justify-between py-1 text-xs tabular-nums">
                            <span className="truncate pr-2 text-[#EEF0F5]">{pt.title}</span>
                            <span className="font-mono text-[#7A8296] shrink-0">
                              {pt.priority.toLowerCase()} · due {pt.suggestedDueDate}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="p-4 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.06)] space-y-1.5">
                        <h4 className="font-medium text-[#EEF0F5] mb-2">Testing and critical fixes</h4>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-[#A3A9B8]">
                          {(plan.testingRequirements || []).map((req: string, i: number) => (
                            <li key={i}>{req}</li>
                          ))}
                          {(plan.criticalBugFixes || []).map((fix: any, i: number) => (
                            <li key={`f-${i}`} className="text-[#E5484D]">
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
              <div className="p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-4">
                <h3 className="text-sm font-medium flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
                  <span>Connected accounts</span>
                </h3>
                <div className="divide-y divide-[rgba(238,240,245,0.06)]">
                  {accounts.map((acc) => (
                    <div key={acc.id} className="py-3 flex items-center justify-between">
                      <div>
                        <span className="font-medium text-[#EEF0F5]">{acc.provider}</span>
                        <span className="ml-2 font-mono text-[#7A8296]">
                          {acc.username || acc.email || acc.providerUserId}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDisconnectProvider(acc.provider)}
                        className="h-7 px-2.5 rounded-md bg-[#1A1E28] text-[#E5484D] flex items-center gap-1"
                      >
                        <Unlink className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Disconnect</span>
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleConnectGithubAccount}
                  className="pt-3 space-y-2 border-t border-[rgba(238,240,245,0.08)]"
                >
                  <p className="text-[#A3A9B8]">Connect or rotate encrypted GitHub PAT</p>
                  <div className="flex gap-2">
                    <input
                      value={connectGhUser}
                      onChange={(e) => setConnectGhUser(e.target.value)}
                      placeholder="GitHub username"
                      className="flex-1 bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg px-3 py-1.5 text-[#EEF0F5]"
                    />
                    <input
                      type="password"
                      value={connectGhToken}
                      onChange={(e) => setConnectGhToken(e.target.value)}
                      placeholder="Access token"
                      className="flex-1 bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg px-3 py-1.5 text-[#EEF0F5]"
                    />
                    <button
                      type="submit"
                      className="h-8 px-3 rounded-lg bg-[#EEF0F5] text-[#0B0D14] font-medium"
                    >
                      Save
                    </button>
                  </div>
                </form>
              </div>

              <div className="p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
                    <span>Notifications ({unreadCount} unread)</span>
                  </h3>
                  {unreadCount > 0 && (
                    <button onClick={handleMarkAllRead} className="text-[#3B82F6] underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="divide-y divide-[rgba(238,240,245,0.06)] max-h-56 overflow-y-auto">
                  {notifications.slice(0, 15).map((n) => (
                    <div key={n.id} className="py-2.5">
                      <div className={n.readAt ? 'text-[#7A8296]' : 'text-[#EEF0F5] font-medium'}>
                        {n.title}
                      </div>
                      {n.body && <div className="text-xs text-[#7A8296] mt-0.5">{n.body}</div>}
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <p className="text-[#7A8296] py-6 text-center">No notifications</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-2 p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] space-y-3">
                <h3 className="text-sm font-medium flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
                  <span>Security audit log</span>
                </h3>
                <div className="max-h-56 overflow-y-auto divide-y divide-[rgba(238,240,245,0.06)] font-mono text-xs tabular-nums">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                      <span>
                        <span className="text-[#3B82F6]">{log.action}</span> · {log.resourceType}
                        {log.resourceId ? `#${log.resourceId}` : ''}
                      </span>
                      <span className="text-[#7A8296]">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {auditLogs.length === 0 && (
                    <p className="text-[#7A8296] py-4 text-center">No audit events logged yet</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

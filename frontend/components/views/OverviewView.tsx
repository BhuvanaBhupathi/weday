'use client';

import React, { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import { signatureColorFor } from '../../lib/signature-colors';

export default function OverviewView() {
  const { activeBand, setActiveTab } = useWorkspaceStore();
  const [summary, setSummary] = useState<any | null>(null);
  const [intel, setIntel] = useState<any | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [concerns, setConcerns] = useState<any[]>([]);

  useEffect(() => {
    if (!activeBand) return;
    loadDashboardData();
  }, [activeBand]);

  async function loadDashboardData() {
    if (!activeBand) return;
    try {
      const [sumData, tasksData, concernsData, intelData] = await Promise.all([
        api.get(`/bands/${activeBand.id}/memory/summary`).catch(() => null),
        api.get(`/bands/${activeBand.id}/tasks`).catch(() => []),
        api.get(`/bands/${activeBand.id}/concerns`).catch(() => []),
        api.get(`/intelligence/bands/${activeBand.id}/dashboard`).catch(() => null),
      ]);
      setSummary(sumData);
      setTasks(tasksData);
      setConcerns(concernsData);
      setIntel(intelData);
    } catch (err) {
      console.error('Failed to load overview data', err);
    }
  }

  const widgets = intel?.widgets || {};
  const completedCount = tasks.filter((t) => t.status === 'DONE').length;
  const activeCount = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').length;
  const testRuns = (intel?.testingAnalytics?.runs || []).slice(0, 8).reverse();
  const openRisks = intel?.openRisks || [];
  const passRate = intel?.testingAnalytics?.averagePassRate ?? null;

  // Build SVG path points for calibrated trajectory chart
  const chartW = 640;
  const chartH = 220;
  const padX = 36;
  const padY = 20;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;

  const chartPoints = testRuns.map((run: any, idx: number) => {
    const x =
      testRuns.length > 1
        ? padX + (idx / (testRuns.length - 1)) * plotW
        : padX + plotW / 2;
    const rate = Math.max(0, Math.min(100, Number(run.passRate ?? 0)));
    const y = padY + plotH - (rate / 100) * plotH;
    return { x, y, rate, label: run.workflowName, branch: run.branch, failed: run.failedTests };
  });

  const linePath =
    chartPoints.length > 1
      ? chartPoints
          .map((pt: any, i: number) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
          .join(' ')
      : '';

  const areaPath =
    chartPoints.length > 1
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${chartPoints[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : '';

  return (
    <div className="flex-1 p-6 md:p-8 overflow-y-auto bg-[#0B0D14] text-[#EEF0F5] select-none">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[rgba(238,240,245,0.08)]">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#7A8296] tabular-nums">
              {activeBand?.slug || 'workspace'} · prd v{summary?.prd?.latestVersion ?? '1'} ·{' '}
              {intel?.repo?.fullName || 'no repository linked'}
            </p>
            <h1 className="text-3xl font-medium tracking-tight text-[#EEF0F5]">
              {activeBand ? activeBand.name : 'Project overview'}
            </h1>
            <p className="text-sm text-[#A3A9B8] max-w-2xl">
              {activeBand?.description ||
                'Requirements, architecture blueprints, source discussions, and CI health in one ledger.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('prd')}
              className="h-9 px-4 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-[rgba(238,240,245,0.1)] text-xs font-medium text-[#EEF0F5] transition-colors duration-150"
            >
              Open PRD
            </button>
            <button
              onClick={() => setActiveTab('intelligence')}
              className="h-9 px-4 rounded-lg bg-[#EEF0F5] hover:bg-white text-[#0B0D14] text-xs font-medium flex items-center gap-2 transition-colors duration-150"
            >
              <span>Intelligence hub</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* 4 Compact Stat Cards — Pure numbers, tabular alignment, single ramp */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
            <p className="text-xs text-[#7A8296]">Project health</p>
            <p className="text-3xl font-medium tabular-nums text-[#EEF0F5] mt-2 leading-none">
              {widgets.projectHealth != null ? `${widgets.projectHealth}%` : '--'}
            </p>
            <p className="text-xs text-[#A3A9B8] mt-2 tabular-nums">
              {widgets.overallProgress != null
                ? `${widgets.overallProgress}% task completion`
                : `${completedCount} of ${tasks.length} tasks done`}
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
            <p className="text-xs text-[#7A8296]">Active tasks</p>
            <p className="text-3xl font-medium tabular-nums text-[#EEF0F5] mt-2 leading-none">
              {activeCount}
            </p>
            <p className="text-xs text-[#A3A9B8] mt-2 tabular-nums">
              {completedCount} completed · {widgets.aiRecommendedPending ?? 0} awaiting approval
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
            <p className="text-xs text-[#7A8296]">CI pass rate</p>
            <p
              className={`text-3xl font-medium tabular-nums mt-2 leading-none ${
                (widgets.failedTests ?? 0) > 0 ? 'text-[#E5484D]' : 'text-[#EEF0F5]'
              }`}
            >
              {passRate != null && testRuns.length > 0 ? `${passRate}%` : '--'}
            </p>
            <p className="text-xs text-[#A3A9B8] mt-2 tabular-nums">
              {widgets.failedTests ?? 0} failed cases across {testRuns.length} runs
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
            <p className="text-xs text-[#7A8296]">Open risks & concerns</p>
            <p
              className={`text-3xl font-medium tabular-nums mt-2 leading-none ${
                (widgets.criticalRisks ?? 0) > 0 ? 'text-[#E5484D]' : 'text-[#EEF0F5]'
              }`}
            >
              {(widgets.openRisksCount ?? 0) + concerns.length}
            </p>
            <p className="text-xs text-[#A3A9B8] mt-2 tabular-nums">
              {widgets.criticalRisks ?? 0} critical risks · {concerns.length} quality gates
            </p>
          </div>
        </div>

        {/* Asymmetric Primary Content: 2/3 Focal Trajectory Chart + 1/3 Priority Risk & Task Queue */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Focal Moment: CI Test Pass Rate Trajectory Chart */}
          <div className="lg:col-span-2 p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] flex flex-col justify-between min-h-[320px]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-medium text-[#EEF0F5]">
                  Build pass rate trajectory
                </h2>
                <p className="text-xs text-[#7A8296] mt-0.5">
                  Recent workflow executions vs 95% release target
                </p>
              </div>
              <button
                onClick={() => setActiveTab('intelligence')}
                className="text-xs text-[#A3A9B8] hover:text-[#EEF0F5] flex items-center gap-1 transition-colors duration-150"
              >
                <span>Open test telemetry</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>

            {testRuns.length > 0 ? (
              <div className="w-full">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full h-[230px] overflow-visible"
                  role="img"
                  aria-label="Build pass rate chart"
                >
                  <defs>
                    <linearGradient id="wedayCobaltFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal grid hairlines */}
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = padY + plotH - (tick / 100) * plotH;
                    return (
                      <g key={tick}>
                        <line
                          x1={padX}
                          y1={y}
                          x2={chartW - padX}
                          y2={y}
                          stroke="rgba(238,240,245,0.07)"
                          strokeWidth="1"
                        />
                        <text
                          x={padX - 8}
                          y={y + 4}
                          textAnchor="end"
                          fill="#7A8296"
                          fontSize="11"
                          fontFamily="var(--font-mono)"
                        >
                          {tick}%
                        </text>
                      </g>
                    );
                  })}

                  {/* 95% calibration target dashed baseline */}
                  <line
                    x1={padX}
                    y1={padY + plotH - 0.95 * plotH}
                    x2={chartW - padX}
                    y2={padY + plotH - 0.95 * plotH}
                    stroke="rgba(76, 195, 138, 0.35)"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />

                  {areaPath && <path d={areaPath} fill="url(#wedayCobaltFill)" />}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#3B82F6"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {chartPoints.map((pt: any, i: number) => (
                    <g key={i}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={i === chartPoints.length - 1 ? 4.5 : 3}
                        fill={pt.failed > 0 ? '#E5484D' : '#3B82F6'}
                        stroke="#11141C"
                        strokeWidth="1.5"
                      />
                      <text
                        x={pt.x}
                        y={chartH - 2}
                        textAnchor="middle"
                        fill="#7A8296"
                        fontSize="11"
                        fontFamily="var(--font-mono)"
                      >
                        #{i + 1}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-[rgba(238,240,245,0.08)] rounded-lg p-6 text-center">
                <p className="text-sm text-[#A3A9B8]">No CI workflow executions recorded yet</p>
                <p className="text-xs text-[#7A8296] mt-1">
                  Sync GitHub Actions or record a test suite inside Intelligence hub to plot build stability.
                </p>
              </div>
            )}
          </div>

          {/* Narrower Complementary Panel: Open Risks & Recent Commits */}
          <div className="p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-medium text-[#EEF0F5]">Active risks</h2>
              <button
                onClick={() => setActiveTab('intelligence')}
                className="text-xs text-[#A3A9B8] hover:text-[#EEF0F5] flex items-center gap-1 transition-colors duration-150"
              >
                <span>Inspect</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 space-y-2">
              {openRisks.slice(0, 4).map((risk: any) => (
                <div
                  key={risk.id}
                  className="p-3 rounded-lg bg-[#0B0D14] border border-[rgba(238,240,245,0.06)] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#EEF0F5] truncate">{risk.title}</p>
                    <p className="text-xs text-[#7A8296] mt-0.5 truncate font-mono">
                      {risk.affectedComponent} · {risk.isConfirmed ? 'confirmed' : 'observation'}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-mono shrink-0 ${
                      risk.severity === 'CRITICAL' || risk.severity === 'HIGH'
                        ? 'text-[#E5484D]'
                        : 'text-[#A3A9B8]'
                    }`}
                  >
                    {risk.severity.toLowerCase()}
                  </span>
                </div>
              ))}

              {openRisks.length === 0 && (
                <div className="py-10 text-center text-xs text-[#7A8296]">
                  No open risks flagged for this project
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Aligned Secondary Row: Recent Tasks & Open Quality Gates */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-medium text-[#EEF0F5]">Project tasks</h2>
              <button
                onClick={() => setActiveTab('tasks')}
                className="text-xs text-[#A3A9B8] hover:text-[#EEF0F5] flex items-center gap-1 transition-colors duration-150"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="divide-y divide-[rgba(238,240,245,0.06)]">
              {tasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="py-3 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-normal text-[#EEF0F5] truncate">{task.title}</p>
                    <p className="text-xs text-[#7A8296] mt-0.5 font-mono">
                      {task.status.toLowerCase().replace('_', ' ')} · {task.priority.toLowerCase()}
                    </p>
                  </div>
                  <span className="text-xs text-[#7A8296] font-mono tabular-nums shrink-0">
                    {new Date(task.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
              {tasks.length === 0 && (
                <p className="text-xs text-[#7A8296] text-center py-8">No tasks created yet</p>
              )}
            </div>
          </div>

          <div className="p-6 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.08)]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-medium text-[#EEF0F5]">Concerns and quality gates</h2>
              <button
                onClick={() => setActiveTab('tasks')}
                className="text-xs text-[#A3A9B8] hover:text-[#EEF0F5] flex items-center gap-1 transition-colors duration-150"
              >
                <span>Open board</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="divide-y divide-[rgba(238,240,245,0.06)]">
              {concerns.slice(0, 5).map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <p className="text-sm font-normal text-[#EEF0F5] truncate">{c.title}</p>
                    <p className="text-xs text-[#7A8296] mt-0.5">
                      <span className="font-mono">{c.status.toLowerCase().replace('_', ' ')}</span> · by{' '}
                      <span className="font-medium" style={{ color: signatureColorFor(c.reporter) }}>
                        {c.reporter?.displayName || 'Developer'}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('tasks')}
                    className="h-7 px-3 rounded-md bg-[#1A1E28] hover:bg-[#232836] text-xs font-medium text-[#EEF0F5] shrink-0 transition-colors duration-150"
                  >
                    Verify
                  </button>
                </div>
              ))}

              {concerns.length === 0 && (
                <p className="text-xs text-[#7A8296] text-center py-8">
                  All concerns verified and closed
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

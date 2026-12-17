import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { ReportType, TaskStatus, WeeklyPlanStatus } from '@prisma/client';

@Injectable()
export class ReportingPlanningAgent {
  constructor(private readonly prisma: PrismaService) {}

  async generateReport(bandId: string, type: ReportType, createdById?: string) {
    const [band, repo, tasks, commits, pullRequests, issues, testRuns, risks, latestAnalysis] =
      await Promise.all([
        this.prisma.band.findUnique({ where: { id: bandId }, select: { id: true, name: true } }),
        this.prisma.gitRepository.findFirst({ where: { bandId } }),
        this.prisma.task.findMany({
          where: { bandId },
          include: { assignee: { select: { displayName: true, username: true, email: true } } },
        }),
        this.prisma.gitCommit.findMany({ where: { repository: { bandId } }, orderBy: { committedAt: 'desc' }, take: 20 }),
        this.prisma.pullRequest.findMany({ where: { repository: { bandId } }, orderBy: { createdAt: 'desc' }, take: 15 }),
        this.prisma.gitIssue.findMany({ where: { bandId }, orderBy: { updatedAt: 'desc' }, take: 20 }),
        this.prisma.testRun.findMany({ where: { bandId }, orderBy: { executedAt: 'desc' }, take: 10 }),
        this.prisma.riskAssessment.findMany({ where: { bandId, status: 'OPEN' } }),
        this.prisma.codeAnalysis.findFirst({ where: { bandId }, orderBy: { createdAt: 'desc' } }),
      ]);

    const completedTasks = tasks.filter((t) => t.status === TaskStatus.DONE);
    const pendingTasks = tasks.filter((t) => t.status !== TaskStatus.DONE && t.status !== TaskStatus.CANCELLED);
    const blockedTasks = tasks.filter((t) => t.status === TaskStatus.BLOCKED);
    const completionPct = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 1000) / 10 : 0;

    const latestTest = testRuns[0] || null;
    const avgPassRate =
      testRuns.length > 0
        ? Math.round((testRuns.reduce((s, r) => s + r.passRate, 0) / testRuns.length) * 10) / 10
        : 0;

    const dataSources: string[] = [
      `tasks (${tasks.length} records)`,
      `commits (${commits.length} recent)`,
      `pull_requests (${pullRequests.length})`,
      `git_issues (${issues.length})`,
      `test_runs (${testRuns.length})`,
      `risk_assessments (${risks.length} open)`,
    ];
    if (latestAnalysis) {
      dataSources.push(
        `code_analysis (${latestAnalysis.inspectedFiles.length}/${latestAnalysis.totalRepoFiles} files on ${latestAnalysis.branch})`,
      );
    }

    const recommendations: string[] = [];
    if (risks.some((r) => r.severity === 'CRITICAL')) {
      recommendations.push('Prioritize mitigating CRITICAL open risks before merging release branches.');
    }
    if (latestTest && latestTest.failedTests > 0) {
      recommendations.push(`Resolve ${latestTest.failedTests} failing test(s) in ${latestTest.workflowName}.`);
    }
    if (blockedTasks.length > 0) {
      recommendations.push(`Unblock ${blockedTasks.length} stalled task(s) blocking team throughput.`);
    }
    if (!latestAnalysis) {
      recommendations.push('Run AI Project Analysis on the connected repository for architecture & debt insights.');
    }

    const timestampLabel = new Date().toISOString().slice(0, 10);
    const title =
      type === ReportType.DAILY
        ? `${band?.name || 'WEday'} Daily Engineering Report (${timestampLabel})`
        : type === ReportType.WEEKLY
          ? `${band?.name || 'WEday'} Weekly Progress & Risk Report (${timestampLabel})`
          : `${band?.name || 'WEday'} Project Architecture & Quality Report (${timestampLabel})`;

    const summary =
      type === ReportType.DAILY
        ? `${completedTasks.length} completed tasks, ${pendingTasks.length} pending, ${commits.length} recent commits, latest test pass rate ${latestTest?.passRate ?? 0}%, ${risks.length} open risks.`
        : type === ReportType.WEEKLY
          ? `Overall completion ${completionPct}% (${completedTasks.length}/${tasks.length} tasks). Average test pass rate ${avgPassRate}%. ${risks.length} open risks and ${pullRequests.filter((p) => p.state === 'OPEN').length} open PRs.`
          : latestAnalysis
            ? `${latestAnalysis.projectOverview} Inspected ${latestAnalysis.inspectedFiles.length} of ${latestAnalysis.totalRepoFiles} files.`
            : 'No project code analysis snapshot exists yet; trigger AI Project Analysis to populate deep repository findings.';

    const content = {
      project: band?.name || 'Workspace',
      repository: repo?.fullName || null,
      reportType: type,
      metrics: {
        totalTasks: tasks.length,
        completedTasks: completedTasks.length,
        pendingTasks: pendingTasks.length,
        blockedTasks: blockedTasks.length,
        completionPercentage: completionPct,
        recentCommits: commits.length,
        openPullRequests: pullRequests.filter((p) => p.state === 'OPEN').length,
        openIssues: issues.filter((i) => i.state === 'open').length,
        latestTestRun: latestTest
          ? {
              workflowName: latestTest.workflowName,
              passedTests: latestTest.passedTests,
              failedTests: latestTest.failedTests,
              skippedTests: latestTest.skippedTests,
              passRate: latestTest.passRate,
              coveragePercent: latestTest.coveragePercent,
            }
          : null,
        openRisksCount: risks.length,
        criticalRisksCount: risks.filter((r) => r.severity === 'CRITICAL').length,
      },
      completedTaskList: completedTasks.slice(0, 15).map((t) => ({
        id: t.id,
        title: t.title,
        category: t.category,
        assignee: t.assignee?.displayName || t.assignee?.username || 'Unassigned',
      })),
      pendingTaskList: pendingTasks.slice(0, 15).map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        priority: t.priority,
        assignee: t.assignee?.displayName || t.assignee?.username || 'Unassigned',
      })),
      openRisks: risks.slice(0, 10).map((r) => ({
        id: r.id,
        title: r.title,
        severity: r.severity,
        isConfirmed: r.isConfirmed,
        affectedComponent: r.affectedComponent,
      })),
      architecture: latestAnalysis
        ? {
            techStack: latestAnalysis.techStack,
            architectureSummary: latestAnalysis.architectureSummary,
            moduleClassification: latestAnalysis.moduleClassification,
            technicalDebt: latestAnalysis.technicalDebt,
            inspectedFilesCount: latestAnalysis.inspectedFiles.length,
            totalRepoFiles: latestAnalysis.totalRepoFiles,
          }
        : null,
      recommendations,
    };

    return this.prisma.report.create({
      data: {
        bandId,
        type,
        title,
        summary,
        content,
        dataSources,
        sharedWith: [],
        createdById: createdById ?? null,
      },
    });
  }

  async listReports(bandId: string) {
    return this.prisma.report.findMany({
      where: { bandId },
      orderBy: { generatedAt: 'desc' },
    });
  }

  async exportReportCsv(bandId: string, reportId: string): Promise<string | null> {
    const report = await this.prisma.report.findFirst({
      where: { id: reportId, bandId },
    });
    if (!report) return null;

    const c = (report.content || {}) as any;
    const m = c.metrics || {};
    const rows: string[][] = [
      ['Report ID', report.id],
      ['Title', report.title],
      ['Type', report.type],
      ['Generated At', report.generatedAt.toISOString()],
      ['Repository', c.repository || 'Not connected'],
      ['Total Tasks', String(m.totalTasks ?? 0)],
      ['Completed Tasks', String(m.completedTasks ?? 0)],
      ['Pending Tasks', String(m.pendingTasks ?? 0)],
      ['Completion %', String(m.completionPercentage ?? 0)],
      ['Open PRs', String(m.openPullRequests ?? 0)],
      ['Open Issues', String(m.openIssues ?? 0)],
      ['Open Risks', String(m.openRisksCount ?? 0)],
      ['Latest Test Pass Rate %', String(m.latestTestRun?.passRate ?? 'N/A')],
      ['Latest Coverage %', m.latestTestRun?.coveragePercent != null ? String(m.latestTestRun.coveragePercent) : 'Unavailable'],
      [],
      ['Section', 'Title', 'Status/Severity', 'Details'],
    ];

    for (const t of c.pendingTaskList || []) {
      rows.push(['Pending Task', t.title, `${t.priority} / ${t.status}`, t.assignee]);
    }
    for (const r of c.openRisks || []) {
      rows.push(['Open Risk', r.title, `${r.severity} (${r.isConfirmed ? 'Confirmed' : 'AI Suspicion'})`, r.affectedComponent]);
    }

    return rows
      .map((cols) => cols.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
  }

  async generateNextWeekPlan(bandId: string) {
    const [tasks, testRuns, issues, pullRequests, risks, members] = await Promise.all([
      this.prisma.task.findMany({ where: { bandId } }),
      this.prisma.testRun.findMany({ where: { bandId }, orderBy: { executedAt: 'desc' }, take: 5 }),
      this.prisma.gitIssue.findMany({ where: { bandId, state: 'open' }, take: 15 }),
      this.prisma.pullRequest.findMany({ where: { repository: { bandId }, state: 'OPEN' }, take: 10 }),
      this.prisma.riskAssessment.findMany({ where: { bandId, status: 'OPEN' } }),
      this.prisma.bandMembership.findMany({
        where: { bandId },
        include: { user: { select: { id: true, displayName: true, username: true, email: true } } },
      }),
    ]);

    const unfinishedTasks = tasks.filter(
      (t) => t.status !== TaskStatus.DONE && t.status !== TaskStatus.CANCELLED,
    );
    const activeMembers = members.map((m) => m.user);

    const priorityTasks = unfinishedTasks
      .sort((a, b) => {
        const order: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
        return (order[b.priority] || 0) - (order[a.priority] || 0);
      })
      .slice(0, 8)
      .map((t, idx) => ({
        taskId: t.id,
        title: t.title,
        priority: t.priority,
        category: t.category,
        suggestedDueDate: new Date(Date.now() + (idx + 2) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        approved: false,
      }));

    const recommendedOwners = unfinishedTasks.slice(0, 6).map((t, idx) => {
      const candidate = activeMembers.length > 0 ? activeMembers[idx % activeMembers.length] : null;
      return {
        taskId: t.id,
        taskTitle: t.title,
        recommendedUserId: candidate?.id || null,
        recommendedUserName: candidate?.displayName || candidate?.username || 'Unassigned',
        currentWorkload: tasks.filter((x) => x.assigneeId === candidate?.id && x.status !== TaskStatus.DONE).length,
      };
    });

    const criticalBugFixes = [
      ...risks
        .filter((r) => r.severity === 'CRITICAL' || r.severity === 'HIGH')
        .map((r) => ({ title: r.title, source: 'risk', severity: r.severity })),
      ...issues
        .filter((i) => /bug|error|fail|crash|security/i.test(i.title))
        .slice(0, 5)
        .map((i) => ({ title: `#${i.number}: ${i.title}`, source: 'github_issue', severity: 'HIGH' })),
    ];

    const latestTest = testRuns[0];
    const testingRequirements = [
      ...(latestTest && latestTest.failedTests > 0
        ? [`Fix ${latestTest.failedTests} failing test(s) in workflow "${latestTest.workflowName}"`]
        : []),
      ...(latestTest?.coveragePercent == null
        ? ['Configure CI coverage reporting (LCOV/Istanbul) to measure verified code coverage']
        : []),
      ...(pullRequests.length > 0
        ? [`Verify integration checks on ${pullRequests.length} open pull request(s)`]
        : []),
    ];

    const technicalImprovements = [
      'Review and clear AI-flagged technical debt items in core backend and frontend modules.',
      ...(unfinishedTasks.filter((t) => t.isAiRecommended).length > 0
        ? [`Review ${unfinishedTasks.filter((t) => t.isAiRecommended).length} AI-recommended backlog tasks for sprint approval.`]
        : []),
    ];

    const dependencies = unfinishedTasks
      .filter((t) => Array.isArray(t.dependencies) && t.dependencies.length > 0)
      .map((t) => ({ taskTitle: t.title, dependsOn: t.dependencies }));

    const now = new Date();
    const weekStart = new Date(now);
    const day = weekStart.getDay();
    const diffToNextMonday = day === 0 ? 1 : 8 - day;
    weekStart.setDate(now.getDate() + diffToNextMonday);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 4);

    return this.prisma.weeklyPlan.create({
      data: {
        bandId,
        weekStart,
        weekEnd,
        title: `Next-Week Plan (${weekStart.toISOString().slice(0, 10)} to ${weekEnd.toISOString().slice(0, 10)})`,
        summary: `Prepared draft weekly plan covering ${priorityTasks.length} priority tasks, ${criticalBugFixes.length} critical fixes, and ${testingRequirements.length} testing actions.`,
        priorityTasks,
        recommendedOwners,
        criticalBugFixes,
        testingRequirements,
        technicalImprovements,
        dependencies,
        status: WeeklyPlanStatus.DRAFT,
      },
    });
  }

  async listWeeklyPlans(bandId: string) {
    return this.prisma.weeklyPlan.findMany({
      where: { bandId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateWeeklyPlan(
    bandId: string,
    planId: string,
    patch: Partial<{
      title: string;
      summary: string;
      priorityTasks: any;
      recommendedOwners: any;
      criticalBugFixes: any;
      testingRequirements: any;
      technicalImprovements: any;
    }>,
  ) {
    const existing = await this.prisma.weeklyPlan.findFirst({ where: { id: planId, bandId } });
    if (!existing) return null;

    return this.prisma.weeklyPlan.update({
      where: { id: planId },
      data: patch,
    });
  }

  async approveOrPublishWeeklyPlan(
    bandId: string,
    planId: string,
    approverId: string,
    targetStatus: 'APPROVED' | 'PUBLISHED',
  ) {
    const existing = await this.prisma.weeklyPlan.findFirst({ where: { id: planId, bandId } });
    if (!existing) return null;

    return this.prisma.weeklyPlan.update({
      where: { id: planId },
      data: {
        status: targetStatus === 'PUBLISHED' ? WeeklyPlanStatus.PUBLISHED : WeeklyPlanStatus.APPROVED,
        approvedById: approverId,
        publishedAt: targetStatus === 'PUBLISHED' ? new Date() : existing.publishedAt,
      },
    });
  }
}

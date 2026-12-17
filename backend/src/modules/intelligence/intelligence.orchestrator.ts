import { Injectable, ForbiddenException, NotFoundException, Logger } from '@nestjs/common';
import { BandMemberRole, NotificationType, ReportType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { GithubService } from '../github/github.service';
import { NotificationsService } from '../notifications/notifications.service';
import { decryptToken } from '../../common/utils/token-crypto';
import { AGENT_NAMES } from './intelligence.types';
import { ProjectAnalystAgent } from './agents/project-analyst.agent';
import { TaskCoordinatorAgent } from './agents/task-coordinator.agent';
import { TestingAnalystAgent, IngestTestRunInput } from './agents/testing-analyst.agent';
import { RiskAssessmentAgent } from './agents/risk-assessment.agent';
import { ReportingPlanningAgent } from './agents/reporting-planning.agent';

@Injectable()
export class IntelligenceOrchestrator {
  private readonly logger = new Logger(IntelligenceOrchestrator.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly githubService: GithubService,
    private readonly notifications: NotificationsService,
    private readonly projectAnalyst: ProjectAnalystAgent,
    private readonly taskCoordinator: TaskCoordinatorAgent,
    private readonly testingAnalyst: TestingAnalystAgent,
    private readonly riskAgent: RiskAssessmentAgent,
    private readonly reportingPlanning: ReportingPlanningAgent,
  ) {}

  async assertBandMember(bandId: string, userId: string, requireEditor = false) {
    const membership = await this.prisma.bandMembership.findUnique({
      where: { userId_bandId: { userId, bandId } },
    });
    if (!membership) {
      throw new ForbiddenException('You are not a member of this workspace.');
    }
    if (requireEditor && membership.role !== BandMemberRole.ADMIN && membership.role !== BandMemberRole.MEMBER) {
      throw new ForbiddenException('Only workspace admins and members can approve or modify plans.');
    }
    return membership;
  }

  private async logAgentExecution<T>(
    bandId: string,
    agentName: string,
    triggeredById: string,
    inputSummary: string,
    fn: () => Promise<{ result: T; outputSummary: string; usedLlm?: boolean }>,
    maxRetries = 1,
  ): Promise<T> {
    const started = Date.now();
    let attempt = 0;
    let lastError: any;

    while (attempt <= maxRetries) {
      try {
        const { result, outputSummary, usedLlm } = await fn();
        const suffix = attempt > 0 ? ` (succeeded after ${attempt} retry)` : '';
        await this.prisma.agentExecution.create({
          data: {
            bandId,
            agentName,
            status: 'COMPLETED',
            inputSummary,
            outputSummary: `${outputSummary}${suffix}`,
            durationMs: Date.now() - started,
            usedLlm: Boolean(usedLlm),
            triggeredById,
          },
        });
        return result;
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || '');
        const isTransient =
          attempt < maxRetries &&
          /timeout|ECONNRESET|ETIMEDOUT|rate limit|429|502|503|504/i.test(msg);
        if (isTransient) {
          attempt++;
          const backoffMs = 250 * Math.pow(2, attempt - 1);
          this.logger.warn(`${agentName} transient error (${msg}); retrying in ${backoffMs}ms`);
          await new Promise((resolve) => setTimeout(resolve, backoffMs));
          continue;
        }
        break;
      }
    }

    await this.prisma.agentExecution
      .create({
        data: {
          bandId,
          agentName,
          status: 'FAILED',
          inputSummary,
          durationMs: Date.now() - started,
          errorMessage: String(lastError?.message || 'Agent failure').slice(0, 500),
          triggeredById,
        },
      })
      .catch(() => undefined);
    throw lastError;
  }

  private async recordAudit(
    actorId: string,
    bandId: string,
    action: string,
    resourceType: string,
    resourceId?: string,
    metadata?: any,
  ) {
    await this.prisma.auditLog
      .create({
        data: {
          actorId,
          bandId,
          action,
          resourceType,
          resourceId: resourceId ?? null,
          metadata: metadata ?? undefined,
        },
      })
      .catch((err) => this.logger.warn(`Audit log failed: ${err.message}`));
  }

  private async notifyBand(
    userId: string,
    bandId: string,
    type: NotificationType,
    title: string,
    body: string,
    payload?: any,
  ) {
    await this.notifications
      .createNotification({ userId, bandId, type, title, body, payload })
      .catch((err) => this.logger.warn(`Notification dispatch failed: ${err.message}`));
  }

  private resolveUserGithubToken(rawToken?: string | null): string | undefined {
    if (!rawToken) return undefined;
    try {
      return decryptToken(rawToken) ?? undefined;
    } catch {
      return rawToken;
    }
  }

  async runFullProjectAnalysis(
    bandId: string,
    userId: string,
    rawGithubToken?: string | null,
    branch?: string,
    generateTasks = true,
  ) {
    await this.assertBandMember(bandId, userId);
    const token = this.resolveUserGithubToken(rawGithubToken);

    // 1. Sync latest issues & Actions runs alongside analysis (non-fatal if API limited)
    await this.githubService.getIssues(bandId, 'open', token).catch(() => []);

    const analysisResult = await this.logAgentExecution(
      bandId,
      `${AGENT_NAMES.PROJECT_ANALYST} + ${AGENT_NAMES.CODE_INTELLIGENCE}`,
      userId,
      `Analyze repo on branch=${branch || 'default'}`,
      async () => {
        const res = await this.projectAnalyst.analyzeRepository(bandId, branch, token);
        return {
          result: res,
          outputSummary: `Inspected ${res.inspectedFiles.length}/${res.totalRepoFiles} files in ${res.repo.fullName}`,
          usedLlm: res.usedLlm,
        };
      },
    );

    const savedAnalysis = await this.prisma.codeAnalysis.create({
      data: {
        bandId,
        repoId: analysisResult.repo.id,
        repoFullName: analysisResult.repo.fullName,
        branch: analysisResult.branch,
        projectOverview: analysisResult.projectOverview,
        techStack: analysisResult.techStack,
        architectureSummary: analysisResult.architectureSummary,
        moduleClassification: analysisResult.moduleClassification as any,
        codeQualityNotes: analysisResult.codeQualityNotes,
        potentialBugs: analysisResult.potentialBugs,
        missingComponents: analysisResult.missingComponents,
        technicalDebt: analysisResult.technicalDebt,
        testingStatus: analysisResult.testingStatus,
        recommendations: analysisResult.recommendations,
        metrics: analysisResult.metrics as any,
        inspectedFiles: analysisResult.inspectedFiles,
        totalRepoFiles: analysisResult.totalRepoFiles,
        usedLlm: analysisResult.usedLlm,
        createdById: userId,
      },
    });

    // Sync workflow runs & check failures
    const syncedRuns = await this.logAgentExecution(
      bandId,
      AGENT_NAMES.TESTING_ANALYST,
      userId,
      `Sync GitHub Actions test runs for ${analysisResult.repo.fullName}`,
      async () => {
        const runs = await this.testingAnalyst.syncFromGithubActions(bandId, token);
        return {
          result: runs,
          outputSummary: `Synced ${runs.length} CI workflow runs`,
        };
      },
    ).catch(() => []);

    const failedTestsCount = syncedRuns.reduce((sum: number, r: any) => sum + (r.failedTests || 0), 0);
    if (failedTestsCount > 0) {
      await this.notifyBand(
        userId,
        bandId,
        NotificationType.TEST_FAILED,
        'CI workflow failures detected',
        `${failedTestsCount} failed check(s) found during Actions sync.`,
      );
    }

    // Propose AI tasks (strictly BACKLOG + isAiRecommended=true until approved)
    let proposedTasks: any[] = [];
    if (generateTasks) {
      const openIssues = await this.prisma.gitIssue.findMany({
        where: { bandId, state: 'open' },
        take: 10,
      });
      proposedTasks = await this.logAgentExecution(
        bandId,
        `${AGENT_NAMES.TASK_PLANNER} + ${AGENT_NAMES.TASK_COORDINATOR}`,
        userId,
        `Propose task recommendations for ${analysisResult.repo.fullName}`,
        async () => {
          const created = await this.taskCoordinator.generateTaskRecommendations(bandId, userId, {
            repoFullName: analysisResult.repo.fullName,
            missingComponents: analysisResult.missingComponents,
            technicalDebt: analysisResult.technicalDebt,
            potentialBugs: analysisResult.potentialBugs,
            issues: openIssues.map((i) => ({ number: i.number, title: i.title, labels: i.labels })),
            failedTestsCount,
          });
          return {
            result: created,
            outputSummary: `Proposed ${created.length} BACKLOG tasks awaiting user approval`,
          };
        },
      );
    }

    // Run Risk Assessment Agent
    const risks = await this.logAgentExecution(
      bandId,
      AGENT_NAMES.RISK_ASSESSMENT,
      userId,
      `Evaluate project risks after analysis ${savedAnalysis.id}`,
      async () => {
        const list = await this.riskAgent.assessRisks(bandId);
        return {
          result: list,
          outputSummary: `Identified ${list.length} open project risks`,
        };
      },
    );

    const criticalCount = risks.filter((r) => r.severity === 'CRITICAL').length;
    if (criticalCount > 0) {
      await this.notifyBand(
        userId,
        bandId,
        NotificationType.RISK_CRITICAL,
        `${criticalCount} critical project risk(s) detected`,
        risks.find((r) => r.severity === 'CRITICAL')?.title || 'Inspect Risk Management tab.',
      );
    }

    await this.notifyBand(
      userId,
      bandId,
      NotificationType.ANALYSIS_COMPLETED,
      `AI Project Analysis complete for ${analysisResult.repo.fullName}`,
      `Inspected ${analysisResult.inspectedFiles.length} of ${analysisResult.totalRepoFiles} files.`,
      { analysisId: savedAnalysis.id },
    );

    await this.recordAudit(userId, bandId, 'intelligence.analyze', 'CodeAnalysis', savedAnalysis.id, {
      repo: analysisResult.repo.fullName,
      inspectedFilesCount: analysisResult.inspectedFiles.length,
    });

    return {
      analysis: savedAnalysis,
      proposedTasksCount: proposedTasks.length,
      risksCount: risks.length,
      syncedTestRunsCount: syncedRuns.length,
    };
  }

  async getAnalyses(bandId: string, userId: string) {
    await this.assertBandMember(bandId, userId);
    return this.prisma.codeAnalysis.findMany({
      where: { bandId },
      orderBy: { createdAt: 'desc' },
      take: 15,
    });
  }

  async getDashboardSummary(bandId: string, userId: string) {
    await this.assertBandMember(bandId, userId);

    const [
      repo,
      tasks,
      commits,
      pullRequests,
      issues,
      latestAnalysis,
      testingAnalytics,
      openRisks,
      reports,
      weeklyPlans,
      agentExecutions,
    ] = await Promise.all([
      this.prisma.gitRepository.findUnique({ where: { bandId } }),
      this.prisma.task.findMany({
        where: { bandId },
        include: {
          subtasks: true,
          assignee: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.gitCommit.findMany({
        where: { repository: { bandId } },
        orderBy: { committedAt: 'desc' },
        take: 10,
      }),
      this.prisma.pullRequest.findMany({
        where: { repository: { bandId } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.gitIssue.findMany({
        where: { bandId },
        orderBy: { updatedAt: 'desc' },
        take: 15,
      }),
      this.prisma.codeAnalysis.findFirst({
        where: { bandId },
        orderBy: { createdAt: 'desc' },
      }),
      this.testingAnalyst.getTestingAnalytics(bandId),
      this.prisma.riskAssessment.findMany({
        where: { bandId, status: 'OPEN' },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.report.findMany({
        where: { bandId },
        orderBy: { generatedAt: 'desc' },
        take: 5,
      }),
      this.prisma.weeklyPlan.findMany({
        where: { bandId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.prisma.agentExecution.findMany({
        where: { bandId },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
    ]);

    const completedTasks = tasks.filter((t) => t.status === TaskStatus.DONE).length;
    const activeTasks = tasks.filter(
      (t) => t.status !== TaskStatus.DONE && t.status !== TaskStatus.CANCELLED,
    ).length;
    const aiRecommendedPending = tasks.filter((t) => t.isAiRecommended && !t.approvedAt).length;
    const overallProgress =
      tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

    const criticalRisks = openRisks.filter((r) => r.severity === 'CRITICAL').length;
    const failedTests = testingAnalytics.latestRun?.failedTests ?? 0;

    // Health score computed strictly from real data (0..100)
    const healthPenalty =
      criticalRisks * 20 +
      openRisks.filter((r) => r.severity === 'HIGH').length * 10 +
      (failedTests > 0 ? 15 : 0);
    const projectHealth = Math.max(10, 100 - healthPenalty);

    return {
      repo,
      widgets: {
        activeTasks,
        completedTasks,
        totalTasks: tasks.length,
        aiRecommendedPending,
        failedTests,
        criticalRisks,
        openRisksCount: openRisks.length,
        projectHealth,
        overallProgress,
        openPullRequests: pullRequests.filter((p) => p.state === 'OPEN').length,
        openIssues: issues.filter((i) => i.state === 'open').length,
      },
      latestAnalysis,
      testingAnalytics,
      openRisks,
      recentCommits: commits,
      recentPullRequests: pullRequests,
      recentIssues: issues,
      recentReports: reports,
      weeklyPlans,
      agentExecutions,
    };
  }

  async approveTask(bandId: string, taskId: string, userId: string, assigneeId?: string) {
    await this.assertBandMember(bandId, userId, true);
    const updated = await this.taskCoordinator.approveRecommendedTask(bandId, taskId, userId, assigneeId);
    await this.recordAudit(userId, bandId, 'task.approve_ai_recommendation', 'Task', taskId, {
      assigneeId: updated.assigneeId,
    });
    if (updated.assigneeId) {
      await this.notifyBand(
        updated.assigneeId,
        bandId,
        NotificationType.ASSIGNMENT,
        `Task assigned: ${updated.title}`,
        'An AI-recommended task was approved and assigned to you.',
        { taskId },
      );
    }
    return updated;
  }

  async syncAndGetTesting(bandId: string, userId: string, rawToken?: string | null) {
    await this.assertBandMember(bandId, userId);
    const token = this.resolveUserGithubToken(rawToken);
    await this.logAgentExecution(
      bandId,
      AGENT_NAMES.TESTING_ANALYST,
      userId,
      'Sync GitHub Actions workflows',
      async () => {
        const runs = await this.testingAnalyst.syncFromGithubActions(bandId, token);
        return { result: runs, outputSummary: `Synced ${runs.length} runs` };
      },
    ).catch(() => []);
    return this.testingAnalyst.getTestingAnalytics(bandId);
  }

  async getTestingAnalytics(bandId: string, userId: string) {
    await this.assertBandMember(bandId, userId);
    return this.testingAnalyst.getTestingAnalytics(bandId);
  }

  async ingestTestRun(bandId: string, userId: string, input: IngestTestRunInput) {
    await this.assertBandMember(bandId, userId, true);
    const run = await this.logAgentExecution(
      bandId,
      AGENT_NAMES.TESTING_ANALYST,
      userId,
      `Ingest ${input.cases.length} test cases (${input.workflowName})`,
      async () => {
        const r = await this.testingAnalyst.ingestTestRun(bandId, input);
        return {
          result: r,
          outputSummary: `${r.passedTests}/${r.totalTests} passed (${r.passRate}%)`,
        };
      },
    );
    if (run.failedTests > 0) {
      await this.notifyBand(
        userId,
        bandId,
        NotificationType.TEST_FAILED,
        `Test failures in ${run.workflowName}`,
        `${run.failedTests} test case(s) failed.`,
        { testRunId: run.id },
      );
    }
    return run;
  }

  async assessRisks(bandId: string, userId: string) {
    await this.assertBandMember(bandId, userId);
    return this.logAgentExecution(
      bandId,
      AGENT_NAMES.RISK_ASSESSMENT,
      userId,
      'Run risk assessment scan',
      async () => {
        const risks = await this.riskAgent.assessRisks(bandId);
        return { result: risks, outputSummary: `${risks.length} risks assessed` };
      },
    );
  }

  async listRisks(bandId: string, userId: string) {
    await this.assertBandMember(bandId, userId);
    return this.riskAgent.listRisks(bandId);
  }

  async updateRiskStatus(bandId: string, riskId: string, userId: string, status: 'OPEN' | 'MITIGATED' | 'ACCEPTED') {
    await this.assertBandMember(bandId, userId, true);
    const updated = await this.riskAgent.updateRiskStatus(bandId, riskId, status);
    if (!updated) throw new NotFoundException('Risk assessment not found');
    await this.recordAudit(userId, bandId, 'risk.status_update', 'RiskAssessment', riskId, { status });
    return updated;
  }

  async generateReport(bandId: string, userId: string, type: ReportType) {
    await this.assertBandMember(bandId, userId);
    const report = await this.logAgentExecution(
      bandId,
      AGENT_NAMES.REPORTING_AGENT,
      userId,
      `Generate ${type} report`,
      async () => {
        const r = await this.reportingPlanning.generateReport(bandId, type, userId);
        return { result: r, outputSummary: `Generated report ${r.id}` };
      },
    );
    await this.notifyBand(
      userId,
      bandId,
      NotificationType.REPORT_READY,
      `Report ready: ${report.title}`,
      report.summary,
      { reportId: report.id },
    );
    return report;
  }

  async listReports(bandId: string, userId: string) {
    await this.assertBandMember(bandId, userId);
    return this.reportingPlanning.listReports(bandId);
  }

  async exportReportCsv(bandId: string, reportId: string, userId: string) {
    await this.assertBandMember(bandId, userId);
    const csv = await this.reportingPlanning.exportReportCsv(bandId, reportId);
    if (!csv) throw new NotFoundException('Report not found');
    return csv;
  }

  async generateWeeklyPlan(bandId: string, userId: string) {
    await this.assertBandMember(bandId, userId);
    const plan = await this.logAgentExecution(
      bandId,
      AGENT_NAMES.PLANNING_AGENT,
      userId,
      'Generate next-week development plan draft',
      async () => {
        const p = await this.reportingPlanning.generateNextWeekPlan(bandId);
        return { result: p, outputSummary: `Created draft weekly plan ${p.id}` };
      },
    );
    await this.notifyBand(
      userId,
      bandId,
      NotificationType.WEEKLY_PLAN_READY,
      `Weekly plan draft ready: ${plan.title}`,
      'Review, edit, and approve the draft plan in Weekly Planning.',
      { weeklyPlanId: plan.id },
    );
    return plan;
  }

  async listWeeklyPlans(bandId: string, userId: string) {
    await this.assertBandMember(bandId, userId);
    return this.reportingPlanning.listWeeklyPlans(bandId);
  }

  async updateWeeklyPlan(bandId: string, planId: string, userId: string, patch: any) {
    await this.assertBandMember(bandId, userId, true);
    const updated = await this.reportingPlanning.updateWeeklyPlan(bandId, planId, patch);
    if (!updated) throw new NotFoundException('Weekly plan not found');
    return updated;
  }

  async approveOrPublishWeeklyPlan(
    bandId: string,
    planId: string,
    userId: string,
    status: 'APPROVED' | 'PUBLISHED',
  ) {
    await this.assertBandMember(bandId, userId, true);
    const updated = await this.reportingPlanning.approveOrPublishWeeklyPlan(bandId, planId, userId, status);
    if (!updated) throw new NotFoundException('Weekly plan not found');
    await this.recordAudit(userId, bandId, `weekly_plan.${status.toLowerCase()}`, 'WeeklyPlan', planId);
    return updated;
  }

  async getTaskCoordination(bandId: string, userId: string) {
    await this.assertBandMember(bandId, userId);
    return this.taskCoordinator.getTaskCoordinationSummary(bandId);
  }

  async toggleSubtask(bandId: string, subtaskId: string, userId: string) {
    await this.assertBandMember(bandId, userId, true);
    return this.taskCoordinator.toggleSubtask(subtaskId);
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { GithubService } from '../../github/github.service';
import { sanitizeUntrustedRepoText } from '../../../common/utils/prompt-sanitizer';

export interface IngestTestRunInput {
  workflowName: string;
  branch?: string;
  commitSha?: string;
  buildStatus?: string;
  framework?: string;
  coveragePercent?: number | null;
  cases: Array<{
    name: string;
    suite?: string;
    filePath?: string;
    status: 'passed' | 'failed' | 'skipped';
    durationMs?: number;
    errorMessage?: string;
    stackTrace?: string;
  }>;
}

@Injectable()
export class TestingAnalystAgent {
  private readonly logger = new Logger(TestingAnalystAgent.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly githubService: GithubService,
  ) {}

  /**
   * Syncs workflow run telemetry from GitHub Actions for the connected repository.
   */
  async syncFromGithubActions(bandId: string, userToken?: string) {
    const repo = await this.githubService.getRepoBand(bandId);
    const runs = await this.githubService.getWorkflowRuns(bandId, userToken);

    const synced = [];
    for (const run of runs.slice(0, 10)) {
      const existing = await this.prisma.testRun.findFirst({
        where: { bandId, commitSha: run.commitSha, workflowName: run.name },
      });
      if (existing) {
        synced.push(existing);
        continue;
      }

      const buildStatus = run.conclusion || run.status || 'completed';
      const created = await this.prisma.testRun.create({
        data: {
          bandId,
          repoId: repo.id,
          source: 'github_actions',
          workflowName: sanitizeUntrustedRepoText(run.name, 120),
          branch: run.branch || repo.defaultBranch,
          commitSha: run.commitSha,
          buildStatus,
          framework: 'github-actions',
          totalTests: 0,
          passedTests: 0,
          failedTests: buildStatus === 'failure' ? 1 : 0,
          skippedTests: 0,
          passRate: buildStatus === 'success' ? 100 : 0,
          coveragePercent: null, // Never fabricate coverage from workflow conclusion
          failureAnalysis:
            buildStatus === 'failure'
              ? `GitHub Actions workflow "${run.name}" failed on branch ${run.branch}. Inspect workflow logs or upload JUnit/Vitest report for case-level diagnostics.`
              : null,
          htmlUrl: run.htmlUrl,
          executedAt: new Date(run.updatedAt || run.createdAt),
        },
        include: { cases: true },
      });
      synced.push(created);
    }

    return synced;
  }

  /**
   * Records a structured test execution report (Vitest/Jest/Pytest/JUnit) and runs failure analysis.
   */
  async ingestTestRun(bandId: string, input: IngestTestRunInput) {
    const repo = await this.prisma.gitRepository.findUnique({ where: { bandId } });
    const totalTests = input.cases.length;
    const passedTests = input.cases.filter((c) => c.status === 'passed').length;
    const failedCases = input.cases.filter((c) => c.status === 'failed');
    const failedTests = failedCases.length;
    const skippedTests = input.cases.filter((c) => c.status === 'skipped').length;
    const passRate = totalTests > 0 ? Number(((passedTests / totalTests) * 100).toFixed(2)) : 0;

    const affectedModules = Array.from(
      new Set(
        failedCases
          .map((c) => c.filePath || c.suite || '')
          .filter(Boolean)
          .map((p) => p.split('/')[0] || p),
      ),
    );

    const failureAnalysis =
      failedCases.length > 0
        ? `Detected ${failedCases.length} failed test(s) across [${affectedModules.join(', ') || 'core'}]. Review individual stack traces and isolate failing assertions before merging.`
        : `All ${passedTests} executed test(s) passed (${skippedTests} skipped).`;

    const buildStatus = input.buildStatus || (failedTests > 0 ? 'failure' : 'success');

    const run = await this.prisma.testRun.create({
      data: {
        bandId,
        repoId: repo?.id ?? null,
        source: 'ci_report',
        workflowName: input.workflowName,
        branch: input.branch || repo?.defaultBranch || 'main',
        commitSha: input.commitSha || null,
        buildStatus,
        framework: input.framework || 'vitest',
        totalTests,
        passedTests,
        failedTests,
        skippedTests,
        passRate,
        // Strictly preserve null when real coverage was not measured
        coveragePercent:
          typeof input.coveragePercent === 'number' ? Number(input.coveragePercent.toFixed(2)) : null,
        failureAnalysis,
        affectedModules,
        cases: {
          create: input.cases.map((c) => ({
            name: sanitizeUntrustedRepoText(c.name, 200),
            suite: c.suite ? sanitizeUntrustedRepoText(c.suite, 120) : null,
            filePath: c.filePath ? sanitizeUntrustedRepoText(c.filePath, 240) : null,
            status: c.status,
            durationMs: c.durationMs ?? null,
            errorMessage: c.errorMessage ? sanitizeUntrustedRepoText(c.errorMessage, 1000) : null,
            stackTrace: c.stackTrace ? sanitizeUntrustedRepoText(c.stackTrace, 3000) : null,
            aiExplanation:
              c.status === 'failed'
                ? this.explainFailure(c.name, c.errorMessage || '')
                : null,
            suggestedSteps:
              c.status === 'failed'
                ? [
                    `Run isolated test file ${c.filePath || c.suite || c.name} locally`,
                    'Inspect expected vs received assertion payload and input fixtures',
                    'Verify recent commits touching the affected module',
                  ]
                : undefined,
          })),
        },
      },
      include: { cases: true },
    });

    this.logger.log(`Recorded TestRun ${run.id} (${passedTests}/${totalTests} passed)`);
    return run;
  }

  private explainFailure(testName: string, errorMessage: string): string {
    const msg = errorMessage.toLowerCase();
    if (msg.includes('timeout') || msg.includes('etimedout')) {
      return `Test "${testName}" failed due to an asynchronous timeout. Check unresolved promises, database connectivity, or mock server responses.`;
    }
    if (msg.includes('401') || msg.includes('unauthorized') || msg.includes('forbidden') || msg.includes('403')) {
      return `Test "${testName}" failed with an authorization/authentication error. Verify session cookies, CSRF headers, or RBAC guard rules.`;
    }
    if (msg.includes('expected') || msg.includes('assertion') || msg.includes('toequal')) {
      return `Test "${testName}" failed an output assertion. Inspect recent logic changes in the module under test.`;
    }
    return `Test "${testName}" threw a runtime error (${sanitizeUntrustedRepoText(errorMessage, 140) || 'no error message captured'}). Check test logs for stack details.`;
  }

  /**
   * Computes historical testing analytics and detects recurring test failures across runs.
   */
  async getTestingAnalytics(bandId: string) {
    const runs = await this.prisma.testRun.findMany({
      where: { bandId },
      include: { cases: true },
      orderBy: { executedAt: 'desc' },
      take: 25,
    });

    const latest = runs[0] || null;
    const totalRuns = runs.length;
    const failureCounts = new Map<string, number>();

    for (const r of runs) {
      for (const c of r.cases) {
        if (c.status === 'failed') {
          failureCounts.set(c.name, (failureCounts.get(c.name) || 0) + 1);
        }
      }
    }

    const recurringFailures = Array.from(failureCounts.entries())
      .filter(([, count]) => count >= 2)
      .map(([testName, count]) => ({ testName, failureCount: count }));

    const runsWithCoverage = runs.filter((r) => typeof r.coveragePercent === 'number');
    const latestCoverage =
      runsWithCoverage.length > 0 ? runsWithCoverage[0].coveragePercent : null;

    const aggregateTotals = runs.reduce(
      (acc, r) => ({
        totalTests: acc.totalTests + r.totalTests,
        passedTests: acc.passedTests + r.passedTests,
        failedTests: acc.failedTests + r.failedTests,
        skippedTests: acc.skippedTests + r.skippedTests,
      }),
      { totalTests: 0, passedTests: 0, failedTests: 0, skippedTests: 0 },
    );

    const overallPassRate =
      aggregateTotals.totalTests > 0
        ? Number(((aggregateTotals.passedTests / aggregateTotals.totalTests) * 100).toFixed(2))
        : latest?.passRate ?? 0;

    return {
      latestRun: latest,
      runs,
      metrics: {
        totalRuns,
        totalTests: latest?.totalTests ?? aggregateTotals.totalTests,
        passedTests: latest?.passedTests ?? aggregateTotals.passedTests,
        failedTests: latest?.failedTests ?? aggregateTotals.failedTests,
        skippedTests: latest?.skippedTests ?? aggregateTotals.skippedTests,
        passRate: latest?.passRate ?? overallPassRate,
        // Strictly separated from passRate
        coveragePercent: latestCoverage,
        buildStatus: latest?.buildStatus ?? 'unknown',
      },
      recurringFailures,
      trends: runs
        .slice(0, 10)
        .reverse()
        .map((r) => ({
          id: r.id,
          workflowName: r.workflowName,
          branch: r.branch,
          passRate: r.passRate,
          failedTests: r.failedTests,
          executedAt: r.executedAt,
        })),
    };
  }
}

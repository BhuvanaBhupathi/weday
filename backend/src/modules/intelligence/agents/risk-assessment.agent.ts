import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { RiskSeverity, TaskStatus } from '@prisma/client';
import { sanitizeUntrustedRepoText } from '../../../common/utils/prompt-sanitizer';

@Injectable()
export class RiskAssessmentAgent {
  constructor(private readonly prisma: PrismaService) {}

  async assessRisks(bandId: string) {
    const [latestAnalysis, testRuns, tasks, issues, pullRequests, repo] = await Promise.all([
      this.prisma.codeAnalysis.findFirst({
        where: { bandId },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.testRun.findMany({
        where: { bandId },
        orderBy: { executedAt: 'desc' },
        take: 10,
      }),
      this.prisma.task.findMany({
        where: { bandId },
      }),
      this.prisma.gitIssue.findMany({
        where: { bandId, state: 'open' },
      }),
      this.prisma.pullRequest.findMany({
        where: { repository: { bandId }, state: 'OPEN' },
      }),
      this.prisma.gitRepository.findFirst({
        where: { bandId },
      }),
    ]);

    const candidates: Array<{
      title: string;
      description: string;
      severity: RiskSeverity;
      affectedComponent: string;
      evidence: string;
      isConfirmed: boolean;
      potentialImpact: string;
      recommendedSolution: string;
      relatedTaskId?: string;
      relatedIssueNumber?: number;
    }> = [];

    // 1. Confirmed risk: Repeated / recent test failures
    const failingRuns = testRuns.filter((run) => run.failedTests > 0 || run.buildStatus === 'failure');
    if (failingRuns.length >= 2) {
      const totalFailed = failingRuns.reduce((acc, r) => acc + r.failedTests, 0);
      candidates.push({
        title: `Recurring test failures across ${failingRuns.length} recent builds`,
        description: `${failingRuns.length} of the last ${testRuns.length} test runs reported failures (${totalFailed} total failed test assertions).`,
        severity: RiskSeverity.CRITICAL,
        affectedComponent: failingRuns[0].affectedModules[0] || failingRuns[0].workflowName,
        evidence: `Latest failing build: ${failingRuns[0].workflowName} (${failingRuns[0].failedTests} failed, pass rate ${failingRuns[0].passRate}%)`,
        isConfirmed: true,
        potentialImpact: 'Regressions may ship to main branch and block release readiness.',
        recommendedSolution: 'Inspect failing test case logs in Testing & Quality view and resolve root causes before merging open PRs.',
      });
    } else if (failingRuns.length === 1) {
      candidates.push({
        title: `Build failure in ${failingRuns[0].workflowName}`,
        description: `Latest test run on branch "${failingRuns[0].branch}" ended with status "${failingRuns[0].buildStatus}".`,
        severity: RiskSeverity.HIGH,
        affectedComponent: failingRuns[0].affectedModules[0] || failingRuns[0].workflowName,
        evidence: `Run ${failingRuns[0].id}: ${failingRuns[0].failedTests} failed / ${failingRuns[0].totalTests} total tests.`,
        isConfirmed: true,
        potentialImpact: 'CI validation gate is failing on active branch.',
        recommendedSolution: 'Triage the failure stack trace and verify affected modules locally.',
      });
    }

    // 2. Confirmed risk: Overdue or blocked tasks
    const now = new Date();
    const overdueTasks = tasks.filter(
      (t) =>
        t.deadline &&
        new Date(t.deadline) < now &&
        t.status !== TaskStatus.DONE &&
        t.status !== TaskStatus.CANCELLED,
    );
    const blockedTasks = tasks.filter((t) => t.status === TaskStatus.BLOCKED);

    if (overdueTasks.length > 0) {
      const sample = overdueTasks[0];
      candidates.push({
        title: `${overdueTasks.length} overdue development task(s)`,
        description: `Tasks past their scheduled due date remain unfinished, led by "${sample.title}".`,
        severity: overdueTasks.length >= 3 ? RiskSeverity.HIGH : RiskSeverity.MEDIUM,
        affectedComponent: String(sample.category).toLowerCase(),
        evidence: `Task "${sample.title}" due ${new Date(sample.deadline!).toISOString().slice(0, 10)} is currently ${sample.status}.`,
        isConfirmed: true,
        potentialImpact: 'Downstream dependent tasks and weekly sprint goals are at risk of slipping.',
        recommendedSolution: 'Rebalance workload or narrow scope during weekly planning review.',
        relatedTaskId: sample.id,
      });
    }

    if (blockedTasks.length > 0) {
      candidates.push({
        title: `${blockedTasks.length} blocked task(s) halting delivery flow`,
        description: `Task "${blockedTasks[0].title}" is marked BLOCKED and requires dependency resolution.`,
        severity: RiskSeverity.HIGH,
        affectedComponent: String(blockedTasks[0].category).toLowerCase(),
        evidence: `Blocked task ID ${blockedTasks[0].id} in status BLOCKED.`,
        isConfirmed: true,
        potentialImpact: 'Engineering capacity stalls until blockers are cleared.',
        recommendedSolution: 'Unblock prerequisite dependencies or split independent subtasks.',
        relatedTaskId: blockedTasks[0].id,
      });
    }

    // 3. Confirmed risk: Stale / unreviewed open PRs (> 5 days)
    const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
    const stalePrs = pullRequests.filter((pr) => new Date(pr.createdAt) < fiveDaysAgo);
    if (stalePrs.length > 0) {
      candidates.push({
        title: `${stalePrs.length} unreviewed or aging open pull request(s)`,
        description: `Open PR #${stalePrs[0].githubPrNumber} ("${sanitizeUntrustedRepoText(stalePrs[0].title, 140)}") has remained open for over 5 days.`,
        severity: RiskSeverity.MEDIUM,
        affectedComponent: 'pull_requests',
        evidence: `PR #${stalePrs[0].githubPrNumber} opened ${new Date(stalePrs[0].createdAt).toISOString().slice(0, 10)} (${stalePrs[0].headBranch} -> ${stalePrs[0].baseBranch}).`,
        isConfirmed: true,
        potentialImpact: 'Increases merge conflicts and delays verification.',
        recommendedSolution: 'Assign reviewers or close superseded pull requests.',
      });
    }

    // 4. Confirmed risk: Critical/security open GitHub issues
    const securityIssues = issues.filter(
      (i) =>
        i.labels.some((l) => /security|critical|bug|vuln|urgent/i.test(l)) ||
        /security|crash|auth|leak|sql|xss|csrf/i.test(i.title),
    );
    if (securityIssues.length > 0) {
      const top = securityIssues[0];
      candidates.push({
        title: `Open high-priority issue #${top.number}: ${sanitizeUntrustedRepoText(top.title, 120)}`,
        description: `Repository issue #${top.number} indicates a bug or security concern requiring triage.`,
        severity: RiskSeverity.HIGH,
        affectedComponent: 'github_issues',
        evidence: `GitHub issue #${top.number} state=${top.state}, labels=[${top.labels.join(', ')}]`,
        isConfirmed: true,
        potentialImpact: 'Unresolved defects or security flaws may impact users.',
        recommendedSolution: 'Link an approved remediation task to issue #' + top.number + ' and add regression tests.',
        relatedIssueNumber: top.number,
      });
    }

    // 5. Evidence-backed Code Intelligence risks (confirmed static metrics + AI suspicions marked isConfirmed=false)
    if (latestAnalysis) {
      const metrics = latestAnalysis.metrics as any;
      if (metrics && !metrics.hasTestSuite) {
        candidates.push({
          title: 'Missing automated test suite in inspected repository files',
          description: `No test files were detected across ${latestAnalysis.totalRepoFiles} indexed repository files in ${latestAnalysis.repoFullName}.`,
          severity: RiskSeverity.HIGH,
          affectedComponent: 'testing_infrastructure',
          evidence: `Static analysis of ${latestAnalysis.inspectedFiles.length} sampled files (${latestAnalysis.totalRepoFiles} total files) recorded testFilesCount = 0.`,
          isConfirmed: true,
          potentialImpact: 'Changes cannot be automatically verified for regressions.',
          recommendedSolution: 'Set up Vitest/Jest/Pytest unit tests and add a CI test workflow.',
        });
      }

      if (metrics?.todoMarkers?.length > 3) {
        candidates.push({
          title: `Accumulated technical debt markers (${metrics.todoMarkers.length} TODO/FIXME annotations found)`,
          description: `Deterministic code scan identified ${metrics.todoMarkers.length} TODO/FIXME/HACK comments across inspected files.`,
          severity: RiskSeverity.LOW,
          affectedComponent: metrics.todoMarkers[0]?.file || 'source_code',
          evidence: `First marker at ${metrics.todoMarkers[0]?.file}:${metrics.todoMarkers[0]?.line}`,
          isConfirmed: true,
          potentialImpact: 'Unfinished code paths may cause unexpected runtime edge-case failures.',
          recommendedSolution: 'Convert critical TODO items into tracked backlog tasks.',
        });
      }

      if (Array.isArray(metrics?.securityFindings) && metrics.securityFindings.length > 0) {
        const firstSec = metrics.securityFindings[0];
        candidates.push({
          title: `Confirmed secret leak pattern (${firstSec.label})`,
          description: `Static security scan flagged ${metrics.securityFindings.length} hardcoded secret literal(s) in inspected repository files.`,
          severity: RiskSeverity.CRITICAL,
          affectedComponent: firstSec.file || 'repository_secrets',
          evidence: `Detected ${firstSec.label} pattern at ${firstSec.file}:${firstSec.line} (raw value redacted).`,
          isConfirmed: true,
          potentialImpact: 'Exposed credentials allow unauthorized access to cloud/GitHub APIs.',
          recommendedSolution: 'Rotate compromised credentials immediately, remove literal from git history, and inject via environment variables.',
        });
      }

      if (Array.isArray(metrics?.dependencyAlerts) && metrics.dependencyAlerts.length > 0) {
        const firstDep = metrics.dependencyAlerts[0];
        candidates.push({
          title: `${metrics.dependencyAlerts.length} dependency supply-chain or vulnerability alert(s)`,
          description: `Manifest audit flagged ${firstDep.packageName}@${firstDep.spec}: ${firstDep.reason}`,
          severity: RiskSeverity.HIGH,
          affectedComponent: 'package_dependencies',
          evidence: `Static inspection of package manifest(s) reported ${metrics.dependencyAlerts.length} alert(s).`,
          isConfirmed: true,
          potentialImpact: 'Known vulnerable or unpinned packages risk supply-chain drift and CVEs.',
          recommendedSolution: 'Pin exact dependency ranges via lockfile and upgrade packages to patched versions.',
        });
      }

      const potentialBugs = Array.isArray(latestAnalysis.potentialBugs) ? latestAnalysis.potentialBugs : [];
      for (const bug of potentialBugs.slice(0, 2)) {
        const cleanBug = sanitizeUntrustedRepoText(String(bug), 260);
        candidates.push({
          title: `AI Code Observation: ${cleanBug.slice(0, 90)}`,
          description: cleanBug,
          severity: RiskSeverity.MEDIUM,
          affectedComponent: latestAnalysis.repoFullName,
          evidence: `AI heuristic review over ${latestAnalysis.inspectedFiles.length} inspected files (requires human verification).`,
          isConfirmed: false, // Explicitly mark AI-generated suspicions vs confirmed facts
          potentialImpact: 'Potential logic or maintainability issue flagged during static/AI review.',
          recommendedSolution: 'Inspect the referenced module manually to confirm or dismiss this AI observation.',
        });
      }
    }

    // Clear previous OPEN auto-generated risks for a clean current snapshot, preserving MITIGATED/ACCEPTED history
    await this.prisma.riskAssessment.deleteMany({
      where: { bandId, status: 'OPEN' },
    });

    const saved = [];
    for (const item of candidates) {
      const row = await this.prisma.riskAssessment.create({
        data: {
          bandId,
          repoId: repo?.id ?? null,
          title: item.title,
          description: item.description,
          severity: item.severity,
          affectedComponent: item.affectedComponent,
          evidence: item.evidence,
          isConfirmed: item.isConfirmed,
          potentialImpact: item.potentialImpact,
          recommendedSolution: item.recommendedSolution,
          relatedTaskId: item.relatedTaskId ?? null,
          relatedIssueNumber: item.relatedIssueNumber ?? null,
          status: 'OPEN',
        },
      });
      saved.push(row);
    }

    return saved;
  }

  async listRisks(bandId: string) {
    return this.prisma.riskAssessment.findMany({
      where: { bandId },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async updateRiskStatus(bandId: string, riskId: string, status: 'OPEN' | 'MITIGATED' | 'ACCEPTED') {
    const existing = await this.prisma.riskAssessment.findFirst({
      where: { id: riskId, bandId },
    });
    if (!existing) return null;

    return this.prisma.riskAssessment.update({
      where: { id: riskId },
      data: { status },
    });
  }
}

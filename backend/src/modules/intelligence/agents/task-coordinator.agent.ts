import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { BandMemberRole, Priority, TaskCategory, TaskStatus } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { sanitizeUntrustedRepoText } from '../../../common/utils/prompt-sanitizer';

export interface ProposedTaskInput {
  title: string;
  description: string;
  category: TaskCategory;
  priority: Priority;
  estimatedEffort: string;
  dependencies?: string[];
  subtasks: string[];
  recommendedAssigneeId?: string | null;
  repoRef?: string;
  relatedIssueNumber?: number | null;
  aiRecommendation: string;
}

@Injectable()
export class TaskCoordinatorAgent {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Agent 2 & 3: Proposes AI-recommended tasks from repository analysis, PRD requirements,
   * open issues, and testing gaps. Saved strictly as BACKLOG + isAiRecommended=true
   * until an authorized user explicitly approves them.
   */
  async generateTaskRecommendations(
    bandId: string,
    creatorId: string,
    context: {
      repoFullName: string;
      missingComponents: string[];
      technicalDebt: string[];
      potentialBugs: string[];
      issues: Array<{ number: number; title: string; labels: string[] }>;
      failedTestsCount: number;
    },
  ) {
    const members = await this.prisma.bandMembership.findMany({
      where: { bandId },
      include: { user: { select: { id: true, username: true, displayName: true } } },
    });

    const leadMember =
      members.find((m) => m.role === BandMemberRole.ADMIN) || members[0] || null;

    const existingTasks = await this.prisma.task.findMany({
      where: { bandId },
      select: { title: true },
    });
    const existingTitles = new Set(existingTasks.map((t) => t.title.toLowerCase()));

    const proposals: ProposedTaskInput[] = [];

    if (context.failedTestsCount > 0) {
      proposals.push({
        title: `Investigate and stabilize ${context.failedTestsCount} failing automated test(s)`,
        description: `Automated test telemetry reported ${context.failedTestsCount} failure(s) in ${context.repoFullName}. Review failure logs and restore green CI status.`,
        category: TaskCategory.TESTING,
        priority: Priority.CRITICAL,
        estimatedEffort: '4h',
        dependencies: [],
        subtasks: [
          'Inspect failing test stack traces in Testing & Quality view',
          'Reproduce failing assertions locally in isolated test runner',
          'Implement fix and confirm test run passes without skipped assertions',
        ],
        recommendedAssigneeId: leadMember?.userId ?? null,
        repoRef: context.repoFullName,
        aiRecommendation: 'Prioritize CI stabilization before merging new feature PRs.',
      });
    }

    for (const issue of context.issues.slice(0, 3)) {
      const safeTitle = sanitizeUntrustedRepoText(issue.title, 120);
      const isBug = issue.labels.some((l) => /bug|error|fix/i.test(l));
      const isSecurity = issue.labels.some((l) => /sec|auth|cve/i.test(l));
      proposals.push({
        title: `Resolve GitHub Issue #${issue.number}: ${safeTitle}`,
        description: `Linked GitHub issue #${issue.number} in ${context.repoFullName}. Triage root cause and prepare verified pull request.`,
        category: isSecurity
          ? TaskCategory.SECURITY
          : isBug
          ? TaskCategory.BUG_FIXING
          : TaskCategory.BACKEND_DEVELOPMENT,
        priority: isSecurity ? Priority.CRITICAL : isBug ? Priority.HIGH : Priority.MEDIUM,
        estimatedEffort: '3h',
        dependencies: [],
        subtasks: [
          `Review GitHub issue #${issue.number} reproduction steps`,
          'Implement code change and unit test',
          'Link commit SHA to WEday traceability chain',
        ],
        recommendedAssigneeId: leadMember?.userId ?? null,
        repoRef: context.repoFullName,
        relatedIssueNumber: issue.number,
        aiRecommendation: 'Requires developer review and PR verification upon completion.',
      });
    }

    for (const missing of context.missingComponents.slice(0, 2)) {
      const isCi = missing.toLowerCase().includes('ci');
      const isDocker = missing.toLowerCase().includes('docker');
      proposals.push({
        title: isCi
          ? 'Configure GitHub Actions CI & Automated Test Pipeline'
          : isDocker
          ? 'Add Containerization (Dockerfile & Docker Compose)'
          : 'Add Baseline Unit & Integration Test Coverage',
        description: `${missing} Detected during AI Project Analysis of ${context.repoFullName}.`,
        category: isCi || isDocker ? TaskCategory.DEPLOYMENT : TaskCategory.TESTING,
        priority: Priority.HIGH,
        estimatedEffort: '4h',
        dependencies: [],
        subtasks: [
          'Define pipeline/test configuration',
          'Verify automated checks run on pull requests',
        ],
        recommendedAssigneeId: leadMember?.userId ?? null,
        repoRef: context.repoFullName,
        aiRecommendation: 'Addresses structural engineering gap detected by Project Analyst.',
      });
    }

    if (context.potentialBugs.length > 0) {
      proposals.push({
        title: `Audit & Resolve ${context.potentialBugs.length} TODO/FIXME Debt Item(s)`,
        description: `Code Intelligence detected unresolved markers:\n${context.potentialBugs.slice(0, 5).join('\n')}`,
        category: TaskCategory.BUG_FIXING,
        priority: Priority.MEDIUM,
        estimatedEffort: '2h',
        dependencies: [],
        subtasks: context.potentialBugs.slice(0, 3).map((b) => `Inspect ${b.slice(0, 90)}`),
        recommendedAssigneeId: leadMember?.userId ?? null,
        repoRef: context.repoFullName,
        aiRecommendation: 'Recommended technical-debt cleanup sprint task.',
      });
    }

    const createdTasks = [];
    for (const p of proposals) {
      if (existingTitles.has(p.title.toLowerCase())) continue;
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (p.priority === Priority.CRITICAL ? 2 : 5));

      const task = await this.prisma.task.create({
        data: {
          bandId,
          creatorId,
          title: p.title,
          description: p.description,
          category: p.category,
          priority: p.priority,
          status: TaskStatus.BACKLOG,
          estimatedEffort: p.estimatedEffort,
          dependencies: p.dependencies || [],
          isAiRecommended: true,
          recommendedAssigneeId: p.recommendedAssigneeId ?? null,
          assigneeId: null, // Explicitly NOT assigned until human approval!
          repoRef: p.repoRef,
          relatedIssueNumber: p.relatedIssueNumber ?? null,
          aiRecommendation: p.aiRecommendation,
          deadline: dueDate,
          subtasks: {
            create: p.subtasks.map((title) => ({ title, status: TaskStatus.TODO })),
          },
        },
        include: {
          subtasks: true,
          assignee: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          creator: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      });
      createdTasks.push(task);
    }

    return createdTasks;
  }

  /**
   * Human approval gate: converts an AI recommendation into an active assigned TODO task.
   */
  async approveRecommendedTask(bandId: string, taskId: string, approverId: string, assigneeId?: string) {
    const membership = await this.prisma.bandMembership.findUnique({
      where: { userId_bandId: { userId: approverId, bandId } },
    });
    if (!membership || membership.role === BandMemberRole.VIEWER || membership.role === BandMemberRole.CLIENT) {
      throw new ForbiddenException('Authorized Band member required to approve AI task recommendations');
    }

    const task = await this.prisma.task.findFirst({ where: { id: taskId, bandId } });
    if (!task) throw new NotFoundException('Task not found in this workspace');

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        isAiRecommended: false,
        status: task.status === TaskStatus.BACKLOG ? TaskStatus.TODO : task.status,
        assigneeId: assigneeId || task.recommendedAssigneeId || approverId,
        approvedAt: new Date(),
        approvedById: approverId,
      },
      include: {
        subtasks: true,
        assignee: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });
  }

  async toggleSubtask(subtaskId: string) {
    const sub = await this.prisma.subtask.findUnique({ where: { id: subtaskId } });
    if (!sub) throw new NotFoundException('Subtask not found');
    const nextStatus = sub.status === TaskStatus.DONE ? TaskStatus.TODO : TaskStatus.DONE;
    return this.prisma.subtask.update({
      where: { id: subtaskId },
      data: {
        status: nextStatus,
        completedAt: nextStatus === TaskStatus.DONE ? new Date() : null,
      },
    });
  }

  async getTaskCoordinationSummary(bandId: string) {
    const tasks = await this.prisma.task.findMany({
      where: { bandId },
      include: {
        subtasks: true,
        assignee: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });

    const now = Date.now();
    const overdueTasks = tasks.filter(
      (t) =>
        t.deadline &&
        t.deadline.getTime() < now &&
        t.status !== TaskStatus.DONE &&
        t.status !== TaskStatus.CANCELLED,
    );

    const priorityRank: Record<Priority, number> = {
      CRITICAL: 4,
      HIGH: 3,
      MEDIUM: 2,
      LOW: 1,
    };

    const nextRecommended =
      [...tasks]
        .filter((t) => t.status !== TaskStatus.DONE && t.status !== TaskStatus.CANCELLED && t.status !== TaskStatus.BLOCKED)
        .sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority])[0] || null;

    return {
      tasks,
      overdueTasks,
      nextRecommended,
      stats: {
        total: tasks.length,
        completed: tasks.filter((t) => t.status === TaskStatus.DONE).length,
        pendingApproval: tasks.filter((t) => t.isAiRecommended && !t.approvedAt).length,
        overdueCount: overdueTasks.length,
      },
    };
  }
}

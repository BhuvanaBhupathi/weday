import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ArtifactType, RelationshipType, TaskStatus } from '@prisma/client';

export interface LinkArtifactsInput {
  fromType: ArtifactType;
  fromId: string;
  toType: ArtifactType;
  toId: string;
  relationshipType: RelationshipType;
  metadata?: any;
}

@Injectable()
export class ProjectMemoryService {
  private readonly logger = new Logger(ProjectMemoryService.name);

  constructor(private readonly prisma: PrismaService) {}

  async linkArtifacts(bandId: string, input: LinkArtifactsInput) {
    return this.prisma.projectRelationship.create({
      data: {
        bandId,
        fromType: input.fromType,
        fromId: input.fromId,
        toType: input.toType,
        toId: input.toId,
        relationshipType: input.relationshipType,
        metadata: input.metadata,
      },
    });
  }

  async getArtifactChain(bandId: string, artifactType: ArtifactType, artifactId: string) {
    const [outgoing, incoming] = await Promise.all([
      this.prisma.projectRelationship.findMany({
        where: { bandId, fromType: artifactType, fromId: artifactId },
      }),
      this.prisma.projectRelationship.findMany({
        where: { bandId, toType: artifactType, toId: artifactId },
      }),
    ]);

    return {
      artifact: { type: artifactType, id: artifactId },
      outgoing,
      incoming,
    };
  }

  async getBandTraceabilitySummary(bandId: string) {
    const [
      prd,
      architecture,
      gitRepo,
      discussionsCount,
      concernsCount,
      tasksCount,
      relationships,
      requirements,
      tasks,
      testRuns,
      codeOwnershipsCount,
    ] = await Promise.all([
      this.prisma.pRD.findUnique({
        where: { bandId },
        include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1 } },
      }),
      this.prisma.architecture.findUnique({
        where: { bandId },
        include: {
          versions: {
            orderBy: { versionNumber: 'desc' },
            take: 1,
            include: { _count: { select: { nodes: true, edges: true } } },
          },
        },
      }),
      this.prisma.gitRepository.findUnique({
        where: { bandId },
        include: {
          _count: { select: { commits: true, pullRequests: true, branches: true } },
          commits: { orderBy: { committedAt: 'desc' }, take: 60 },
          pullRequests: { orderBy: { githubCreatedAt: 'desc' }, take: 30 },
        },
      }),
      this.prisma.discussion.count({ where: { bandId } }),
      this.prisma.concern.count({ where: { bandId } }),
      this.prisma.task.count({ where: { bandId } }),
      this.prisma.projectRelationship.findMany({
        where: { bandId },
        take: 150,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.requirement.findMany({
        where: { bandId },
        orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.task.findMany({
        where: { bandId },
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          relatedArtifactType: true,
          relatedArtifactId: true,
        },
      }),
      this.prisma.testRun.findMany({
        where: { bandId },
        orderBy: { executedAt: 'desc' },
        take: 10,
      }),
      this.prisma.codeOwnership.count({ where: { bandId } }),
    ]);

    const commits = gitRepo?.commits ?? [];
    const prs = gitRepo?.pullRequests ?? [];
    const archNodeCount = architecture?.versions[0]?._count.nodes ?? 0;
    const passingTestRun = testRuns.find(
      (r) => r.passedTests > 0 && r.failedTests === 0 && r.buildStatus === 'success',
    );
    const latestFailingRun = testRuns.find((r) => r.failedTests > 0 || r.buildStatus === 'failure');

    const requirementMatrix = requirements.map((req) => {
      const idToken = req.identifier.toLowerCase();
      const linkedTasks = tasks.filter(
        (t) =>
          t.relatedArtifactId === req.id ||
          t.relatedArtifactId === req.identifier ||
          t.title.toLowerCase().includes(idToken),
      );
      const completedTasks = linkedTasks.filter((t) => t.status === TaskStatus.DONE);
      const linkedRels = relationships.filter(
        (r) =>
          r.fromId === req.id ||
          r.toId === req.id ||
          r.fromId === req.identifier ||
          r.toId === req.identifier,
      );
      const linkedCommits = commits.filter((c) => c.message.toLowerCase().includes(idToken));
      const linkedPrs = prs.filter(
        (p) =>
          p.title.toLowerCase().includes(idToken) ||
          (p.body && p.body.toLowerCase().includes(idToken)),
      );

      const hasArchitectureLink =
        linkedRels.some((r) => r.fromType === ArtifactType.ARCHITECTURE || r.toType === ArtifactType.ARCHITECTURE) ||
        (archNodeCount > 0 && linkedTasks.some((t) => t.relatedArtifactType === ArtifactType.ARCHITECTURE));

      const hasCodeEvidence =
        linkedRels.some(
          (r) =>
            r.toType === ArtifactType.COMMIT ||
            r.toType === ArtifactType.PULL_REQUEST ||
            r.toType === ArtifactType.SUGGESTED_EDIT ||
            r.fromType === ArtifactType.COMMIT ||
            r.fromType === ArtifactType.PULL_REQUEST,
        ) ||
        linkedCommits.length > 0 ||
        linkedPrs.length > 0;

      const hasImplementationEvidence = completedTasks.length > 0 || hasCodeEvidence;
      const hasPassingTestEvidence = Boolean(passingTestRun) && hasCodeEvidence;

      let evidenceStatus: 'VERIFIED' | 'IMPLEMENTED_UNTESTED' | 'IN_PROGRESS' | 'UNLINKED';
      if (hasImplementationEvidence && hasPassingTestEvidence && !latestFailingRun) {
        evidenceStatus = 'VERIFIED';
      } else if (hasImplementationEvidence) {
        evidenceStatus = 'IMPLEMENTED_UNTESTED';
      } else if (linkedTasks.length > 0 || linkedRels.length > 0) {
        evidenceStatus = 'IN_PROGRESS';
      } else {
        evidenceStatus = 'UNLINKED';
      }

      const missingEvidence: string[] = [];
      if (!hasArchitectureLink && archNodeCount === 0) missingEvidence.push('architecture');
      if (linkedTasks.length === 0) missingEvidence.push('task');
      if (!hasCodeEvidence) missingEvidence.push('code/commit');
      if (!hasPassingTestEvidence) missingEvidence.push('passing_tests');

      return {
        id: req.id,
        identifier: req.identifier,
        title: req.title,
        status: req.status,
        priority: req.priority,
        evidenceStatus,
        linkedTasksCount: linkedTasks.length,
        completedTasksCount: completedTasks.length,
        linkedCommitsCount: linkedCommits.length,
        linkedPrsCount: linkedPrs.length,
        linkedRelationshipsCount: linkedRels.length,
        hasArchitectureLink,
        hasCodeEvidence,
        hasPassingTestEvidence,
        missingEvidence,
      };
    });

    const coverageStats = {
      totalRequirements: requirementMatrix.length,
      verifiedCount: requirementMatrix.filter((r) => r.evidenceStatus === 'VERIFIED').length,
      implementedUntestedCount: requirementMatrix.filter((r) => r.evidenceStatus === 'IMPLEMENTED_UNTESTED').length,
      inProgressCount: requirementMatrix.filter((r) => r.evidenceStatus === 'IN_PROGRESS').length,
      unlinkedCount: requirementMatrix.filter((r) => r.evidenceStatus === 'UNLINKED').length,
      latestTestBuildStatus: testRuns[0]?.buildStatus ?? null,
    };

    return {
      prd: prd ? { id: prd.id, title: prd.title, latestVersion: prd.versions[0]?.versionNumber ?? 0 } : null,
      architecture: architecture
        ? {
            id: architecture.id,
            isApproved: architecture.isApproved,
            nodeCount: archNodeCount,
            edgeCount: architecture.versions[0]?._count.edges ?? 0,
          }
        : null,
      repository: gitRepo
        ? {
            fullName: gitRepo.fullName,
            commitsCount: gitRepo._count.commits,
            prCount: gitRepo._count.pullRequests,
            branchesCount: gitRepo._count.branches,
          }
        : null,
      metrics: {
        discussions: discussionsCount,
        concerns: concernsCount,
        tasks: tasksCount,
        linkedRelationships: relationships.length,
        requirements: requirements.length,
      },
      relationships,
      requirementMatrix,
      coverageStats,
    };
  }
}

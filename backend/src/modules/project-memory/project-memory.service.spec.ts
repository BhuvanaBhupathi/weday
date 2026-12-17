import 'reflect-metadata';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ArtifactType, Priority, RequirementStatus, TaskStatus } from '@prisma/client';
import { ProjectMemoryService } from './project-memory.service';

describe('ProjectMemoryService (Evidence-Based Traceability)', () => {
  let service: ProjectMemoryService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      pRD: { findUnique: vi.fn().mockResolvedValue({ id: 'prd-1', title: 'Core PRD', versions: [{ versionNumber: 1 }] }) },
      architecture: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'arch-1',
          isApproved: true,
          versions: [{ _count: { nodes: 4, edges: 3 } }],
        }),
      },
      gitRepository: {
        findUnique: vi.fn().mockResolvedValue({
          fullName: 'BhuvanaBhupathi/weday',
          _count: { commits: 2, pullRequests: 1, branches: 1 },
          commits: [{ sha: 'abc123', message: 'feat: implement FR-001 oauth login flow' }],
          pullRequests: [{ githubPrNumber: 12, title: 'FR-001 OAuth Integration', body: null }],
        }),
      },
      discussion: { count: vi.fn().mockResolvedValue(1) },
      concern: { count: vi.fn().mockResolvedValue(0) },
      task: {
        count: vi.fn().mockResolvedValue(2),
        findMany: vi.fn().mockResolvedValue([
          {
            id: 't-1',
            title: 'Implement FR-001',
            status: TaskStatus.DONE,
            priority: Priority.HIGH,
            relatedArtifactType: ArtifactType.PRD,
            relatedArtifactId: 'FR-001',
          },
          {
            id: 't-2',
            title: 'Complete FR-002 Billing',
            status: TaskStatus.DONE,
            priority: Priority.MEDIUM,
            relatedArtifactType: ArtifactType.PRD,
            relatedArtifactId: 'FR-002',
          },
        ]),
      },
      projectRelationship: { findMany: vi.fn().mockResolvedValue([]) },
      requirement: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'r-1', identifier: 'FR-001', title: 'OAuth Login', status: RequirementStatus.APPROVED, priority: Priority.HIGH },
          { id: 'r-2', identifier: 'FR-002', title: 'Billing Export', status: RequirementStatus.DRAFT, priority: Priority.MEDIUM },
          { id: 'r-3', identifier: 'FR-003', title: 'Audit Feed', status: RequirementStatus.DRAFT, priority: Priority.LOW },
        ]),
      },
      testRun: {
        findMany: vi.fn(),
      },
      codeOwnership: { count: vi.fn().mockResolvedValue(0) },
    };
    service = new ProjectMemoryService(mockPrisma);
  });

  it('marks FR-001 VERIFIED when code/task + passing tests exist, and flags FR-002 without code/tests as IMPLEMENTED_UNTESTED and FR-003 as UNLINKED', async () => {
    mockPrisma.testRun.findMany.mockResolvedValue([
      { id: 'tr-1', buildStatus: 'success', passedTests: 14, failedTests: 0 },
    ]);

    const summary = await service.getBandTraceabilitySummary('band-1');

    expect(summary.coverageStats.totalRequirements).toBe(3);
    const fr1 = summary.requirementMatrix.find((r) => r.identifier === 'FR-001')!;
    const fr2 = summary.requirementMatrix.find((r) => r.identifier === 'FR-002')!;
    const fr3 = summary.requirementMatrix.find((r) => r.identifier === 'FR-003')!;

    expect(fr1.evidenceStatus).toBe('VERIFIED');
    expect(fr1.linkedCommitsCount).toBe(1);
    expect(fr1.linkedPrsCount).toBe(1);

    // FR-002 has a DONE task but NO commit/PR/code relationship for FR-002
    expect(fr2.evidenceStatus).toBe('IMPLEMENTED_UNTESTED');
    expect(fr2.hasCodeEvidence).toBe(false);
    expect(fr2.missingEvidence).toContain('code/commit');

    expect(fr3.evidenceStatus).toBe('UNLINKED');
    expect(fr3.missingEvidence).toContain('task');
    expect(fr3.missingEvidence).toContain('passing_tests');
  });

  it('does NOT mark requirements VERIFIED when test runs fail even if related tasks are DONE', async () => {
    mockPrisma.testRun.findMany.mockResolvedValue([
      { id: 'tr-fail', buildStatus: 'failure', passedTests: 5, failedTests: 2 },
    ]);

    const summary = await service.getBandTraceabilitySummary('band-1');
    const fr1 = summary.requirementMatrix.find((r) => r.identifier === 'FR-001')!;

    expect(fr1.evidenceStatus).toBe('IMPLEMENTED_UNTESTED');
    expect(summary.coverageStats.verifiedCount).toBe(0);
  });
});

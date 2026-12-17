import 'reflect-metadata';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { BandMemberRole } from '@prisma/client';
import { BandMemberGuard } from './band-member.guard';

function makeContext(params: Record<string, string>, user?: { id: string }) {
  const req: any = { params, user };
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => req }),
  } as any;
}

describe('BandMemberGuard', () => {
  let guard: BandMemberGuard;
  let mockReflector: any;
  let mockPrisma: any;

  beforeEach(() => {
    mockReflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    };
    mockPrisma = {
      bandMembership: { findUnique: vi.fn() },
      band: { findUnique: vi.fn() },
      task: { findUnique: vi.fn() },
      milestone: { findUnique: vi.fn() },
      chatChannel: { findUnique: vi.fn() },
    };
    guard = new BandMemberGuard(mockReflector, mockPrisma);
  });

  it('allows workspace member on :bandId routes', async () => {
    mockPrisma.bandMembership.findUnique.mockResolvedValue({
      userId: 'u-1',
      bandId: 'b-1',
      role: BandMemberRole.MEMBER,
    });
    const ok = await guard.canActivate(makeContext({ bandId: 'b-1' }, { id: 'u-1' }));
    expect(ok).toBe(true);
  });

  it('blocks non-member cross-tenant access with ForbiddenException', async () => {
    mockPrisma.bandMembership.findUnique.mockResolvedValue(null);
    mockPrisma.band.findUnique.mockResolvedValue({ creatorId: 'other-user' });

    await expect(
      guard.canActivate(makeContext({ bandId: 'b-secret' }, { id: 'attacker-user' })),
    ).rejects.toThrow(ForbiddenException);
  });

  it('resolves bandId from taskId and blocks non-members', async () => {
    mockPrisma.task.findUnique.mockResolvedValue({ bandId: 'b-2' });
    mockPrisma.bandMembership.findUnique.mockResolvedValue(null);
    mockPrisma.band.findUnique.mockResolvedValue({ creatorId: 'owner' });

    await expect(
      guard.canActivate(makeContext({ taskId: 't-1' }, { id: 'attacker' })),
    ).rejects.toThrow(ForbiddenException);
  });

  it('skips verification on @Public() routes', async () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce(true);
    const ok = await guard.canActivate(makeContext({ bandId: 'b-1' }));
    expect(ok).toBe(true);
  });
});

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { BandMemberRole } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

export const REQUIRE_BAND_ROLES_KEY = 'requireBandRoles';
export const RequireBandRoles = (...roles: BandMemberRole[]) =>
  SetMetadata(REQUIRE_BAND_ROLES_KEY, roles);

/**
 * Verifies that the authenticated user belongs to the target Band (workspace)
 * on any Band-scoped route (:bandId, :taskId, :milestoneId, :channelId).
 * Prevents cross-tenant IDOR across all controllers.
 */
@Injectable()
export class BandMemberGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const userId: string | undefined = req.user?.id;
    if (!userId) {
      throw new UnauthorizedException('Authentication required');
    }

    const bandId = await this.resolveBandId(req.params || {});
    if (!bandId) {
      return true;
    }

    const membership = await this.prisma.bandMembership.findUnique({
      where: { userId_bandId: { userId, bandId } },
    });

    let effectiveRole: BandMemberRole | null = membership?.role ?? null;

    if (!effectiveRole) {
      const band = await this.prisma.band.findUnique({
        where: { id: bandId },
        select: { creatorId: true },
      });
      if (band && band.creatorId === userId) {
        effectiveRole = BandMemberRole.ADMIN;
      }
    }

    if (!effectiveRole) {
      throw new ForbiddenException('You are not a member of this workspace.');
    }

    const requiredRoles = this.reflector.getAllAndOverride<BandMemberRole[]>(
      REQUIRE_BAND_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(effectiveRole)) {
      throw new ForbiddenException('Your workspace role does not permit this action.');
    }

    req.bandMembership = membership ?? { userId, bandId, role: effectiveRole };
    return true;
  }

  private async resolveBandId(params: Record<string, string | undefined>): Promise<string | null> {
    if (params.bandId) return params.bandId;

    if (params.taskId) {
      const task = await this.prisma.task.findUnique({
        where: { id: params.taskId },
        select: { bandId: true },
      });
      return task?.bandId ?? null;
    }

    if (params.milestoneId) {
      const milestone = await this.prisma.milestone.findUnique({
        where: { id: params.milestoneId },
        select: { bandId: true },
      });
      return milestone?.bandId ?? null;
    }

    if (params.channelId) {
      const channel = await this.prisma.chatChannel.findUnique({
        where: { id: params.channelId },
        select: { bandId: true },
      });
      return channel?.bandId ?? null;
    }

    return null;
  }
}

import {
  Injectable,
  Logger,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { BandMemberRole, NotificationType, ReportType } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { IntelligenceOrchestrator } from './intelligence.orchestrator';

export interface UpdateReportScheduleDto {
  enabled?: boolean;
  dailyEnabled?: boolean;
  weeklyEnabled?: boolean;
  planEnabled?: boolean;
  dailyHour?: number;
  weeklyDay?: number;
  weeklyHour?: number;
  timezone?: string;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

@Injectable()
export class ReportSchedulerService {
  private readonly logger = new Logger(ReportSchedulerService.name);
  private readonly runningBands = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly orchestrator: IntelligenceOrchestrator,
    private readonly notifications: NotificationsService,
  ) {}

  getZonedClock(now: Date, timeZone: string): { dateKey: string; hour: number; weekday: number } {
    const safeTz = this.validateTimezone(timeZone) ? timeZone : 'UTC';
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: safeTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      weekday: 'short',
      hour12: false,
    });
    const parts = Object.fromEntries(formatter.formatToParts(now).map((p) => [p.type, p.value]));
    const hourNum = Number(parts.hour) % 24;
    return {
      dateKey: `${parts.year}-${parts.month}-${parts.day}`,
      hour: Number.isNaN(hourNum) ? now.getUTCHours() : hourNum,
      weekday: WEEKDAY_MAP[parts.weekday] ?? now.getUTCDay(),
    };
  }

  validateTimezone(tz: string): boolean {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }

  async getSchedule(bandId: string, userId: string) {
    await this.orchestrator.assertBandMember(bandId, userId);
    const existing = await this.prisma.reportSchedule.findUnique({ where: { bandId } });
    if (existing) return existing;

    return {
      bandId,
      enabled: false,
      dailyEnabled: false,
      weeklyEnabled: true,
      planEnabled: true,
      dailyHour: 9,
      weeklyDay: 5,
      weeklyHour: 16,
      timezone: 'UTC',
      lastDailyRunAt: null,
      lastWeeklyRunAt: null,
      lastPlanRunAt: null,
      lastError: null,
    };
  }

  async updateSchedule(bandId: string, userId: string, dto: UpdateReportScheduleDto) {
    const membership = await this.orchestrator.assertBandMember(bandId, userId);
    if (membership.role !== BandMemberRole.ADMIN) {
      throw new ForbiddenException('Only workspace admins can configure automated report schedules.');
    }

    if (dto.timezone && !this.validateTimezone(dto.timezone)) {
      throw new BadRequestException(`Invalid IANA timezone: ${dto.timezone}`);
    }

    const dailyHour = dto.dailyHour !== undefined ? Math.min(23, Math.max(0, Math.round(dto.dailyHour))) : undefined;
    const weeklyDay = dto.weeklyDay !== undefined ? Math.min(6, Math.max(0, Math.round(dto.weeklyDay))) : undefined;
    const weeklyHour = dto.weeklyHour !== undefined ? Math.min(23, Math.max(0, Math.round(dto.weeklyHour))) : undefined;

    return this.prisma.reportSchedule.upsert({
      where: { bandId },
      create: {
        bandId,
        enabled: dto.enabled ?? false,
        dailyEnabled: dto.dailyEnabled ?? false,
        weeklyEnabled: dto.weeklyEnabled ?? true,
        planEnabled: dto.planEnabled ?? true,
        dailyHour: dailyHour ?? 9,
        weeklyDay: weeklyDay ?? 5,
        weeklyHour: weeklyHour ?? 16,
        timezone: dto.timezone || 'UTC',
        updatedById: userId,
      },
      update: {
        ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
        ...(dto.dailyEnabled !== undefined ? { dailyEnabled: dto.dailyEnabled } : {}),
        ...(dto.weeklyEnabled !== undefined ? { weeklyEnabled: dto.weeklyEnabled } : {}),
        ...(dto.planEnabled !== undefined ? { planEnabled: dto.planEnabled } : {}),
        ...(dailyHour !== undefined ? { dailyHour } : {}),
        ...(weeklyDay !== undefined ? { weeklyDay } : {}),
        ...(weeklyHour !== undefined ? { weeklyHour } : {}),
        ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
        updatedById: userId,
      },
    });
  }

  /**
   * Hourly cron sweep powered by NestJS ScheduleModule.
   * Respects each workspace's explicit IANA timezone, prevents duplicate runs,
   * retries transient failures once, and dispatches in-app notifications.
   */
  @Cron('0 * * * *')
  async handleHourlyScheduleTick(now = new Date()) {
    const schedules = await this.prisma.reportSchedule.findMany({
      where: { enabled: true },
      include: { band: { select: { id: true, creatorId: true, name: true } } },
    });

    const results: Array<{ bandId: string; ran: string[]; skipped?: string; error?: string }> = [];

    for (const sched of schedules) {
      if (this.runningBands.has(sched.bandId)) {
        results.push({ bandId: sched.bandId, ran: [], skipped: 'already_running' });
        continue;
      }

      this.runningBands.add(sched.bandId);
      const ran: string[] = [];

      try {
        const clock = this.getZonedClock(now, sched.timezone);
        const actorId = sched.updatedById || sched.band.creatorId;

        // 1. Daily report check (same date dedup in workspace timezone)
        if (sched.dailyEnabled && clock.hour === sched.dailyHour) {
          const lastDailyKey = sched.lastDailyRunAt
            ? this.getZonedClock(sched.lastDailyRunAt, sched.timezone).dateKey
            : null;
          if (lastDailyKey !== clock.dateKey) {
            await this.runWithRetry(() =>
              this.orchestrator.generateReport(sched.bandId, actorId, ReportType.DAILY),
            );
            await this.prisma.reportSchedule.update({
              where: { bandId: sched.bandId },
              data: { lastDailyRunAt: now, lastError: null },
            });
            ran.push('DAILY_REPORT');
          }
        }

        // 2. Weekly report check (weekday + hour match, at least 6 days since last run)
        const sixDaysMs = 140 * 60 * 60 * 1000;
        if (
          sched.weeklyEnabled &&
          clock.weekday === sched.weeklyDay &&
          clock.hour === sched.weeklyHour &&
          (!sched.lastWeeklyRunAt || now.getTime() - sched.lastWeeklyRunAt.getTime() > sixDaysMs)
        ) {
          await this.runWithRetry(() =>
            this.orchestrator.generateReport(sched.bandId, actorId, ReportType.WEEKLY),
          );
          await this.prisma.reportSchedule.update({
            where: { bandId: sched.bandId },
            data: { lastWeeklyRunAt: now, lastError: null },
          });
          ran.push('WEEKLY_REPORT');
        }

        // 3. Weekly next-week plan check
        if (
          sched.planEnabled &&
          clock.weekday === sched.weeklyDay &&
          clock.hour === sched.weeklyHour &&
          (!sched.lastPlanRunAt || now.getTime() - sched.lastPlanRunAt.getTime() > sixDaysMs)
        ) {
          await this.runWithRetry(() =>
            this.orchestrator.generateWeeklyPlan(sched.bandId, actorId),
          );
          await this.prisma.reportSchedule.update({
            where: { bandId: sched.bandId },
            data: { lastPlanRunAt: now, lastError: null },
          });
          ran.push('WEEKLY_PLAN');
        }

        if (ran.length > 0) {
          await this.notifications
            .createNotification({
              userId: actorId,
              bandId: sched.bandId,
              type: NotificationType.WEEKLY_PLAN_READY,
              title: `Scheduled intelligence run completed (${ran.join(', ')})`,
              body: `Automated schedule (${sched.timezone}) generated ${ran.length} deliverable(s) for ${sched.band.name}.`,
              payload: { ran, timezone: sched.timezone },
            })
            .catch(() => undefined);
        }

        results.push({ bandId: sched.bandId, ran });
      } catch (err: any) {
        const message = String(err?.message || 'Scheduled report error').slice(0, 300);
        this.logger.error(`Scheduled run failed for band ${sched.bandId}: ${message}`);
        await this.prisma.reportSchedule
          .update({ where: { bandId: sched.bandId }, data: { lastError: message } })
          .catch(() => undefined);
        results.push({ bandId: sched.bandId, ran, error: message });
      } finally {
        this.runningBands.delete(sched.bandId);
      }
    }

    return results;
  }

  async runBandScheduleNow(bandId: string, userId: string) {
    const membership = await this.orchestrator.assertBandMember(bandId, userId);
    if (membership.role !== BandMemberRole.ADMIN) {
      throw new ForbiddenException('Only workspace admins can manually trigger scheduled sweeps.');
    }
    const sched = await this.getSchedule(bandId, userId);
    const ran: string[] = [];
    if (sched.dailyEnabled) {
      await this.orchestrator.generateReport(bandId, userId, ReportType.DAILY);
      ran.push('DAILY_REPORT');
    }
    if (sched.weeklyEnabled) {
      await this.orchestrator.generateReport(bandId, userId, ReportType.WEEKLY);
      ran.push('WEEKLY_REPORT');
    }
    if (sched.planEnabled) {
      await this.orchestrator.generateWeeklyPlan(bandId, userId);
      ran.push('WEEKLY_PLAN');
    }
    return { executed: ran, checkedAt: new Date().toISOString() };
  }

  private async runWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
    let attempt = 0;
    while (true) {
      try {
        return await fn();
      } catch (err) {
        if (attempt >= maxRetries) throw err;
        attempt++;
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      }
    }
  }
}

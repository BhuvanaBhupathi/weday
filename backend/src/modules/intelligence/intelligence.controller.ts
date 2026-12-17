import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Param,
  Body,
  Res,
  Header,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import type { User } from '@prisma/client';
import { ReportType } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { BandMemberGuard } from '../../common/guards/band-member.guard';
import { IntelligenceOrchestrator } from './intelligence.orchestrator';
import { ReportSchedulerService, type UpdateReportScheduleDto } from './report-scheduler.service';
import type { IngestTestRunInput } from './agents/testing-analyst.agent';

@Controller('intelligence/bands/:bandId')
@UseGuards(BandMemberGuard)
export class IntelligenceController {
  constructor(
    private readonly orchestrator: IntelligenceOrchestrator,
    private readonly reportScheduler: ReportSchedulerService,
  ) {}

  @Get('dashboard')
  getDashboard(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.getDashboardSummary(bandId, user.id);
  }

  @Post('analyze')
  runAnalysis(
    @Param('bandId') bandId: string,
    @CurrentUser() user: User,
    @Body() body?: { branch?: string; generateTasks?: boolean },
  ) {
    return this.orchestrator.runFullProjectAnalysis(
      bandId,
      user.id,
      user.githubToken,
      body?.branch,
      body?.generateTasks ?? true,
    );
  }

  @Get('analyses')
  getAnalyses(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.getAnalyses(bandId, user.id);
  }

  @Get('tasks/coordination')
  getTaskCoordination(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.getTaskCoordination(bandId, user.id);
  }

  @Post('tasks/:taskId/approve')
  approveAiTask(
    @Param('bandId') bandId: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: User,
    @Body() body?: { assigneeId?: string },
  ) {
    return this.orchestrator.approveTask(bandId, taskId, user.id, body?.assigneeId);
  }

  @Patch('subtasks/:subtaskId/toggle')
  toggleSubtask(
    @Param('bandId') bandId: string,
    @Param('subtaskId') subtaskId: string,
    @CurrentUser() user: User,
  ) {
    return this.orchestrator.toggleSubtask(bandId, subtaskId, user.id);
  }

  @Get('testing')
  getTestingAnalytics(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.getTestingAnalytics(bandId, user.id);
  }

  @Post('testing/sync')
  syncTesting(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.syncAndGetTesting(bandId, user.id, user.githubToken);
  }

  @Post('testing/ingest')
  ingestTestRun(
    @Param('bandId') bandId: string,
    @CurrentUser() user: User,
    @Body() body: IngestTestRunInput,
  ) {
    return this.orchestrator.ingestTestRun(bandId, user.id, body);
  }

  @Get('risks')
  listRisks(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.listRisks(bandId, user.id);
  }

  @Post('risks/assess')
  assessRisks(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.assessRisks(bandId, user.id);
  }

  @Patch('risks/:riskId')
  updateRiskStatus(
    @Param('bandId') bandId: string,
    @Param('riskId') riskId: string,
    @CurrentUser() user: User,
    @Body() body: { status: 'OPEN' | 'MITIGATED' | 'ACCEPTED' },
  ) {
    return this.orchestrator.updateRiskStatus(bandId, riskId, user.id, body.status);
  }

  @Get('reports')
  listReports(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.listReports(bandId, user.id);
  }

  @Post('reports')
  generateReport(
    @Param('bandId') bandId: string,
    @CurrentUser() user: User,
    @Body() body: { type?: ReportType },
  ) {
    return this.orchestrator.generateReport(bandId, user.id, body?.type || ReportType.WEEKLY);
  }

  @Get('reports/:reportId/csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async downloadCsv(
    @Param('bandId') bandId: string,
    @Param('reportId') reportId: string,
    @CurrentUser() user: User,
    @Res() res: Response,
  ) {
    const csv = await this.orchestrator.exportReportCsv(bandId, reportId, user.id);
    res.setHeader('Content-Disposition', `attachment; filename="weday-report-${reportId}.csv"`);
    res.send(csv);
  }

  @Get('weekly-plans')
  listWeeklyPlans(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.listWeeklyPlans(bandId, user.id);
  }

  @Post('weekly-plans/generate')
  generateWeeklyPlan(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.orchestrator.generateWeeklyPlan(bandId, user.id);
  }

  @Patch('weekly-plans/:planId')
  updateWeeklyPlan(
    @Param('bandId') bandId: string,
    @Param('planId') planId: string,
    @CurrentUser() user: User,
    @Body() body: any,
  ) {
    return this.orchestrator.updateWeeklyPlan(bandId, planId, user.id, body);
  }

  @Post('weekly-plans/:planId/approve')
  approveWeeklyPlan(
    @Param('bandId') bandId: string,
    @Param('planId') planId: string,
    @CurrentUser() user: User,
    @Body() body?: { publish?: boolean },
  ) {
    return this.orchestrator.approveOrPublishWeeklyPlan(
      bandId,
      planId,
      user.id,
      body?.publish ? 'PUBLISHED' : 'APPROVED',
    );
  }

  @Get('schedules')
  getReportSchedule(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.reportScheduler.getSchedule(bandId, user.id);
  }

  @Put('schedules')
  updateReportSchedule(
    @Param('bandId') bandId: string,
    @CurrentUser() user: User,
    @Body() body: UpdateReportScheduleDto,
  ) {
    return this.reportScheduler.updateSchedule(bandId, user.id, body);
  }

  @Post('schedules/run-now')
  runScheduleNow(@Param('bandId') bandId: string, @CurrentUser() user: User) {
    return this.reportScheduler.runBandScheduleNow(bandId, user.id);
  }
}

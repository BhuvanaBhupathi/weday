import { Module } from '@nestjs/common';
import { GithubModule } from '../github/github.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProjectAnalystAgent } from './agents/project-analyst.agent';
import { TaskCoordinatorAgent } from './agents/task-coordinator.agent';
import { TestingAnalystAgent } from './agents/testing-analyst.agent';
import { RiskAssessmentAgent } from './agents/risk-assessment.agent';
import { ReportingPlanningAgent } from './agents/reporting-planning.agent';
import { IntelligenceOrchestrator } from './intelligence.orchestrator';
import { ReportSchedulerService } from './report-scheduler.service';
import { IntelligenceController } from './intelligence.controller';

@Module({
  imports: [GithubModule, NotificationsModule],
  controllers: [IntelligenceController],
  providers: [
    ProjectAnalystAgent,
    TaskCoordinatorAgent,
    TestingAnalystAgent,
    RiskAssessmentAgent,
    ReportingPlanningAgent,
    IntelligenceOrchestrator,
    ReportSchedulerService,
  ],
  exports: [IntelligenceOrchestrator, ReportSchedulerService],
})
export class IntelligenceModule {}

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Headers,
  RawBodyRequest,
  Req,
  HttpCode,
  Logger,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '@prisma/client';
import { GithubService } from './github.service';
import { WebhookService } from './webhook.service';
import { ConnectRepositoryDto } from './dto/connect-repository.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { BandMemberGuard } from '../../common/guards/band-member.guard';

@Controller('github')
@UseGuards(BandMemberGuard)
export class GithubController {
  private readonly logger = new Logger(GithubController.name);

  constructor(
    private readonly githubService: GithubService,
    private readonly webhookService: WebhookService,
  ) {}

  /**
   * List all repositories accessible for the logged-in (or queried) GitHub user.
   */
  @Get('user/repos')
  getUserRepositories(
    @CurrentUser() user: User,
    @Query('username') username?: string,
  ) {
    const targetUsername = (username && username.trim()) || user.username;
    // Only use stored user token when querying the logged-in user's own repos
    const token =
      !username || username.trim().toLowerCase() === user.username.toLowerCase()
        ? user.githubToken || undefined
        : undefined;
    return this.githubService.getUserRepositories(targetUsername, token);
  }

  /**
   * Connect a GitHub repository to a Band.
   */
  @Post('bands/:bandId/repository')
  connectRepository(
    @Param('bandId') bandId: string,
    @Body() dto: ConnectRepositoryDto,
    @CurrentUser() user: User,
  ) {
    // Inject user's GitHub token for verification
    dto.githubToken = dto.githubToken || user.githubToken || '';
    return this.githubService.connectRepository(bandId, dto);
  }

  /**
   * Update / switch connected GitHub repository for a Band.
   */
  @Patch('bands/:bandId/repository')
  updateRepository(
    @Param('bandId') bandId: string,
    @Body() dto: ConnectRepositoryDto,
    @CurrentUser() user: User,
  ) {
    dto.githubToken = dto.githubToken || user.githubToken || '';
    return this.githubService.connectRepository(bandId, dto);
  }

  /**
   * Disconnect GitHub repository from a Band.
   */
  @Delete('bands/:bandId/repository')
  disconnectRepository(@Param('bandId') bandId: string) {
    return this.githubService.disconnectRepository(bandId);
  }

  /**
   * Get repository info for a Band.
   */
  @Get('bands/:bandId/repository')
  getRepository(@Param('bandId') bandId: string) {
    return this.githubService.getRepoBand(bandId);
  }

  /**
   * Browse repository file tree.
   */
  @Get('bands/:bandId/contents')
  getContents(
    @Param('bandId') bandId: string,
    @Query('path') path: string = '',
    @Query('ref') ref?: string,
    @CurrentUser() user?: User,
  ) {
    return this.githubService.getRepositoryContents(bandId, path, ref, user?.githubToken || undefined);
  }

  /**
   * Get file content.
   */
  @Get('bands/:bandId/file')
  async getFileContent(
    @Param('bandId') bandId: string,
    @Query('path') filePath: string,
    @Query('ref') ref?: string,
    @CurrentUser() user?: User,
  ) {
    const content = await this.githubService.getFileContent(bandId, filePath, ref, user?.githubToken || undefined);
    return { content, path: filePath };
  }

  /**
   * Get branches.
   */
  @Get('bands/:bandId/branches')
  getBranches(@Param('bandId') bandId: string, @CurrentUser() user?: User) {
    return this.githubService.getBranches(bandId, user?.githubToken || undefined);
  }

  /**
   * Get commits.
   */
  @Get('bands/:bandId/commits')
  getCommits(
    @Param('bandId') bandId: string,
    @Query('branch') branch?: string,
    @Query('limit') limit: number = 30,
    @CurrentUser() user?: User,
  ) {
    return this.githubService.getCommits(bandId, branch, limit, user?.githubToken || undefined);
  }

  /**
   * Get recursive repository tree.
   */
  @Get('bands/:bandId/tree')
  getTree(
    @Param('bandId') bandId: string,
    @Query('ref') ref?: string,
    @CurrentUser() user?: User,
  ) {
    return this.githubService.getRepositoryTree(bandId, ref, user?.githubToken || undefined);
  }

  /**
   * Get single commit details with file diffs.
   */
  @Get('bands/:bandId/commits/:sha')
  getCommitDetail(
    @Param('bandId') bandId: string,
    @Param('sha') sha: string,
    @CurrentUser() user?: User,
  ) {
    return this.githubService.getCommitDetail(bandId, sha, user?.githubToken || undefined);
  }

  /**
   * Get Pull Requests.
   */
  @Get('bands/:bandId/pulls')
  getPullRequests(
    @Param('bandId') bandId: string,
    @Query('state') state: 'open' | 'closed' | 'all' = 'open',
    @CurrentUser() user?: User,
  ) {
    return this.githubService.getPullRequests(bandId, state, user?.githubToken || undefined);
  }

  /**
   * Create a new Pull Request.
   */
  @Post('bands/:bandId/pulls')
  createPullRequest(
    @Param('bandId') bandId: string,
    @Body('title') title: string,
    @Body('body') body: string,
    @Body('head') head: string,
    @Body('base') base: string,
    @CurrentUser() user?: User,
  ) {
    return this.githubService.createPullRequest(
      bandId,
      title,
      body || '',
      head,
      base || 'main',
      user?.githubToken || undefined,
    );
  }

  /**
   * Get single Pull Request details with file diffs.
   */
  @Get('bands/:bandId/pulls/:prNumber')
  getPullRequestDetail(
    @Param('bandId') bandId: string,
    @Param('prNumber') prNumber: string,
    @CurrentUser() user?: User,
  ) {
    return this.githubService.getPullRequestDetail(bandId, parseInt(prNumber, 10), user?.githubToken || undefined);
  }

  /**
   * Get GitHub Issues for the connected repository.
   */
  @Get('bands/:bandId/issues')
  getIssues(
    @Param('bandId') bandId: string,
    @Query('state') state: 'open' | 'closed' | 'all' = 'open',
    @CurrentUser() user?: User,
  ) {
    return this.githubService.getIssues(bandId, state, user?.githubToken || undefined);
  }

  /**
   * Get GitHub Actions workflow runs for CI/test status.
   */
  @Get('bands/:bandId/workflows')
  getWorkflowRuns(
    @Param('bandId') bandId: string,
    @CurrentUser() user?: User,
  ) {
    return this.githubService.getWorkflowRuns(bandId, user?.githubToken || undefined);
  }

  /**
   * Get contributors and commit activity.
   */
  @Get('bands/:bandId/contributors')
  getContributors(
    @Param('bandId') bandId: string,
    @CurrentUser() user?: User,
  ) {
    return this.githubService.getContributors(bandId, user?.githubToken || undefined);
  }

  /**
   * GitHub webhook endpoint.
   * MUST be Public (no JWT required — GitHub calls this directly).
   * Validates HMAC signature before processing.
   */
  @Public()
  @Post('webhooks')
  @HttpCode(200)
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-github-event') event: string,
    @Headers('x-github-delivery') deliveryId: string,
    @Headers('x-hub-signature-256') signature: string,
  ) {
    const rawBody = req.rawBody;
    if (!rawBody) {
      this.logger.warn('Webhook received without raw body');
      return { status: 'ignored' };
    }

    // 1. Validate signature
    this.webhookService.validateWebhookSignature(rawBody, signature);

    // 2. Idempotency check
    const alreadyProcessed = await this.webhookService.isAlreadyProcessed(deliveryId);
    if (alreadyProcessed) {
      this.logger.debug(`Duplicate webhook delivery: ${deliveryId}`);
      return { status: 'already_processed' };
    }

    // 3. Parse and process
    const payload = JSON.parse(rawBody.toString('utf-8'));
    const action = payload.action as string | undefined;

    try {
      switch (event) {
        case 'push':
          await this.webhookService.handlePushEvent(deliveryId, payload);
          break;
        case 'pull_request':
          await this.webhookService.handlePullRequestEvent(deliveryId, payload);
          break;
        case 'ping':
          this.logger.log('GitHub App ping received');
          break;
        default:
          this.logger.debug(`Unhandled webhook event: ${event}`);
      }

      // 4. Record as processed
      await this.webhookService.recordDelivery(deliveryId, event, action, payload.repository?.full_name);
    } catch (err) {
      this.logger.error(`Error processing webhook ${event}/${deliveryId}:`, err);
      // Return 200 anyway — GitHub will retry on 5xx
    }

    return { status: 'processed' };
  }
}

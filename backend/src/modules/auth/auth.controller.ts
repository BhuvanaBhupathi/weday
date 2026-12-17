import { Controller, Get, Req, Res, Next, UseGuards, HttpCode, Post, Delete, Body, Query, Param, Logger } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import type { User } from '@prisma/client';
import { AuthService } from './auth.service';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ConfigService } from '@nestjs/config';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Initiates GitHub OAuth flow or redirects to direct GitHub authorization
   * if OAuth app credentials are not configured.
   */
  @Public()
  @Get('github')
  githubAuth(@Req() req: Request, @Res() res: Response, @Next() next: any) {
    const clientId = this.configService.get<string>('GITHUB_CLIENT_ID');
    const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
    if (!clientId || clientId.startsWith('dev_')) {
      return res.redirect(`${frontendUrl}/?github_login=true`);
    }
    const guard = new (AuthGuard('github'))();
    return guard.canActivate({
      switchToHttp: () => ({ getRequest: () => req, getResponse: () => res, getNext: () => next }),
    } as any);
  }

  /**
   * Direct GitHub Login: authorizes directly using GitHub API data or personal token.
   * Eliminates need for GitHub OAuth app or redirect 404s.
   */
  @Public()
  @Post('github-direct')
  @HttpCode(200)
  async directGithubLogin(
    @Body('username') customUsername: string,
    @Body('token') customToken: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const username = (customUsername && customUsername.trim()) || 'BhuvanaBhupathi';
    const { token, user } = await this.authService.directGithubLogin(username, customToken);

    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    res.cookie('friday_token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });

    return { message: `Logged in directly as GitHub user ${user.username}`, user: this.authService.sanitizeUser(user) };
  }

  /**
   * Initiates Google OAuth 2.0 login with signed state CSRF token.
   */
  @Public()
  @Get('google')
  googleAuth(@Res() res: Response) {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
    if (!clientId) {
      return res.redirect(`${frontendUrl}/?google_login=true`);
    }

    const callbackUrl =
      this.configService.get<string>('GOOGLE_CALLBACK_URL') ||
      `${this.configService.get<string>('BACKEND_URL', 'http://localhost:4000')}/api/auth/google/callback`;
    const state = this.authService.generateOAuthState('google');
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'consent',
      state,
    });
    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  /**
   * Google OAuth 2.0 callback — verifies state, exchanges code, sets HTTP-only cookie.
   */
  @Public()
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') oauthError: string,
    @Res() res: Response,
  ) {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
    if (oauthError || !code || !state || !this.authService.verifyOAuthState(state, 'google')) {
      return res.redirect(`${frontendUrl}/?auth_error=${encodeURIComponent(oauthError || 'invalid_google_oauth_state')}`);
    }

    const { token } = await this.authService.handleGoogleCallback(code);
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    res.cookie('friday_token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
    return res.redirect(`${frontendUrl}/workspace`);
  }

  /**
   * Local Google profile sign-in/registration helper when running offline in development.
   */
  @Public()
  @Post('google-local')
  @HttpCode(200)
  async googleLocalAuth(
    @Body('email') email: string,
    @Body('name') name: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    if (isProd) {
      return { error: 'Local Google auth fallback disabled in production' };
    }
    const cleanEmail = (email || 'user@gmail.com').trim().toLowerCase();
    const { token, user } = await this.authService.upsertGoogleUser(
      { id: `local-${cleanEmail}`, email: cleanEmail, name: name?.trim() || cleanEmail.split('@')[0] },
      'local-google-session',
    );
    res.cookie('friday_token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
    return { message: `Signed in via Google (${cleanEmail})`, user: this.authService.sanitizeUser(user) };
  }

  /**
   * GitHub OAuth callback.
   * Exchanges code for token, upserts user, sets JWT cookie.
   */
  @Public()
  @Get('github/callback')
  @UseGuards(AuthGuard('github'))
  async githubCallback(@Req() req: Request, @Res() res: Response) {
    const profile = req.user as Parameters<AuthService['handleGithubCallback']>[0];
    const { token } = await this.authService.handleGithubCallback(profile);

    const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';

    // Set JWT in HTTP-only cookie — never exposed to frontend JavaScript
    res.cookie('friday_token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });

    this.logger.log('GitHub OAuth callback successful, redirecting to frontend workspace');
    res.redirect(`${frontendUrl}/workspace`);
  }

  /**
   * Dev login for local development and testing.
   */
  @Public()
  @Post('dev-login')
  @HttpCode(200)
  async devLogin(
    @Body('username') customUsername: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    if (isProd) {
      return { error: 'Dev login not permitted in production' };
    }
    const username = customUsername || 'developer';
    const { token, user } = await this.authService.devLogin(username);

    res.cookie('friday_token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });

    return { message: 'Logged in as dev user', user: this.authService.sanitizeUser(user) };
  }

  /**
   * Returns connected OAuth providers (without exposing secrets).
   */
  @Get('accounts')
  getConnectedAccounts(@CurrentUser() user: User) {
    return this.authService.getConnectedAccounts(user.id);
  }

  /**
   * Links a GitHub account to the currently authenticated user.
   */
  @Post('accounts/github/connect')
  connectGithubAccount(
    @CurrentUser() user: User,
    @Body('username') username: string,
    @Body('token') token?: string,
  ) {
    return this.authService.connectGithubAccountForUser(user.id, username, token);
  }

  /**
   * Disconnects an OAuth provider (GITHUB or GOOGLE) from the user's account.
   */
  @Delete('accounts/:provider')
  disconnectAccount(
    @CurrentUser() user: User,
    @Param('provider') provider: string,
  ) {
    const normalized = provider.toUpperCase() === 'GOOGLE' ? 'GOOGLE' : 'GITHUB';
    return this.authService.disconnectAccount(user.id, normalized);
  }

  /**
   * Security audit logs for the authenticated user or a specific band.
   */
  @Get('audit-logs')
  getAuditLogs(@CurrentUser() user: User, @Query('bandId') bandId?: string) {
    return this.authService.getAuditLogs(user.id, bandId);
  }

  /**
   * Returns the currently authenticated user's profile.
   */
  @Get('me')
  getMe(@CurrentUser() user: User) {
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      email: user.email,
      bio: user.bio,
      createdAt: user.createdAt,
    };
  }

  /**
   * Logout — clears the JWT cookie.
   */
  @Public()
  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    res.clearCookie('friday_token', {
      path: '/',
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
    });
    return { message: 'Logged out successfully' };
  }
}

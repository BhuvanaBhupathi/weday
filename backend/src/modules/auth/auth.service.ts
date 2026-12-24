import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { OAuthProvider, type User } from '@prisma/client';
import { UsersService } from '../users/users.service';
import { BandsService } from '../bands/bands.service';
import { PrismaService } from '../../database/prisma.service';
import { encryptToken } from '../../common/utils/token-crypto';

export interface GitHubProfile {
  id: string;
  username: string;
  displayName: string;
  emails?: Array<{ value: string }>;
  photos?: Array<{ value: string }>;
  accessToken: string;
}

export interface JwtPayload {
  sub: string; // Friday user ID
  username: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly bandsService: BandsService,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  sanitizeUser(user: User) {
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

  private async ensureDefaultBand(user: User) {
    try {
      const existingBands = await this.bandsService.getUserBands(user.id);
      if (existingBands.length === 0) {
        const demoBand = await this.prisma.band.findFirst({
          where: { slug: { in: ['weday-core', 'friday-core'] } },
        });
        if (demoBand) {
          const signatureColor = await this.bandsService.nextColorForBand(demoBand.id);
          await this.prisma.bandMembership.upsert({
            where: { userId_bandId: { userId: user.id, bandId: demoBand.id } },
            create: { userId: user.id, bandId: demoBand.id, role: 'ADMIN', signatureColor },
            update: {},
          });
          this.logger.log(`Added user ${user.username} to demo band WEday Core`);
        }
      }
    } catch (bandErr: any) {
      this.logger.warn(`Could not verify default band for ${user.username}: ${bandErr.message}`);
    }
  }

  async recordAudit(actorId: string | null, action: string, resourceType: string, resourceId?: string, metadata?: any, bandId?: string) {
    try {
      await this.prisma.auditLog.create({
        data: { actorId, bandId, action, resourceType, resourceId, metadata },
      });
    } catch (err: any) {
      this.logger.warn(`Audit log skipped: ${err.message}`);
    }
  }

  /**
   * Called by GitHub OAuth callback.
   * Upserts the user and returns a signed JWT.
   */
  async handleGithubCallback(profile: GitHubProfile): Promise<{ token: string; user: User }> {
    const user = await this.usersService.upsertFromGitHub({
      githubId: profile.id,
      username: profile.username,
      displayName: profile.displayName || profile.username,
      email: profile.emails?.[0]?.value ?? null,
      avatarUrl: profile.photos?.[0]?.value ?? null,
      githubToken: profile.accessToken,
    });

    await this.ensureDefaultBand(user);

    await this.prisma.connectedAccount.upsert({
      where: { userId_provider: { userId: user.id, provider: OAuthProvider.GITHUB } },
      create: {
        userId: user.id,
        provider: OAuthProvider.GITHUB,
        providerUserId: String(profile.id),
        username: profile.username,
        email: profile.emails?.[0]?.value ?? null,
        accessTokenEnc: encryptToken(profile.accessToken),
        scope: 'read:user user:email',
      },
      update: {
        providerUserId: String(profile.id),
        username: profile.username,
        email: profile.emails?.[0]?.value ?? null,
        accessTokenEnc: encryptToken(profile.accessToken),
      },
    });

    await this.recordAudit(user.id, 'GITHUB_LOGIN', 'User', user.id, { username: user.username });

    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
    };

    const token = this.jwtService.sign(payload);
    this.logger.log(`User ${user.username} authenticated via GitHub`);

    return { token, user };
  }

  async emailLogin(email: string, name?: string): Promise<{ token: string; user: User }> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new BadRequestException('A valid email address is required.');
    }
    const baseUsername = cleanEmail.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'weday-user';
    const user = await this.usersService.upsertFromGitHub({
      githubId: `email-${cleanEmail}`,
      username: baseUsername,
      displayName: name?.trim() || baseUsername,
      email: cleanEmail,
      avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(baseUsername)}`,
      githubToken: 'dev-token-local',
    });

    await this.ensureDefaultBand(user);
    await this.recordAudit(user.id, 'EMAIL_LOGIN', 'User', user.id, { email: cleanEmail });

    const token = this.jwtService.sign({ sub: user.id, username: user.username });
    return { token, user };
  }

  async getConnectedAccounts(userId: string) {
    return this.prisma.connectedAccount.findMany({
      where: { userId },
      select: {
        id: true,
        provider: true,
        providerUserId: true,
        username: true,
        email: true,
        scope: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async connectGithubAccountForUser(userId: string, username: string, githubToken?: string) {
    const cleanUser = username.trim();
    if (!cleanUser) throw new BadRequestException('GitHub username is required');

    const tokenValue = githubToken?.trim() || 'direct-github-access';
    const ghRes = await fetch(`https://api.github.com/users/${encodeURIComponent(cleanUser)}`, {
      headers: { 'User-Agent': 'WEday-Collaborative-Workspace' },
    }).catch(() => null);

    let providerId = `gh-${cleanUser}`;
    let email: string | null = null;
    if (ghRes?.ok) {
      const ghUser: any = await ghRes.json();
      providerId = String(ghUser.id || providerId);
      email = ghUser.email || null;
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { githubToken: encryptToken(tokenValue) },
    });

    const connected = await this.prisma.connectedAccount.upsert({
      where: { userId_provider: { userId, provider: OAuthProvider.GITHUB } },
      create: {
        userId,
        provider: OAuthProvider.GITHUB,
        providerUserId: providerId,
        username: cleanUser,
        email,
        accessTokenEnc: encryptToken(tokenValue),
        scope: tokenValue !== 'direct-github-access' ? 'read:user repo' : 'public_read',
      },
      update: {
        providerUserId: providerId,
        username: cleanUser,
        email,
        accessTokenEnc: encryptToken(tokenValue),
      },
      select: {
        id: true,
        provider: true,
        username: true,
        email: true,
        scope: true,
        updatedAt: true,
      },
    });

    await this.recordAudit(userId, 'GITHUB_ACCOUNT_CONNECTED', 'ConnectedAccount', connected.id, {
      username: cleanUser,
    });

    return connected;
  }

  async disconnectAccount(userId: string, provider: 'GITHUB') {
    await this.prisma.connectedAccount.deleteMany({
      where: { userId, provider: OAuthProvider.GITHUB },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { githubToken: null },
    });

    await this.recordAudit(userId, `${provider}_ACCOUNT_DISCONNECTED`, 'ConnectedAccount', provider);
    return { success: true, provider };
  }

  async getAuditLogs(userId: string, bandId?: string) {
    return this.prisma.auditLog.findMany({
      where: bandId ? { bandId } : { actorId: userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        actor: { select: { id: true, username: true, displayName: true } },
      },
    });
  }

  /**
   * Direct GitHub login: connects directly using GitHub API data or credentials.
   * Eliminates the need for external GitHub OAuth app setup or redirect 404s.
   */
  async directGithubLogin(username = 'BhuvanaBhupathi', token?: string): Promise<{ token: string; user: User }> {
    const cleanUser = (username || 'BhuvanaBhupathi').trim();
    let githubProfile: GitHubProfile = {
      id: `gh-${cleanUser}`,
      username: cleanUser,
      displayName: cleanUser,
      emails: [{ value: `${cleanUser}@users.noreply.github.com` }],
      photos: [{ value: `https://github.com/${cleanUser}.png` }],
      accessToken: token ? token.trim() : 'direct-github-access',
    };

    // If personal token provided, verify against GitHub API
    if (token && token.trim()) {
      try {
        const ghRes = await fetch('https://api.github.com/user', {
          headers: {
            Authorization: `Bearer ${token.trim()}`,
            'User-Agent': 'WEday-Collaborative-Workspace',
            Accept: 'application/vnd.github.v3+json',
          },
        });
        if (!ghRes.ok) {
          throw new BadRequestException('Invalid GitHub Personal Access Token');
        }
        const ghUser: any = await ghRes.json();
        githubProfile = {
          id: String(ghUser.id),
          username: ghUser.login || cleanUser,
          displayName: ghUser.name || ghUser.login || cleanUser,
          emails: ghUser.email
            ? [{ value: ghUser.email }]
            : [{ value: `${ghUser.login || cleanUser}@users.noreply.github.com` }],
          photos: ghUser.avatar_url
            ? [{ value: ghUser.avatar_url }]
            : [{ value: `https://github.com/${cleanUser}.png` }],
          accessToken: token.trim(),
        };
      } catch (err: any) {
        if (err instanceof BadRequestException) throw err;
        this.logger.warn(`GitHub token verification failed: ${err.message}`);
      }
    } else {
      // Fetch public profile from GitHub API
      try {
        const ghRes = await fetch(`https://api.github.com/users/${encodeURIComponent(cleanUser)}`, {
          headers: {
            'User-Agent': 'WEday-Collaborative-Workspace',
            Accept: 'application/vnd.github.v3+json',
          },
        });
        if (ghRes.status === 404) {
          throw new BadRequestException(`GitHub account "${cleanUser}" was not found`);
        }
        if (ghRes.ok) {
          const ghUser: any = await ghRes.json();
          githubProfile = {
            id: String(ghUser.id),
            username: ghUser.login || cleanUser,
            displayName: ghUser.name || ghUser.login || cleanUser,
            emails: ghUser.email
              ? [{ value: ghUser.email }]
              : [{ value: `${ghUser.login || cleanUser}@users.noreply.github.com` }],
            photos: ghUser.avatar_url
              ? [{ value: ghUser.avatar_url }]
              : [{ value: `https://github.com/${cleanUser}.png` }],
            accessToken: 'direct-github-access',
          };
        }
      } catch (err: any) {
        if (err instanceof BadRequestException) throw err;
        this.logger.warn(`Public GitHub fetch failed: ${err.message}`);
      }
    }

    return this.handleGithubCallback(githubProfile);
  }

  /**
   * Dev login for local development and testing without GitHub OAuth.
   */
  async devLogin(username = 'developer'): Promise<{ token: string; user: User }> {
    const user = await this.usersService.upsertFromGitHub({
      githubId: `dev-${username}`,
      username,
      displayName: username === 'developer' ? 'WEday Developer' : username,
      email: `${username}@weday.local`,
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`,
      githubToken: 'dev-token-local',
    });

    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
    };

    const token = this.jwtService.sign(payload);
    this.logger.log(`Dev user ${user.username} logged in`);

    return { token, user };
  }

  /**
   * Validates a JWT payload and returns the user.
   * Used by JwtStrategy.
   */
  async validateJwtPayload(payload: JwtPayload): Promise<User | null> {
    return this.usersService.findById(payload.sub);
  }
}

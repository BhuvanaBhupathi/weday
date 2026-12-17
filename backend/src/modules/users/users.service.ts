import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import type { User } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import type { UpdateProfileDto } from './dto/update-profile.dto';
import { encryptToken } from '../../common/utils/token-crypto';

export interface UpsertFromGitHubData {
  githubId: string;
  username: string;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  githubToken: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Upserts a user record from GitHub OAuth data.
   * Creates user if not found, updates if exists.
   * Guarantees that the username matches GitHub username, disambiguating if collided.
   */
  async upsertFromGitHub(data: UpsertFromGitHubData): Promise<User> {
    // 1. Check if user already exists by githubId
    const existingByGithub = await this.prisma.user.findUnique({
      where: { githubId: data.githubId },
    });

    if (existingByGithub) {
      let safeEmail = data.email;
      if (safeEmail && safeEmail !== existingByGithub.email) {
        const emailOwner = await this.prisma.user.findUnique({ where: { email: safeEmail } });
        if (emailOwner && emailOwner.id !== existingByGithub.id) {
          safeEmail = existingByGithub.email;
        }
      }
      let safeUsername = data.username;
      if (safeUsername !== existingByGithub.username) {
        const usernameOwner = await this.prisma.user.findUnique({ where: { username: safeUsername } });
        if (usernameOwner && usernameOwner.id !== existingByGithub.id) {
          safeUsername = existingByGithub.username;
        }
      }

      return this.prisma.user.update({
        where: { id: existingByGithub.id },
        data: {
          username: safeUsername,
          displayName: data.displayName || safeUsername,
          email: safeEmail,
          avatarUrl: data.avatarUrl,
          githubToken: encryptToken(data.githubToken),
        },
      });
    }

    // 2. Check if an account with the same email or username exists (e.g., synthetic gh-/dev- record upgrade)
    const existingByUsername = await this.prisma.user.findUnique({
      where: { username: data.username },
    });
    const existingByEmail = data.email
      ? await this.prisma.user.findUnique({ where: { email: data.email } })
      : null;

    const matchingUser =
      existingByUsername && (existingByUsername.githubId.startsWith('gh-') || existingByUsername.githubId.startsWith('dev-') || !data.githubId.startsWith('dev-'))
        ? existingByUsername
        : existingByEmail && (existingByEmail.githubId.startsWith('gh-') || existingByEmail.githubId.startsWith('dev-'))
        ? existingByEmail
        : null;

    if (matchingUser) {
      let safeEmail = data.email;
      if (safeEmail && safeEmail !== matchingUser.email) {
        const emailOwner = await this.prisma.user.findUnique({ where: { email: safeEmail } });
        if (emailOwner && emailOwner.id !== matchingUser.id) {
          safeEmail = matchingUser.email;
        }
      }

      return this.prisma.user.update({
        where: { id: matchingUser.id },
        data: {
          githubId: data.githubId.startsWith('gh-') ? matchingUser.githubId : data.githubId,
          displayName: data.displayName || matchingUser.displayName,
          email: safeEmail,
          avatarUrl: data.avatarUrl || matchingUser.avatarUrl,
          githubToken: encryptToken(data.githubToken),
        },
      });
    }

    // 3. Disambiguate username/email if they belong to another distinct user
    let finalUsername = data.username;
    if (existingByUsername && existingByUsername.githubId !== data.githubId) {
      finalUsername = `${data.username}-${data.githubId.slice(-4)}`;
    }

    let finalEmail = data.email;
    if (finalEmail && existingByEmail && existingByEmail.githubId !== data.githubId) {
      finalEmail = `${finalUsername}+${data.githubId.slice(-4)}@users.noreply.github.com`;
    }

    return this.prisma.user.create({
      data: {
        githubId: data.githubId,
        username: finalUsername,
        displayName: data.displayName || finalUsername,
        email: finalEmail,
        avatarUrl: data.avatarUrl,
        githubToken: encryptToken(data.githubToken),
      },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { username } });
  }

  async findByGithubId(githubId: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { githubId } });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check username uniqueness if changing
    if (dto.username && dto.username !== user.username) {
      const existing = await this.prisma.user.findUnique({
        where: { username: dto.username },
      });
      if (existing) {
        throw new ConflictException('Username already taken');
      }
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        displayName: dto.displayName,
        bio: dto.bio,
        username: dto.username,
      },
    });
  }

  /**
   * Search users by username or display name (for crew/DM features).
   */
  async searchUsers(query: string, excludeUserId?: string): Promise<User[]> {
    return this.prisma.user.findMany({
      where: {
        AND: [
          excludeUserId ? { id: { not: excludeUserId } } : {},
          {
            OR: [
              { username: { contains: query, mode: 'insensitive' } },
              { displayName: { contains: query, mode: 'insensitive' } },
            ],
          },
        ],
      },
      take: 20,
      orderBy: { username: 'asc' },
    });
  }
}

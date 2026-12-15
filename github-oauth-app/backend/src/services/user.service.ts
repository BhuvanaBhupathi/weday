import { User } from '@prisma/client';
import { prisma } from '../config/database';
import { GitHubUserProfile } from './github.service';

export interface PublicUserDto {
  id: string;
  githubId: string;
  username: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  bio: string | null;
  location: string | null;
  company: string | null;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  following: number;
  githubCreatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toPublicUser(user: User): PublicUserDto {
  return {
    id: user.id,
    githubId: user.githubId,
    username: user.username,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    location: user.location,
    company: user.company,
    profileUrl: user.profileUrl,
    publicRepos: user.publicRepos,
    followers: user.followers,
    following: user.following,
    githubCreatedAt: user.githubCreatedAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export const userService = {
  async upsertFromGitHub(profile: GitHubUserProfile): Promise<User> {
    const githubId = String(profile.id);
    const existingByGithubId = await prisma.user.findUnique({ where: { githubId } });

    const normalizedData = {
      username: profile.login,
      name: profile.name ?? null,
      email: profile.email ?? null,
      avatarUrl: profile.avatar_url ?? null,
      bio: profile.bio ?? null,
      location: profile.location ?? null,
      company: profile.company ?? null,
      profileUrl: profile.html_url,
      publicRepos: profile.public_repos ?? 0,
      followers: profile.followers ?? 0,
      following: profile.following ?? 0,
      githubCreatedAt: profile.created_at ? new Date(profile.created_at) : null,
    };

    if (existingByGithubId) {
      let safeEmail = normalizedData.email;
      if (safeEmail && safeEmail !== existingByGithubId.email) {
        const emailTaken = await prisma.user.findUnique({ where: { email: safeEmail } });
        if (emailTaken && emailTaken.id !== existingByGithubId.id) {
          safeEmail = existingByGithubId.email;
        }
      }

      let safeUsername = normalizedData.username;
      if (safeUsername !== existingByGithubId.username) {
        const usernameTaken = await prisma.user.findUnique({ where: { username: safeUsername } });
        if (usernameTaken && usernameTaken.id !== existingByGithubId.id) {
          safeUsername = existingByGithubId.username;
        }
      }

      return prisma.user.update({
        where: { id: existingByGithubId.id },
        data: {
          ...normalizedData,
          username: safeUsername,
          email: safeEmail,
        },
      });
    }

    // Handle duplicate username or email safely
    let finalUsername = normalizedData.username;
    const usernameCollision = await prisma.user.findUnique({ where: { username: finalUsername } });
    if (usernameCollision) {
      finalUsername = `${normalizedData.username}-${githubId.slice(-4)}`;
    }

    let finalEmail = normalizedData.email;
    if (finalEmail) {
      const emailCollision = await prisma.user.findUnique({ where: { email: finalEmail } });
      if (emailCollision) {
        finalEmail = null;
      }
    }

    return prisma.user.create({
      data: {
        githubId,
        ...normalizedData,
        username: finalUsername,
        email: finalEmail,
      },
    });
  },

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  },

  async findByGithubId(githubId: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { githubId } });
  },
};

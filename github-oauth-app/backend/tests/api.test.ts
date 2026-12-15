import { beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import session from 'express-session';
import rateLimit from 'express-rate-limit';
import request from 'supertest';
import axios, { AxiosError } from 'axios';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';

const mockUser = {
  id: 'user_1',
  githubId: '10042',
  username: 'octocat',
  name: 'The Octocat',
  email: 'octocat@github.com',
  avatarUrl: 'https://avatars.githubusercontent.com/u/10042',
  bio: 'GitHub mascot',
  location: 'San Francisco',
  company: 'GitHub',
  profileUrl: 'https://github.com/octocat',
  publicRepos: 3,
  followers: 100,
  following: 5,
  githubCreatedAt: new Date('2011-01-25T18:44:36Z'),
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

const mockRepos = [
  {
    id: 1,
    name: 'alpha-ts',
    full_name: 'octocat/alpha-ts',
    description: 'TypeScript auth framework',
    language: 'TypeScript',
    stargazers_count: 42,
    forks_count: 5,
    visibility: 'public',
    private: false,
    updated_at: '2026-12-10T10:00:00Z',
    html_url: 'https://github.com/octocat/alpha-ts',
    default_branch: 'main',
  },
  {
    id: 2,
    name: 'beta-py',
    full_name: 'octocat/beta-py',
    description: 'Python utility toolkit',
    language: 'Python',
    stargazers_count: 15,
    forks_count: 2,
    visibility: 'private',
    private: true,
    updated_at: '2026-12-08T10:00:00Z',
    html_url: 'https://github.com/octocat/beta-py',
    default_branch: 'main',
  },
];

describe('Protected API & Repository Endpoints', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(mockUser as never);
    vi.spyOn(prisma.user, 'update').mockResolvedValue(mockUser as never);
  });

  async function createAuthenticatedAgent() {
    const app = createApp({ sessionStore: new session.MemoryStore() });
    const agent = request.agent(app);

    vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { access_token: 'gho_test_token' },
    } as never);
    vi.spyOn(axios, 'get').mockResolvedValueOnce({
      data: {
        id: 10042,
        login: 'octocat',
        name: 'The Octocat',
        email: 'octocat@github.com',
        avatar_url: 'https://avatars.githubusercontent.com/u/10042',
        bio: 'GitHub mascot',
        location: 'San Francisco',
        company: 'GitHub',
        html_url: 'https://github.com/octocat',
        public_repos: 3,
        followers: 100,
        following: 5,
        created_at: '2011-01-25T18:44:36Z',
      },
    } as never);

    const initRes = await agent.get('/auth/github');
    const state = new URL(initRes.headers.location).searchParams.get('state');
    await agent.get(`/auth/github/callback?code=valid_code&state=${state}`);
    return agent;
  }

  it('rejects unauthenticated requests to protected endpoints', async () => {
    const app = createApp({ sessionStore: new session.MemoryStore() });
    const me = await request(app).get('/auth/me');
    const profile = await request(app).get('/api/profile');
    const repos = await request(app).get('/api/repos');

    expect(me.status).toBe(401);
    expect(profile.status).toBe(401);
    expect(repos.status).toBe(401);
  });

  it('returns filtered and paginated repositories for authenticated user', async () => {
    const agent = await createAuthenticatedAgent();
    vi.spyOn(axios, 'get').mockResolvedValueOnce({ data: mockRepos } as never);

    const res = await agent.get('/api/repos?language=TypeScript&sort=stars&page=1&perPage=10');

    expect(res.status).toBe(200);
    expect(res.body.repositories).toHaveLength(1);
    expect(res.body.repositories[0].name).toBe('alpha-ts');
    expect(res.body.languages).toEqual(['Python', 'TypeScript']);
    expect(res.body.stats.totalRepos).toBe(2);
    expect(res.body.stats.privateCount).toBe(1);
  });

  it('rejects invalid query parameters with 400 validation error', async () => {
    const agent = await createAuthenticatedAgent();
    const res = await agent.get('/api/repos?page=0&sort=invalid_sort');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('maps GitHub 403 rate-limit responses to 429', async () => {
    const agent = await createAuthenticatedAgent();
    const err = new AxiosError('Rate limited');
    err.response = {
      status: 403,
      data: { message: 'API rate limit exceeded' },
      headers: { 'x-ratelimit-remaining': '0' },
      statusText: 'Forbidden',
      config: {} as never,
    };
    vi.spyOn(axios, 'get').mockRejectedValueOnce(err);

    const res = await agent.get('/api/repos');
    expect(res.status).toBe(429);
    expect(res.body.error).toBe('GITHUB_RATE_LIMITED');
  });

  it('enforces express-rate-limit middleware on endpoints', async () => {
    const limitedApp = express();
    limitedApp.use(
      '/limited',
      rateLimit({ windowMs: 60_000, max: 2, message: { error: 'RATE_LIMITED' } }),
      (_req, res) => res.json({ ok: true }),
    );

    expect((await request(limitedApp).get('/limited')).status).toBe(200);
    expect((await request(limitedApp).get('/limited')).status).toBe(200);
    const third = await request(limitedApp).get('/limited');
    expect(third.status).toBe(429);
    expect(third.body.error).toBe('RATE_LIMITED');
  });
});

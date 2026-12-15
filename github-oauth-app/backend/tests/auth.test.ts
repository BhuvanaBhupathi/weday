import { beforeEach, describe, expect, it, vi } from 'vitest';
import session from 'express-session';
import request from 'supertest';
import axios from 'axios';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';

const mockUserRecord = {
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
  publicRepos: 8,
  followers: 1200,
  following: 10,
  githubCreatedAt: new Date('2011-01-25T18:44:36Z'),
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('GitHub OAuth 2.0 Authentication Flow', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(prisma, '$queryRaw').mockResolvedValue([{ '?column?': 1 }] as never);
    vi.spyOn(prisma.user, 'findUnique').mockImplementation((async ({ where }: { where: { id?: string; githubId?: string } }) => {
      if (where.id === mockUserRecord.id || where.githubId === mockUserRecord.githubId) {
        return mockUserRecord;
      }
      return null;
    }) as never);
    vi.spyOn(prisma.user, 'create').mockResolvedValue(mockUserRecord as never);
    vi.spyOn(prisma.user, 'update').mockResolvedValue(mockUserRecord as never);
  });

  function makeTestApp() {
    return createApp({ sessionStore: new session.MemoryStore() });
  }

  it('initiates OAuth login with cryptographic state and redirects to GitHub', async () => {
    const app = makeTestApp();
    const res = await request(app).get('/auth/github');

    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('https://github.com/login/oauth/authorize?');
    expect(res.headers.location).toContain('client_id=test_client_id_12345');
    expect(res.headers.location).toContain('state=');
    expect(res.headers['set-cookie']?.join(';')).toContain('gh_oauth_sid=');
  });

  it('rejects callback when user cancels GitHub authorization (access_denied)', async () => {
    const app = makeTestApp();
    const res = await request(app).get('/auth/github/callback?error=access_denied');

    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('/auth/error?reason=access_denied');
  });

  it('rejects callback when OAuth state is missing or mismatches session state', async () => {
    const app = makeTestApp();
    const agent = request.agent(app);

    await agent.get('/auth/github');
    const res = await agent.get('/auth/github/callback?code=valid_code&state=tampered_state');

    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('/auth/error?reason=invalid_state');
  });

  it('rejects callback when authorization code is missing', async () => {
    const app = makeTestApp();
    const agent = request.agent(app);

    const initRes = await agent.get('/auth/github');
    const state = new URL(initRes.headers.location).searchParams.get('state');

    const cbRes = await agent.get(`/auth/github/callback?state=${state}`);
    expect(cbRes.status).toBe(302);
    expect(cbRes.headers.location).toContain('/auth/error?reason=missing_code');
  });

  it('redirects to auth error when GitHub token exchange fails', async () => {
    const app = makeTestApp();
    const agent = request.agent(app);

    vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { error: 'bad_verification_code', error_description: 'The code passed is incorrect.' },
    } as never);

    const initRes = await agent.get('/auth/github');
    const state = new URL(initRes.headers.location).searchParams.get('state');
    const cbRes = await agent.get(`/auth/github/callback?code=bad_code&state=${state}`);

    expect(cbRes.status).toBe(302);
    expect(cbRes.headers.location).toContain('/auth/error?reason=oauth_token_exchange_failed');
  });

  it('completes OAuth callback, regenerates session, persists auth across /auth/me, and logs out securely', async () => {
    const app = makeTestApp();
    const agent = request.agent(app);

    vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { access_token: 'gho_mocked_access_token_xyz' },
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
        public_repos: 8,
        followers: 1200,
        following: 10,
        created_at: '2011-01-25T18:44:36Z',
      },
    } as never);

    const initRes = await agent.get('/auth/github');
    const initCookie = initRes.headers['set-cookie']?.join(';') || '';
    const state = new URL(initRes.headers.location).searchParams.get('state');

    const cbRes = await agent.get(`/auth/github/callback?code=good_code&state=${state}`);
    expect(cbRes.status).toBe(302);
    expect(cbRes.headers.location).toBe('http://localhost:5173/auth/callback');

    const regeneratedCookie = cbRes.headers['set-cookie']?.join(';') || '';
    expect(regeneratedCookie).not.toBe(initCookie);

    const meRes = await agent.get('/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.authenticated).toBe(true);
    expect(meRes.body.user.username).toBe('octocat');
    expect(meRes.body.user).not.toHaveProperty('githubAccessToken');
    expect(typeof meRes.body.csrfToken).toBe('string');

    // Logout without CSRF must fail
    const badLogout = await agent.post('/auth/logout');
    expect(badLogout.status).toBe(403);

    // Logout with valid CSRF destroys session
    const logoutRes = await agent
      .post('/auth/logout')
      .set('X-CSRF-Token', meRes.body.csrfToken);
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);

    const meAfterLogout = await agent.get('/auth/me');
    expect(meAfterLogout.status).toBe(401);
  });
});

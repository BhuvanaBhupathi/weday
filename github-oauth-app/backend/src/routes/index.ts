import { Router } from 'express';
import { checkDatabaseHealth } from '../config/database';
import { isGithubOAuthConfigured } from '../config/env';
import { apiRateLimiter } from '../middleware/security.middleware';
import { authRouter } from './auth.routes';
import { profileRouter } from './profile.routes';
import { repoRouter } from './repo.routes';

export function buildRootRouter(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      name: 'GitPulse GitHub OAuth 2.0 API',
      status: 'online',
      oauthConfigured: isGithubOAuthConfigured(),
      endpoints: {
        health: '/health',
        githubLogin: '/auth/github',
        githubCallback: '/auth/github/callback',
        currentUser: '/auth/me',
        logout: '/auth/logout',
        profile: '/api/profile',
        repositories: '/api/repos',
      },
    });
  });

  router.get('/health', async (_req, res) => {
    const dbOk = await checkDatabaseHealth();
    res.status(dbOk ? 200 : 503).json({
      status: dbOk ? 'healthy' : 'degraded',
      database: dbOk ? 'connected' : 'disconnected',
      oauthConfigured: isGithubOAuthConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  router.use('/auth', authRouter);
  router.use('/api/profile', apiRateLimiter, profileRouter);
  router.use('/api/repos', apiRateLimiter, repoRouter);

  return router;
}

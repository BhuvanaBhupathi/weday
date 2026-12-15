import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env, isGithubOAuthConfigured } from './config/env';
import { logger } from './utils/logger';

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();
  } catch (err) {
    logger.error('Failed to connect to PostgreSQL database at startup', {
      message: err instanceof Error ? err.message : 'Unknown error',
    });
    process.exit(1);
  }

  if (!isGithubOAuthConfigured()) {
    logger.warn(
      'GitHub OAuth credentials use placeholder values. Configure GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in backend/.env to enable live GitHub OAuth sign-in.',
    );
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`GitPulse backend listening on http://localhost:${env.PORT}`, {
      env: env.NODE_ENV,
      frontendUrl: env.FRONTEND_URL,
    });
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`Received ${signal}, shutting down gracefully`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap();

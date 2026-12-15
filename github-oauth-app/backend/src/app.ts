import express, { Express } from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import cookieParser from 'cookie-parser';
import { createSessionPool } from './config/database';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { corsMiddleware, helmetMiddleware } from './middleware/security.middleware';
import { buildRootRouter } from './routes';

export interface CreateAppOptions {
  sessionStore?: session.Store;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  // Trust reverse proxy in production so secure cookies and rate-limiting IPs work accurately
  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(express.json({ limit: '64kb' }));
  app.use(express.urlencoded({ extended: false, limit: '64kb' }));
  app.use(cookieParser());

  let store = options.sessionStore;
  if (!store) {
    const PgSessionStore = connectPgSimple(session);
    store = new PgSessionStore({
      pool: createSessionPool(),
      tableName: 'session',
      createTableIfMissing: false,
    });
  }

  app.use(
    session({
      name: env.COOKIE_NAME,
      secret: env.SESSION_SECRET,
      store,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      cookie: {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: '/',
      },
    }),
  );

  app.use(buildRootRouter());
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

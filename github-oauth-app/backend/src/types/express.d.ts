import 'express-session';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    githubId?: string;
    githubAccessToken?: string;
    oauthState?: string;
    oauthStateExpiresAt?: number;
    csrfToken?: string;
    authenticatedAt?: string;
  }
}

declare module 'express-serve-static-core' {
  interface Request {
    validatedQuery?: unknown;
  }
}

import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../utils/errors';

/**
 * Ensures the incoming request has a valid authenticated user session
 * with a server-side GitHub access token.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.session || !req.session.userId || !req.session.githubAccessToken) {
    next(new UnauthorizedError('Your session has expired or you are not signed in.', 'SESSION_REQUIRED'));
    return;
  }
  next();
}

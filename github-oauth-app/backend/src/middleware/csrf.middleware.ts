import { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../utils/errors';
import { generateSecureToken, timingSafeEqualStrings } from '../utils/crypto';

/**
 * Ensures every session has a CSRF secret token stored server-side.
 */
export function ensureCsrfToken(req: Request): string {
  if (!req.session.csrfToken) {
    req.session.csrfToken = generateSecureToken(24);
  }
  return req.session.csrfToken;
}

/**
 * Validates the X-CSRF-Token header against the session's CSRF token
 * on state-changing requests (POST, PUT, PATCH, DELETE).
 */
export function requireCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    next();
    return;
  }

  const sessionToken = req.session?.csrfToken;
  const headerToken = req.get('x-csrf-token');

  if (!sessionToken || !headerToken || !timingSafeEqualStrings(sessionToken, headerToken)) {
    next(new ForbiddenError('Invalid or missing CSRF token.', 'INVALID_CSRF_TOKEN'));
    return;
  }

  next();
}

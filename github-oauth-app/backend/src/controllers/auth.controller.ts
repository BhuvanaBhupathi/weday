import { NextFunction, Request, Response } from 'express';
import { env, isGithubOAuthConfigured } from '../config/env';
import { ensureCsrfToken } from '../middleware/csrf.middleware';
import { githubService } from '../services/github.service';
import { toPublicUser, userService } from '../services/user.service';
import { generateSecureToken, timingSafeEqualStrings } from '../utils/crypto';
import { AppError, UnauthorizedError } from '../utils/errors';
import { logger } from '../utils/logger';

function redirectWithError(res: Response, reason: string, message: string): void {
  const params = new URLSearchParams({ reason, message });
  res.redirect(`${env.FRONTEND_URL}/auth/error?${params.toString()}`);
}

export const authController = {
  /**
   * GET /auth/csrf-token
   * Issues and returns a session-bound CSRF token.
   */
  getCsrfToken(req: Request, res: Response, next: NextFunction): void {
    const token = ensureCsrfToken(req);
    req.session.save((err) => {
      if (err) {
        next(err);
        return;
      }
      res.json({ csrfToken: token });
    });
  },

  /**
   * GET /auth/github
   * Generates cryptographic state, persists in session, redirects to GitHub OAuth.
   */
  initiateGithubAuth(req: Request, res: Response, next: NextFunction): void {
    if (!isGithubOAuthConfigured()) {
      redirectWithError(
        res,
        'oauth_not_configured',
        'GitHub OAuth Client ID and Client Secret are not configured on the server.',
      );
      return;
    }

    const state = generateSecureToken(32);
    req.session.oauthState = state;
    req.session.oauthStateExpiresAt = Date.now() + 10 * 60 * 1000;

    req.session.save((err) => {
      if (err) {
        next(err);
        return;
      }
      const authorizeUrl = githubService.buildAuthorizationUrl(state);
      res.redirect(authorizeUrl);
    });
  },

  /**
   * GET /auth/github/callback
   * Validates OAuth state, exchanges code, fetches profile, upserts user, regenerates session.
   */
  async githubCallback(req: Request, res: Response): Promise<void> {
    const { code, state, error, error_description: errorDescription } = req.query as Record<
      string,
      string | undefined
    >;

    if (error) {
      const reason = error === 'access_denied' ? 'access_denied' : 'oauth_provider_error';
      const msg =
        errorDescription ||
        (error === 'access_denied'
          ? 'GitHub authorization was cancelled.'
          : `GitHub returned an error: ${error}`);
      redirectWithError(res, reason, msg);
      return;
    }

    const expectedState = req.session.oauthState;
    const stateExpiresAt = req.session.oauthStateExpiresAt;

    // Clear state immediately to ensure single-use semantics
    delete req.session.oauthState;
    delete req.session.oauthStateExpiresAt;

    if (!state || !expectedState || !timingSafeEqualStrings(state, expectedState)) {
      logger.warn('OAuth callback rejected due to invalid or missing state parameter');
      redirectWithError(
        res,
        'invalid_state',
        'Invalid or expired OAuth state parameter. Possible CSRF attempt or expired login flow.',
      );
      return;
    }

    if (!stateExpiresAt || Date.now() > stateExpiresAt) {
      redirectWithError(
        res,
        'state_expired',
        'Your authorization request expired before completion. Please sign in again.',
      );
      return;
    }

    if (!code) {
      redirectWithError(
        res,
        'missing_code',
        'Authorization code was missing from the GitHub callback.',
      );
      return;
    }

    try {
      const accessToken = await githubService.exchangeCodeForToken(code);
      const githubProfile = await githubService.fetchAuthenticatedProfile(accessToken);
      const user = await userService.upsertFromGitHub(githubProfile);

      // Regenerate session ID upon privilege elevation to prevent session fixation
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((regenErr) => {
          if (regenErr) {
            reject(regenErr);
            return;
          }
          req.session.userId = user.id;
          req.session.githubId = user.githubId;
          req.session.githubAccessToken = accessToken;
          req.session.csrfToken = generateSecureToken(24);
          req.session.authenticatedAt = new Date().toISOString();
          req.session.save((saveErr) => {
            if (saveErr) {
              reject(saveErr);
              return;
            }
            resolve();
          });
        });
      });

      logger.info('GitHub OAuth authentication succeeded', { userId: user.id, username: user.username });
      res.redirect(`${env.FRONTEND_URL}/auth/callback`);
    } catch (err) {
      const appErr = err instanceof AppError ? err : null;
      logger.error('GitHub OAuth callback processing failed', {
        code: appErr?.code || 'OAUTH_FAILED',
        message: err instanceof Error ? err.message : 'Unknown error',
      });
      redirectWithError(
        res,
        appErr?.code?.toLowerCase() || 'oauth_failed',
        appErr?.message || 'Unable to complete GitHub authentication. Please try again.',
      );
    }
  },

  /**
   * GET /auth/me
   * Returns currently authenticated user profile and CSRF token.
   */
  async getCurrentUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.session?.userId) {
        throw new UnauthorizedError('Not authenticated', 'UNAUTHENTICATED');
      }

      const user = await userService.findById(req.session.userId);
      if (!user) {
        req.session.destroy(() => undefined);
        throw new UnauthorizedError('User session is no longer valid.', 'INVALID_SESSION');
      }

      const csrfToken = ensureCsrfToken(req);
      res.json({
        authenticated: true,
        user: toPublicUser(user),
        csrfToken,
        session: {
          authenticatedAt: req.session.authenticatedAt || null,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /auth/logout
   * Destroys server-side session and clears HTTP-only session cookie.
   */
  logout(req: Request, res: Response, next: NextFunction): void {
    const userId = req.session?.userId;
    req.session.destroy((err) => {
      if (err) {
        next(err);
        return;
      }

      res.clearCookie(env.COOKIE_NAME, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });

      logger.info('User logged out cleanly', { userId });
      res.json({ success: true, message: 'Signed out successfully' });
    });
  },
};

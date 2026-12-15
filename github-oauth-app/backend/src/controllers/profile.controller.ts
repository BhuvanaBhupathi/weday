import { NextFunction, Request, Response } from 'express';
import { githubService } from '../services/github.service';
import { toPublicUser, userService } from '../services/user.service';
import { UnauthorizedError } from '../utils/errors';

export const profileController = {
  /**
   * GET /api/profile
   * Returns fresh authenticated user profile (refreshing from GitHub if requested).
   */
  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.session.userId!;
      const accessToken = req.session.githubAccessToken!;
      const refresh = req.query.refresh === 'true';

      if (refresh) {
        const freshProfile = await githubService.fetchAuthenticatedProfile(accessToken);
        const updatedUser = await userService.upsertFromGitHub(freshProfile);
        res.json({ user: toPublicUser(updatedUser), refreshed: true });
        return;
      }

      const user = await userService.findById(userId);
      if (!user) {
        throw new UnauthorizedError('Authenticated user record not found.', 'USER_NOT_FOUND');
      }

      res.json({ user: toPublicUser(user), refreshed: false });
    } catch (err) {
      next(err);
    }
  },
};

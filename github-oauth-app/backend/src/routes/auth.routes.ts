import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { requireCsrf } from '../middleware/csrf.middleware';
import { authRateLimiter } from '../middleware/security.middleware';

export const authRouter = Router();

authRouter.get('/csrf-token', authController.getCsrfToken);
authRouter.get('/github', authRateLimiter, authController.initiateGithubAuth);
authRouter.get('/github/callback', authRateLimiter, authController.githubCallback);
authRouter.get('/me', authController.getCurrentUser);
authRouter.post('/logout', requireCsrf, authController.logout);

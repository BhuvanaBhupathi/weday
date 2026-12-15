import { Router } from 'express';
import { profileController } from '../controllers/profile.controller';
import { requireAuth } from '../middleware/auth.middleware';

export const profileRouter = Router();

profileRouter.get('/', requireAuth, profileController.getProfile);

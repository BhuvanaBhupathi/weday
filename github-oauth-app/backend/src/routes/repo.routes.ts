import { Router } from 'express';
import { listReposQuerySchema, repoController } from '../controllers/repo.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validateQuery } from '../middleware/validate.middleware';

export const repoRouter = Router();

repoRouter.get('/', requireAuth, validateQuery(listReposQuerySchema), repoController.listRepositories);

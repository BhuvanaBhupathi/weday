import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { githubService } from '../services/github.service';

export const listReposQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  language: z.string().trim().max(50).optional(),
  sort: z.enum(['updated', 'stars', 'name']).default('updated'),
  page: z.coerce.number().int().min(1).max(100).default(1),
  perPage: z.coerce.number().int().min(1).max(50).default(10),
});

export type ListReposQuery = z.infer<typeof listReposQuerySchema>;

export const repoController = {
  /**
   * GET /api/repos
   * Returns authenticated user's GitHub repositories with filtering, sorting, and pagination.
   */
  async listRepositories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const accessToken = req.session.githubAccessToken!;
      const query = req.validatedQuery as ListReposQuery;

      const data = await githubService.fetchUserRepositories(accessToken, {
        search: query.search,
        language: query.language,
        sort: query.sort,
        page: query.page,
        perPage: query.perPage,
      });

      res.json(data);
    } catch (err) {
      next(err);
    }
  },
};

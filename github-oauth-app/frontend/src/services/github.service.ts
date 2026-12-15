import { apiClient } from './api';
import { PublicUser, RepositoriesResponse } from '../types';

export interface RepoQueryParams {
  search?: string;
  language?: string;
  sort?: 'updated' | 'stars' | 'name';
  page?: number;
  perPage?: number;
}

export const githubService = {
  async getProfile(refresh = false): Promise<{ user: PublicUser; refreshed: boolean }> {
    const res = await apiClient.get<{ user: PublicUser; refreshed: boolean }>('/api/profile', {
      params: refresh ? { refresh: 'true' } : undefined,
    });
    return res.data;
  },

  async getRepositories(params: RepoQueryParams = {}): Promise<RepositoriesResponse> {
    const res = await apiClient.get<RepositoriesResponse>('/api/repos', {
      params: {
        search: params.search || undefined,
        language: params.language && params.language !== 'all' ? params.language : undefined,
        sort: params.sort || 'updated',
        page: params.page || 1,
        perPage: params.perPage || 10,
      },
    });
    return res.data;
  },
};

import axios, { AxiosError } from 'axios';
import { env } from '../config/env';
import {
  BadRequestError,
  ExternalServiceError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../utils/errors';

export interface GitHubUserProfile {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  company: string | null;
  html_url: string;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

export interface GitHubEmailEntry {
  email: string;
  primary: boolean;
  verified: boolean;
  visibility: string | null;
}

export interface GitHubRepositoryDto {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  visibility: string;
  isPrivate: boolean;
  updatedAt: string;
  url: string;
  defaultBranch: string;
}

export interface RepoFilterParams {
  search?: string;
  language?: string;
  sort?: 'updated' | 'stars' | 'name';
  page: number;
  perPage: number;
}

const GITHUB_TIMEOUT_MS = 10_000;

function mapGitHubAxiosError(err: unknown): never {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<{ message?: string; error_description?: string }>;
    if (axiosErr.code === 'ECONNABORTED' || axiosErr.code === 'ETIMEDOUT') {
      throw new ExternalServiceError(
        'Request to GitHub timed out. Please try again.',
        504,
        'GITHUB_TIMEOUT',
      );
    }

    const status = axiosErr.response?.status;
    const apiMessage = axiosErr.response?.data?.message || axiosErr.response?.data?.error_description;

    if (status === 401) {
      throw new UnauthorizedError(
        'GitHub access token is invalid or expired. Please sign in again.',
        'GITHUB_TOKEN_EXPIRED',
      );
    }

    if (status === 403 && axiosErr.response?.headers?.['x-ratelimit-remaining'] === '0') {
      throw new TooManyRequestsError(
        'GitHub API rate limit exceeded. Please retry after the reset window.',
        'GITHUB_RATE_LIMITED',
      );
    }

    if (status === 403) {
      throw new ExternalServiceError(
        apiMessage || 'GitHub rejected the request due to permissions or rate limiting.',
        403,
        'GITHUB_FORBIDDEN',
      );
    }

    if (status && status >= 500) {
      throw new ExternalServiceError(
        'GitHub service is temporarily unavailable.',
        502,
        'GITHUB_UNAVAILABLE',
      );
    }

    throw new ExternalServiceError(
      apiMessage || 'Failed to communicate with GitHub API.',
      status || 502,
      'GITHUB_API_ERROR',
    );
  }

  throw new ExternalServiceError('Unexpected error communicating with GitHub API.', 502);
}

export const githubService = {
  buildAuthorizationUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      redirect_uri: env.GITHUB_CALLBACK_URL,
      scope: env.GITHUB_OAUTH_SCOPE,
      state,
      allow_signup: 'true',
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  },

  async exchangeCodeForToken(code: string): Promise<string> {
    try {
      const response = await axios.post<{
        access_token?: string;
        error?: string;
        error_description?: string;
      }>(
        'https://github.com/login/oauth/access_token',
        {
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: env.GITHUB_CALLBACK_URL,
        },
        {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          timeout: GITHUB_TIMEOUT_MS,
        },
      );

      if (response.data.error || !response.data.access_token) {
        throw new BadRequestError(
          response.data.error_description ||
            response.data.error ||
            'Failed to exchange authorization code for GitHub access token.',
          'OAUTH_TOKEN_EXCHANGE_FAILED',
        );
      }

      return response.data.access_token;
    } catch (err) {
      if (err instanceof BadRequestError) throw err;
      mapGitHubAxiosError(err);
    }
  },

  async fetchAuthenticatedProfile(accessToken: string): Promise<GitHubUserProfile> {
    try {
      const userResponse = await axios.get<GitHubUserProfile>('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        timeout: GITHUB_TIMEOUT_MS,
      });

      const profile = { ...userResponse.data };

      // Fetch primary verified email if /user omitted email (common when user sets email private)
      if (!profile.email) {
        try {
          const emailResponse = await axios.get<GitHubEmailEntry[]>(
            'https://api.github.com/user/emails',
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2022-11-28',
              },
              timeout: GITHUB_TIMEOUT_MS,
            },
          );
          if (Array.isArray(emailResponse.data)) {
            const preferred =
              emailResponse.data.find((e) => e.primary && e.verified) ||
              emailResponse.data.find((e) => e.verified) ||
              emailResponse.data[0];
            if (preferred?.email) {
              profile.email = preferred.email;
            }
          }
        } catch {
          // Email scope might not be granted or email unavailable; leave null gracefully
        }
      }

      return profile;
    } catch (err) {
      mapGitHubAxiosError(err);
    }
  },

  async fetchUserRepositories(
    accessToken: string,
    filters: RepoFilterParams,
  ): Promise<{
    repositories: GitHubRepositoryDto[];
    languages: string[];
    pagination: { page: number; perPage: number; total: number; totalPages: number };
    stats: { totalRepos: number; totalStars: number; totalForks: number; publicCount: number; privateCount: number };
  }> {
    try {
      const response = await axios.get<
        Array<{
          id: number;
          name: string;
          full_name: string;
          description: string | null;
          language: string | null;
          stargazers_count: number;
          forks_count: number;
          visibility?: string;
          private: boolean;
          updated_at: string;
          html_url: string;
          default_branch: string;
        }>
      >('https://api.github.com/user/repos', {
        params: {
          sort: 'updated',
          direction: 'desc',
          per_page: 100,
          affiliation: 'owner,collaborator,organization_member',
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        timeout: GITHUB_TIMEOUT_MS,
      });

      const allRepos: GitHubRepositoryDto[] = response.data.map((r) => ({
        id: r.id,
        name: r.name,
        fullName: r.full_name,
        description: r.description ?? null,
        language: r.language ?? null,
        stars: r.stargazers_count ?? 0,
        forks: r.forks_count ?? 0,
        visibility: r.visibility ?? (r.private ? 'private' : 'public'),
        isPrivate: Boolean(r.private),
        updatedAt: r.updated_at,
        url: r.html_url,
        defaultBranch: r.default_branch ?? 'main',
      }));

      const languages = Array.from(
        new Set(allRepos.map((r) => r.language).filter((lang): lang is string => Boolean(lang))),
      ).sort((a, b) => a.localeCompare(b));

      const stats = {
        totalRepos: allRepos.length,
        totalStars: allRepos.reduce((sum, r) => sum + r.stars, 0),
        totalForks: allRepos.reduce((sum, r) => sum + r.forks, 0),
        publicCount: allRepos.filter((r) => !r.isPrivate).length,
        privateCount: allRepos.filter((r) => r.isPrivate).length,
      };

      let filtered = allRepos;

      if (filters.search) {
        const q = filters.search.toLowerCase();
        filtered = filtered.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            (r.description && r.description.toLowerCase().includes(q)),
        );
      }

      if (filters.language && filters.language !== 'all') {
        filtered = filtered.filter(
          (r) => (r.language || '').toLowerCase() === filters.language!.toLowerCase(),
        );
      }

      if (filters.sort === 'stars') {
        filtered = [...filtered].sort((a, b) => b.stars - a.stars);
      } else if (filters.sort === 'name') {
        filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
      } else {
        filtered = [...filtered].sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        );
      }

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / filters.perPage));
      const safePage = Math.min(filters.page, totalPages);
      const start = (safePage - 1) * filters.perPage;
      const paginated = filtered.slice(start, start + filters.perPage);

      return {
        repositories: paginated,
        languages,
        pagination: {
          page: safePage,
          perPage: filters.perPage,
          total,
          totalPages,
        },
        stats,
      };
    } catch (err) {
      mapGitHubAxiosError(err);
    }
  },
};

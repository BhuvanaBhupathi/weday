import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RepositoriesPage } from '../pages/RepositoriesPage';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { authService } from '../services/auth.service';
import { githubService } from '../services/github.service';

describe('RepositoriesPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, 'getCurrentUser').mockResolvedValue({
      authenticated: true,
      user: {
        id: 'u1',
        githubId: '10042',
        username: 'octocat',
        name: 'The Octocat',
        email: null,
        avatarUrl: null,
        bio: null,
        location: null,
        company: null,
        profileUrl: 'https://github.com/octocat',
        publicRepos: 0,
        followers: 0,
        following: 0,
        githubCreatedAt: null,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
      csrfToken: 'csrf',
      session: { authenticatedAt: null },
    });
  });

  it('renders empty state when user has no matching repositories', async () => {
    vi.spyOn(githubService, 'getRepositories').mockResolvedValueOnce({
      repositories: [],
      languages: [],
      pagination: { page: 1, perPage: 8, total: 0, totalPages: 1 },
      stats: { totalRepos: 0, totalStars: 0, totalForks: 0, publicCount: 0, privateCount: 0 },
    });

    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter>
              <RepositoriesPage />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/No matching repositories/i)).toBeInTheDocument();
    });
  });

  it('renders error banner when GitHub API fails', async () => {
    vi.spyOn(githubService, 'getRepositories').mockRejectedValueOnce(
      new Error('GitHub API rate limit exceeded'),
    );

    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter>
              <RepositoriesPage />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/GitHub API rate limit exceeded/i)).toBeInTheDocument();
    });
  });
});

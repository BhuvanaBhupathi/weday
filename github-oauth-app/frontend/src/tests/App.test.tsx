import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { authService } from '../services/auth.service';
import { githubService } from '../services/github.service';

const mockUser = {
  id: 'u1',
  githubId: '10042',
  username: 'octocat',
  name: 'The Octocat',
  email: 'octocat@github.com',
  avatarUrl: null,
  bio: 'Developer',
  location: 'San Francisco',
  company: 'GitHub',
  profileUrl: 'https://github.com/octocat',
  publicRepos: 5,
  followers: 120,
  following: 10,
  githubCreatedAt: '2011-01-25T18:44:36Z',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

function renderWithRoute(initialRoute: string) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialRoute]}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('GitPulse Frontend Routing & Auth Flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders LandingPage with Login with GitHub button when unauthenticated', async () => {
    vi.spyOn(authService, 'getCurrentUser').mockRejectedValueOnce(new Error('401'));
    renderWithRoute('/');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Login with GitHub/i })).toBeInTheDocument();
    });
  });

  it('renders loading skeleton while session check is pending on protected route', async () => {
    vi.spyOn(authService, 'getCurrentUser').mockReturnValue(new Promise(() => undefined));
    renderWithRoute('/dashboard');

    expect(screen.getByLabelText(/Loading workspace/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users accessing protected routes to /unauthorized', async () => {
    vi.spyOn(authService, 'getCurrentUser').mockRejectedValueOnce(new Error('401'));
    renderWithRoute('/dashboard');

    await waitFor(() => {
      expect(screen.getByText(/Authentication Required/i)).toBeInTheDocument();
    });
  });

  it('renders Dashboard for authenticated user and executes logout', async () => {
    vi.spyOn(authService, 'getCurrentUser').mockResolvedValueOnce({
      authenticated: true,
      user: mockUser,
      csrfToken: 'csrf_123',
      session: { authenticatedAt: '2026-12-15T10:00:00Z' },
    });
    vi.spyOn(githubService, 'getRepositories').mockResolvedValueOnce({
      repositories: [
        {
          id: 101,
          name: 'oauth-demo',
          fullName: 'octocat/oauth-demo',
          description: 'OAuth 2.0 demo',
          language: 'TypeScript',
          stars: 12,
          forks: 3,
          visibility: 'public',
          isPrivate: false,
          updatedAt: '2026-12-12T10:00:00Z',
          url: 'https://github.com/octocat/oauth-demo',
          defaultBranch: 'main',
        },
      ],
      languages: ['TypeScript'],
      pagination: { page: 1, perPage: 6, total: 1, totalPages: 1 },
      stats: { totalRepos: 1, totalStars: 12, totalForks: 3, publicCount: 1, privateCount: 0 },
    });
    const logoutSpy = vi.spyOn(authService, 'logout').mockResolvedValueOnce();

    renderWithRoute('/dashboard');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'The Octocat' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'oauth-demo' })).toBeInTheDocument();
    });

    const user = userEvent.setup();
    const signOutButtons = screen.getAllByRole('button', { name: /Sign out/i });
    await user.click(signOutButtons[0]);

    await waitFor(() => {
      expect(logoutSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('renders AuthErrorPage with reason details', async () => {
    vi.spyOn(authService, 'getCurrentUser').mockRejectedValueOnce(new Error('401'));
    renderWithRoute('/auth/error?reason=invalid_state&message=CSRF+check+failed');

    await waitFor(() => {
      expect(screen.getByText(/Security Check Failed/i)).toBeInTheDocument();
      expect(screen.getByText(/CSRF check failed/i)).toBeInTheDocument();
    });
  });
});

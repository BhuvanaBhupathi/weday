import { API_BASE_URL, apiClient, setCsrfToken } from './api';
import { AuthMeResponse } from '../types';

export const authService = {
  getGithubLoginUrl(): string {
    return `${API_BASE_URL}/auth/github`;
  },

  async fetchCsrfToken(): Promise<string> {
    const res = await apiClient.get<{ csrfToken: string }>('/auth/csrf-token');
    setCsrfToken(res.data.csrfToken);
    return res.data.csrfToken;
  },

  async getCurrentUser(): Promise<AuthMeResponse> {
    const res = await apiClient.get<AuthMeResponse>('/auth/me');
    if (res.data.csrfToken) {
      setCsrfToken(res.data.csrfToken);
    }
    return res.data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Refresh CSRF token once in case it rotated, then retry logout
      await this.fetchCsrfToken();
      await apiClient.post('/auth/logout');
    } finally {
      setCsrfToken(null);
    }
  },
};

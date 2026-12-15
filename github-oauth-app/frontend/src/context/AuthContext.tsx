import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/auth.service';
import { githubService } from '../services/github.service';
import { AuthSessionMeta, PublicUser } from '../types';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: PublicUser | null;
  sessionMeta: AuthSessionMeta | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  refreshAuth: () => Promise<PublicUser | null>;
  refreshProfileFromGitHub: () => Promise<PublicUser | null>;
  logout: () => Promise<void>;
  loginWithGithub: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [sessionMeta, setSessionMeta] = useState<AuthSessionMeta | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { showToast } = useToast();

  const refreshAuth = useCallback(async (): Promise<PublicUser | null> => {
    try {
      const data = await authService.getCurrentUser();
      setUser(data.user);
      setSessionMeta(data.session);
      return data.user;
    } catch {
      setUser(null);
      setSessionMeta(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();

    const handleSessionExpired = () => {
      setUser((prev) => {
        if (prev) {
          showToast('Session expired', 'Please sign in again with GitHub.', 'error');
        }
        return null;
      });
      setSessionMeta(null);
    };

    window.addEventListener('auth:session-expired', handleSessionExpired);
    return () => window.removeEventListener('auth:session-expired', handleSessionExpired);
  }, [refreshAuth, showToast]);

  const refreshProfileFromGitHub = useCallback(async (): Promise<PublicUser | null> => {
    const res = await githubService.getProfile(true);
    setUser(res.user);
    showToast('Profile synced', 'Latest GitHub profile details retrieved.', 'success');
    return res.user;
  }, [showToast]);

  const logout = useCallback(async (): Promise<void> => {
    await authService.logout();
    setUser(null);
    setSessionMeta(null);
    showToast('Signed out', 'Your session has been securely terminated.', 'info');
  }, [showToast]);

  const loginWithGithub = useCallback(() => {
    window.location.href = authService.getGithubLoginUrl();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        sessionMeta,
        isLoading,
        isAuthenticated: Boolean(user),
        refreshAuth,
        refreshProfileFromGitHub,
        logout,
        loginWithGithub,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

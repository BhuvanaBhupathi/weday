export interface PublicUser {
  id: string;
  githubId: string;
  username: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  bio: string | null;
  location: string | null;
  company: string | null;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  following: number;
  githubCreatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GitHubRepository {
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

export interface RepoPagination {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

export interface RepoStatsSummary {
  totalRepos: number;
  totalStars: number;
  totalForks: number;
  publicCount: number;
  privateCount: number;
}

export interface RepositoriesResponse {
  repositories: GitHubRepository[];
  languages: string[];
  pagination: RepoPagination;
  stats: RepoStatsSummary;
}

export interface AuthSessionMeta {
  authenticatedAt: string | null;
}

export interface AuthMeResponse {
  authenticated: boolean;
  user: PublicUser;
  csrfToken: string;
  session: AuthSessionMeta;
}

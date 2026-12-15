# Changelog

## [1.0.0] - 2026-12-15

### Added
- Complete GitHub OAuth 2.0 Authorization Code Flow with cryptographic single-use `state` and session ID regeneration.
- PostgreSQL persistence via Prisma (`User` and `Session` models) and `connect-pg-simple` session store.
- Express security stack (`helmet`, CORS allowlist, rate limiters, session CSRF middleware, Zod validation, token-redacting logger).
- React + Vite + Tailwind CSS v4 frontend with all 10 routes (`Landing`, `Login`, `OAuthProcessing`, `AuthError`, `Dashboard`, `Profile`, `Repositories`, `Settings`, `Unauthorized`, `404`), theme switcher, error boundary, skeleton loaders, and toast notifications.
- Automated test suites using Vitest, Supertest, and React Testing Library with mocked GitHub API calls.
- Dockerfiles, Docker Compose configuration, ESLint/Prettier setup, and full documentation.

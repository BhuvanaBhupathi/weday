# GitPulse — Complete GitHub OAuth 2.0 Authentication System

## 1. Project Overview

GitPulse is a full-stack web application implementing a secure, production-ready **GitHub OAuth 2.0 Authorization Code Flow** with server-side token custody, PostgreSQL-backed sessions (`connect-pg-simple`), Prisma ORM user persistence, CSRF protection, and a modern React + Vite + Tailwind CSS developer dashboard.

## 2. Features

- **GitHub OAuth 2.0 Authorization Code Flow** with cryptographically random, single-use `state` verified via `crypto.timingSafeEqual`.
- **Session ID Regeneration** (`req.session.regenerate`) after authentication to prevent session fixation attacks.
- **Persistent PostgreSQL Session Store** (`session` table via `connect-pg-simple`), surviving server restarts.
- **Zero Client-Side Tokens** — OAuth access tokens remain strictly inside the server-side session store and are never exposed in HTTP responses or `localStorage`.
- **Full GitHub Profile Viewer** displaying ID, username, full name, verified email (when authorized), avatar, bio, location, company, profile URL, public repository count, followers, following, and account creation date.
- **Interactive Repository Explorer** with search, programming language filtering, sorting (`updated`, `stars`, `name`), pagination, loading skeletons, and empty/error states.
- **10 Complete Frontend Pages** with light & dark theme switching, error boundary, and toast notifications.

## 3. Technology Stack

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router v7, Axios, Lucide React
- **Backend:** Node.js, Express 4, TypeScript, Axios, `express-session`, `connect-pg-simple`, `helmet`, `cors`, `express-rate-limit`, `zod`
- **Database:** PostgreSQL 16+, Prisma ORM v6
- **Testing:** Vitest, Supertest, React Testing Library, jsdom

## 4. Architecture

```
Browser (React + Vite :5173)
  │  1. Clicks Login with GitHub
  ▼
Express Backend (:5000) ──► PostgreSQL (:5432) [User + session tables]
  │  2. Generates 32-byte crypto state in PG session
  │  3. Redirects -> https://github.com/login/oauth/authorize
  ▼
GitHub OAuth Server
  │  4. User approves; redirects -> /auth/github/callback?code=...&state=...
  ▼
Express Callback
  │  5. Constant-time state check + expiry check
  │  6. Exchanges code for access_token server-side
  │  7. Fetches /user and /user/emails -> Upserts Prisma User
  │  8. Regenerates session ID -> Sets HTTP-only cookie
  ▼
Browser (/auth/callback -> /dashboard)
```

## 5. Folder Structure

```
github-oauth-app/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/          # Zod env & Prisma/pg pool config
│   │   ├── controllers/     # Auth, profile, and repository handlers
│   │   ├── middleware/      # Auth guard, CSRF, Helmet/CORS/rate-limit, error handler
│   │   ├── routes/          # Express routers
│   │   ├── services/        # GitHub REST client & Prisma user service
│   │   ├── types/           # Express session type augmentation
│   │   ├── utils/           # Crypto helpers, custom errors, token-redacting logger
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/               # Vitest + Supertest auth & API suites
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar, Sidebar, ProfileCard, RepoCard, Skeleton, ErrorBoundary
│   │   ├── context/         # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/           # All 10 routed views
│   │   ├── services/        # Axios client with CSRF & 401 handling
│   │   ├── tests/           # Vitest + React Testing Library specs
│   │   ├── App.tsx
│   │   └── main.tsx
├── docker-compose.yml
├── API_DOCUMENTATION.md
├── SECURITY.md
├── CONTRIBUTING.md
└── CHANGELOG.md
```

## 6. Installation Instructions

```bash
cd github-oauth-app
npm install
npm --prefix backend install
npm --prefix frontend install
```

## 7. GitHub OAuth Application Setup

1. Open **GitHub Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Set **Application name**: `GitPulse Local`.
3. Set **Homepage URL**: `http://localhost:5173`.
4. Set **Authorization callback URL**: `http://localhost:5000/auth/github/callback`.
5. Register the application and copy the **Client ID** and generate a **Client Secret**.
6. Paste both into `backend/.env`.

## 8. Environment Variable Configuration

Copy the examples before starting:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

See `backend/.env.example` (`NODE_ENV`, `PORT`, `FRONTEND_URL`, `BACKEND_URL`, `DATABASE_URL`, `SESSION_SECRET`, `COOKIE_NAME`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`, `GITHUB_OAUTH_SCOPE`) and `frontend/.env.example` (`VITE_API_URL`).

## 9. Database Setup

Ensure PostgreSQL is running locally (or start via `docker compose up -d postgres`) and create database `github_oauth_dev`.

## 10. Database Migrations

```bash
npm --prefix backend run db:generate
npm --prefix backend run db:migrate:deploy
```

## 11. Development Commands

```bash
npm run dev              # Runs Express backend (:5000) and Vite frontend (:5173)
npm run dev:backend      # Runs Express backend only
npm run dev:frontend     # Runs Vite frontend only
npm run lint             # Runs ESLint on backend & frontend
npm run format           # Formats source files with Prettier
```

## 12. Testing Instructions

```bash
npm test                 # Runs all backend and frontend automated test suites
npm --prefix backend test
npm --prefix frontend test
```

## 13. Production Build

```bash
npm run build
```

## 14. Deployment Instructions

Using Docker Compose:

```bash
GITHUB_CLIENT_ID=your_id GITHUB_CLIENT_SECRET=your_secret SESSION_SECRET=$(openssl rand -hex 32) docker compose up --build -d
```

Ensure HTTPS is terminated at your reverse proxy (`trust proxy` is enabled automatically in `NODE_ENV=production` for `Secure` cookies).

## 15. Security Considerations

Refer to [SECURITY.md](./SECURITY.md) for the complete security architecture covering CSRF mitigation, constant-time OAuth `state` verification, session fixation protection, token redaction in logs, CORS allowlisting, Helmet headers, and rate limiting.

## 16. Troubleshooting

- **`OAuth Not Configured` error page:** Verify real GitHub credentials (not `your_github_oauth_client_id`) are set in `backend/.env` and restart the backend server.
- **`403 Invalid CSRF token` on POST requests:** Ensure `withCredentials: true` is active and `/auth/me` or `/auth/csrf-token` was fetched before calling `POST /auth/logout`.
- **Database connection failure on startup:** Verify PostgreSQL is listening on port `5432` and `DATABASE_URL` matches your database credentials.

## 17. API Documentation

Full request, response, query, and error documentation is located in [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

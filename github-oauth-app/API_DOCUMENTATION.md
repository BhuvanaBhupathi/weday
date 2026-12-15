# GitPulse REST API Documentation

Base URL (Development): `http://localhost:5000`

All authenticated endpoints use an HTTP-only session cookie (`gh_oauth_sid`). State-changing endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) also require the `X-CSRF-Token` header returned by `/auth/me` or `/auth/csrf-token`.

## Health & Metadata

### `GET /health`
Returns server and PostgreSQL database connectivity status.
- **200 OK**: `{ "status": "healthy", "database": "connected", "oauthConfigured": true, "timestamp": "..." }`
- **503 Service Unavailable**: `{ "status": "degraded", "database": "disconnected" }`

## Authentication Endpoints

### `GET /auth/csrf-token`
Issues a session-bound CSRF token.
- **200 OK**: `{ "csrfToken": "<hex-token>" }`

### `GET /auth/github`
Generates a 32-byte cryptographic OAuth `state`, saves it with a 10-minute TTL in the PostgreSQL session store, and redirects (`302`) to `https://github.com/login/oauth/authorize`.
If OAuth credentials are still placeholders, redirects to `/auth/error?reason=oauth_not_configured`.

### `GET /auth/github/callback`
Handles GitHub's redirect with `code` & `state` (or `error`).
- Verifies `state` in constant time and enforces single-use + expiration.
- Exchanges `code` server-side for `access_token`.
- Fetches `/user` and `/user/emails` from GitHub API and upserts the `User` record via Prisma.
- Regenerates the session ID (`req.session.regenerate`) and redirects (`302`) to `${FRONTEND_URL}/auth/callback`.

### `GET /auth/me`
Returns currently authenticated user details and CSRF token.
- **200 OK**:
```json
{
  "authenticated": true,
  "user": {
    "id": "cm...",
    "githubId": "161918137",
    "username": "octocat",
    "name": "The Octocat",
    "email": "octocat@github.com",
    "avatarUrl": "https://avatars.githubusercontent.com/u/161918137",
    "bio": "...",
    "location": "...",
    "company": "...",
    "profileUrl": "https://github.com/octocat",
    "publicRepos": 12,
    "followers": 100,
    "following": 5,
    "githubCreatedAt": "2024-01-01T00:00:00.000Z"
  },
  "csrfToken": "...",
  "session": { "authenticatedAt": "2026-12-15T10:00:00.000Z" }
}
```
- **401 Unauthorized**: `{ "error": "UNAUTHENTICATED", "message": "Not authenticated" }`

### `POST /auth/logout`
Requires `X-CSRF-Token` header. Destroys the PostgreSQL session row and clears `gh_oauth_sid` cookie.
- **200 OK**: `{ "success": true, "message": "Signed out successfully" }`
- **403 Forbidden**: `{ "error": "INVALID_CSRF_TOKEN", "message": "Invalid or missing CSRF token." }`

## Protected GitHub Resource Endpoints

### `GET /api/profile?refresh=true|false`
Requires active authenticated session. When `refresh=true`, syncs live profile fields from GitHub API into PostgreSQL.

### `GET /api/repos`
Requires active authenticated session.
Query parameters (validated via Zod):
- `search` (string, optional, max 100 chars)
- `language` (string, optional, max 50 chars)
- `sort` (`updated` | `stars` | `name`, default `updated`)
- `page` (int `>= 1`, default `1`)
- `perPage` (int `1..50`, default `10`)

**200 OK**:
```json
{
  "repositories": [...],
  "languages": ["Python", "TypeScript"],
  "pagination": { "page": 1, "perPage": 10, "total": 18, "totalPages": 2 },
  "stats": { "totalRepos": 18, "totalStars": 120, "totalForks": 14, "publicCount": 16, "privateCount": 2 }
}
```

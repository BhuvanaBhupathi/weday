# Security Architecture & Policy

## Core Security Controls

1. **OAuth 2.0 State Validation (CSRF Prevention during OAuth):**
   - `GET /auth/github` generates 32 random bytes (`crypto.randomBytes(32).toString('hex')`) stored server-side with a 10-minute TTL (`oauthStateExpiresAt`).
   - `GET /auth/github/callback` clears `oauthState` immediately (single-use) and compares using `crypto.timingSafeEqual`.
2. **Session Fixation Mitigation:**
   - Upon successful callback verification, `req.session.regenerate()` issues a brand-new session ID before attaching `userId` and `githubAccessToken`.
3. **Server-Side Token Custody:**
   - GitHub access tokens never appear in URLs, API responses, browser `localStorage`, or client memory. They live strictly inside the PostgreSQL `session` row (`connect-pg-simple`) and are destroyed on logout.
4. **Cookie Hardening:**
   - `httpOnly: true` prevents XSS cookie reads.
   - `sameSite: 'lax'` blocks cross-site POST forgery while permitting standard top-level OAuth redirect callbacks.
   - `secure: true` is enforced automatically when `NODE_ENV=production` (`trust proxy` enabled for TLS-terminating reverse proxies).
5. **State-Changing CSRF Protection:**
   - All `POST`, `PUT`, `PATCH`, and `DELETE` endpoints require an `X-CSRF-Token` header matching `req.session.csrfToken` in constant time.
6. **Defense in Depth:**
   - `helmet` security headers & Content Security Policy.
   - Strict CORS allowlist (`FRONTEND_URL`) with `credentials: true`.
   - `express-rate-limit` on `/auth/*` (30 req / 15 min) and `/api/*` (60 req / min).
   - Structured logging (`logger.ts`) redacts `token`, `access_token`, `githubAccessToken`, `client_secret`, `authorization`, and `cookie`.
   - `zod` input validation on environment configuration and API query parameters.

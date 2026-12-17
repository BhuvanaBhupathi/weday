# WEday Security Architecture & Operations Policy

## 1. Authentication & Token Security
- **OAuth 2.0 Flows**: Supports Google OAuth (`GET /api/auth/google`, state-verified callback `/api/auth/google/callback`) and GitHub OAuth / Direct Account Linking.
- **Session Cookies**: HTTP-only JWT cookies (`friday_token`), `Secure` in production HTTPS, `SameSite=Lax` to support OAuth redirects safely alongside Origin/CSRF checks. Tokens are never stored in browser `localStorage` or returned to frontend JS bundles.
- **AES-256-GCM Credential Encryption**: All stored OAuth provider tokens (`User.githubToken`, `ConnectedAccount.accessToken`, `ConnectedAccount.refreshToken`) are encrypted at rest via `backend/src/common/utils/token-crypto.ts`.
- **Production Secret Enforcement**: `backend/src/config/env.validation.ts` and `token-crypto.ts` reject missing `TOKEN_ENCRYPTION_KEY`, dev fallback encryption keys, and default `JWT_SECRET` values whenever `NODE_ENV=production`.

## 2. Multi-Tenant Authorization & RBAC
- **Global JWT Guard**: `JwtAuthGuard` protects every API route by default except routes explicitly marked `@Public()`.
- **Workspace / Band Isolation (`BandMemberGuard`)**: Band-scoped routes (`:bandId`, `:taskId`, `:milestoneId`, `:channelId`) validate membership via `BandMembership` or Band creator ownership (`band.creatorId`) in `backend/src/common/guards/band-member.guard.ts`. Unauthorized cross-tenant access fails with HTTP `403 Forbidden`.
- **Human-in-the-Loop AI Approvals**: AI agents (`TaskPlanner`, `TaskCoordinator`, `PlanningAgent`) save generated tasks in `BACKLOG` with `isAiRecommended=true` and weekly plans in `DRAFT`. Explicit `ADMIN`/`MEMBER` approval is required before tasks or sprint plans go active.
- **Realtime Room Isolation**: `EventsGateway` validates Band membership on `join:band`, ignores unauthenticated/non-member `canvas:cursor`, `canvas:node-lock`, and `workspace:sync` frames, and restricts Socket.IO CORS origins in production.

## 3. Webhook, Rate Limiting & CSRF Protection
- **HMAC-SHA256 Webhook Verification**: `WebhookService.validateWebhookSignature` enforces timing-safe HMAC verification of `X-Hub-Signature-256` and rejects unsigned or unconfigured webhook secrets in production.
- **CSRF / Origin Validation**: Production middleware in `backend/src/main.ts` verifies `Origin`/`Referer` headers for cookie-authenticated mutations (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Throttling & Headers**: `@nestjs/throttler` (`short: 10 req/s`, `long: 100 req/min`) and `helmet` CSP / security headers protect API routes.
- **Audit Logging**: Login, OAuth account links/unlinks, task approvals, and weekly plan publications persist immutable `AuditLog` entries.

## 4. Untrusted Repository Handling & Isolated Execution Policy
- **Prompt Injection Defense**: Repository READMEs, commits, issues, and code files are sanitized (`sanitizeUntrustedRepoText`) and wrapped inside strict `<UNTRUSTED_REPO_DATA>` delimiters (`backend/src/common/utils/prompt-sanitizer.ts`) before LLM synthesis.
- **No Direct Execution in API Process**: WEday **never executes untrusted repository code or user test suites inside the NestJS backend process**. Test intelligence imports GitHub Actions workflow results or JUnit/JSON outputs through structured APIs (`TestingAnalystAgent`).
- **Container Sandbox Standard (If Local Test Execution Is Enabled)**:
  Any future runner executing untrusted repository tests must use ephemeral Docker/Firecracker sandboxes with:
  - `--network=none` (no outbound internet or internal VPC metadata access)
  - `--read-only` root filesystem with size-capped `tmpfs` `/tmp`
  - `--cap-drop=ALL`, `--security-opt=no-new-privileges`, non-root UID
  - Hard CPU (`--cpus=1`), memory (`--memory=512m`), PIDs (`--pids-limit=64`), and execution timeout limits
  - Zero access to WEday application `.env` secrets or PostgreSQL/Redis credentials, followed by immediate container destruction (`--rm`).

## 5. Static Secret & Dependency Scanning
- `ProjectAnalystAgent` deterministically scans inspected repository files for hardcoded credential patterns (AWS `AKIA*`, GitHub `ghp_*` / `github_pat_*`, Google `AIza*`, private key headers, Stripe live keys) without logging literal secrets, and flags unpinned dependencies (`*`, `latest`), missing lockfiles, and legacy vulnerable semver ranges into `RiskAssessmentAgent` evidence findings.

# WEday Production Deployment Guide

## 1. Prerequisites
- Node.js `>= 20.0.0` & `pnpm >= 9.0.0` (or Docker Engine + Docker Compose v2)
- PostgreSQL 16+
- Redis 7+ (required for BullMQ background queues and production caching)

## 2. Environment Configuration
1. Copy `.env.example` to `.env` (never commit `.env`).
2. Generate high-entropy secrets (minimum 32 characters each):
   - `JWT_SECRET`
   - `TOKEN_ENCRYPTION_KEY` (required in production — AES-256-GCM token encryption at rest)
   - `SESSION_SECRET`
3. Set database & cache URLs:
   - `DATABASE_URL="postgresql://user:pass@postgres-host:5432/weday_prod?sslmode=require"`
   - `REDIS_URL="rediss://:password@redis-host:6379"`
4. Configure public origins & OAuth callbacks:
   - `NODE_ENV=production`
   - `FRONTEND_URL=https://app.yourdomain.com`
   - `BACKEND_URL=https://api.yourdomain.com`
   - `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_WEBHOOK_SECRET`
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL=https://api.yourdomain.com/api/auth/google/callback`
   - `GEMINI_API` (optional LLM synthesis for AI agents)

## 3. Database Setup & Migrations
Baseline and schema migrations live in `backend/prisma/migrations/`.
For production deployments, always run:
```bash
pnpm --filter @friday/backend exec prisma migrate deploy
pnpm --filter @friday/backend exec prisma generate
```

## 4. Production Build & Startup (Without Docker)
```bash
pnpm install --frozen-lockfile
pnpm --filter @friday/backend build
pnpm --filter frontend build
pnpm --filter @friday/backend start:prod
pnpm --filter frontend start
```

## 5. Docker Deployment
Multi-stage non-root Dockerfiles are provided at `backend/Dockerfile` and `frontend/Dockerfile`, alongside local infrastructure dependencies in `docker-compose.yml`:
```bash
# Build images
docker build -t weday-backend -f backend/Dockerfile .
docker build -t weday-frontend --build-arg NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api -f frontend/Dockerfile .

# Run migrations + backend container (entrypoint runs prisma migrate deploy automatically)
docker run -d --name weday-backend --env-file .env -p 4000:4000 weday-backend
docker run -d --name weday-frontend -e NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api -p 3000:3000 weday-frontend
```

## 6. Automated Report Scheduling
- Powered by NestJS `@nestjs/schedule` (`ReportSchedulerService` running hourly cron checks).
- Workspace admins configure daily reports, weekly reports, next-week sprint plan generation, and explicit IANA timezones (`UTC`, `Asia/Kolkata`, `America/New_York`, etc.) under **Intelligence -> Reports -> Automated Report Schedule**.
- Duplicate runs are prevented via per-band lock sets + persisted `lastDailyRunAt` / `lastWeeklyRunAt` / `lastPlanRunAt` checkpoints.

## 7. Health Monitoring & Backups
- Health endpoint: `GET /health` returns service uptime, environment, and readiness status.
- Configure daily `pg_dump` snapshots or managed PostgreSQL WAL point-in-time recovery.
- Monitor `agent_executions` and `audit_logs` tables for AI retry/failure spikes and authentication events.

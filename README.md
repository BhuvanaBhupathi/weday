# WEday — Collaborative Software Development Workspace (week end day)

[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16.3-black?logo=next.js)](https://nextjs.org)
[![NestJS](https://img.shields.io/badge/NestJS-11.0-ea2845?logo=nestjs)](https://nestjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-6.0-2d3748?logo=prisma)](https://prisma.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178c6?logo=typescript)](https://www.typescriptlang.org)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8?logo=tailwindcss)](https://tailwindcss.com)

> **WEday** is an open-source, project-centric collaborative software development workspace designed around the core principle:
> 
> $$\text{Requirement} \longrightarrow \text{Architecture} \longrightarrow \text{Code} \longrightarrow \text{Discussions} \longrightarrow \text{Commits}$$
>
> Unlike generic chat tools or disconnected code editors, **WEday** bridges planning, visual architecture design, code review, live canvas collaboration, and GitHub workflows into one unified, persistent development environment.

---

## 📖 Table of Contents

1. [Key Features](#-key-features)
2. [Implementation Progress & Remaining Tasks](#-implementation-progress--remaining-tasks)
3. [Domain Terms & Concepts Explained](#-domain-terms--concepts-explained)
4. [Architecture & Tech Stack](#-architecture--tech-stack)
5. [Monorepo Structure](#-monorepo-structure)
6. [Getting Started](#-getting-started)
7. [API & Documentation](#-api--documentation)
8. [Contributing](#-contributing)
9. [License](#-license)

---

## 🌟 Key Features

* **Visual Project Planning**: Real-time collaborative whiteboard (Stage) and dynamic node-based architecture diagrams (`@xyflow/react`).
* **Persistent Project Memory**: Every commit traces back to an architectural node, and every node traces back to a PRD requirement.
* **Implementation Plan & Roadmap Explorer**: Dedicated traceability tab displaying live working features, detected stack dependencies, file trees, and synced `IMPLEMENTATION-PLAN.md` / `README.md` documentation for the selected repository.
* **Direct GitHub Account & Repo Access**: Sign in directly with your GitHub account (`POST /api/auth/github-direct`), browse all repositories in your account (`GET /api/github/user/repos`), and connect any public or PAT-authorized repo with zero external GitHub App installations.
* **Live Code Inspection**: Monaco Editor integration with code fingerprinting (SHA-256) for precise, line-anchored discussions, commit diffs, and PR creation (`POST /api/github/bands/:bandId/pulls`).
* **Multi-Mode Authentication**: Google OAuth 2.0 (`/api/auth/google` + `/api/auth/google-local`), GitHub OAuth & Direct Authorization, AES-256-GCM encrypted `ConnectedAccount` token storage, and instant local Dev Login (`weday-admin`).
* **8-Agent AI Engineering Intelligence Hub (`AI Hub`)**:
  * **Project Analyst & Code Intelligence Agents**: Deterministic repository metrics (languages, frameworks, TODO markers, test/CI presence) + LLM semantic synthesis with prompt-injection sanitization (`prompt-sanitizer.ts`) and explicit `inspectedFiles` vs `totalRepoFiles` scope disclosure.
  * **Task Planner & Coordinator Agents**: Breaks analysis gaps & open GitHub issues into categorized `BACKLOG` tasks + subtasks with effort estimates—strictly awaiting human approval before activation or assignment.
  * **Testing Analyst Agent**: Syncs GitHub Actions workflows and ingests structured test runs while separating test `passRate` from measured `coveragePercent`.
  * **Risk Assessment Agent**: Distinguishes `Confirmed Evidence` risks (CI failures, overdue/blocked tasks, aging PRs, security issues) from `AI Observation` hypotheses.
  * **Reporting & Weekly Planning Agents**: Automated Daily, Weekly, and Project Analysis reports with CSV export & printable PDF view, plus editable Draft Next-Week Plans requiring manager approval before publish.
* **Realtime Mesh**: Socket.IO collaborative presence, multi-user cursor tracking, and instant state synchronization across team members.
* **Client Presentation Portal**: Secure, immutable milestone snapshots allowing external clients to review progress and submit change requests without accessing internal developer discussions.
* **Calibrated Light Cloud-Lavender UI/UX**: Redesigned across all 8 core screens (`#F5F6FA` canvas, `#FFFFFF` cards, `#6C5CE7` violet accents + optional Dark theme toggle) — Landing hero (`Build. Collaborate. Ship Smarter.` with custom developer SVG artwork in `frontend/components/ui/weday-illustrations.tsx`), Overview Dashboard (5 KPI cards, Project Progress donut, Recent Activity feed, Weekly Overview chart), 5-column pastel Kanban Task Board, 8-agent AI Hub (`AgentBotIcon` + sparklines), Light Architecture Studio (`@xyflow/react`), Light Monaco Code Intelligence (`theme="light"`), 7-stage Traceability Center, and Reports & Analytics (`Development Activity` area chart, PDF print & CSV export), plus harmonized light `HomeView`, `PrdView`, `StageView`, `DecisionsView`, `ServerRail`, and `ScrollableHeader` slide/close bars.
* **Automated Report Scheduling**: Per-Band recurring `DAILY` / `WEEKLY` / `NEXT_WEEK_PLAN` schedule management via NestJS `ScheduleModule` (`@Cron('0 * * * *')`), explicit IANA timezone support, duplicate-run guards, and in-app notifications.
* **Standalone GitHub OAuth 2.0 Module (`github-oauth-app/`)**: Included production-ready React + Vite + Express + PostgreSQL + Prisma OAuth 2.0 reference app ([documentation](github-oauth-app/README.md)).

---

## 📊 Implementation Progress & Remaining Tasks

> Full module-by-module engineering breakdown lives in [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md).

### Overall Completion Summary

| Area | Status | Details |
|---|---|---|
| **Database & Core Workspace API** | Complete | PostgreSQL 16/18 + Prisma 6 schema & baseline migration `0001_init` (`ConnectedAccount`, `CodeAnalysis`, `TestRun`, `TestCase`, `RiskAssessment`, `Report`, `ReportSchedule`, `WeeklyPlan`, `AgentExecution`, `AuditLog`). |
| **Authentication & Multi-Tenant RBAC** | Complete | Google OAuth 2.0 + local Google login, GitHub OAuth & Direct Auth, AES-256-GCM encrypted token storage, `BandMemberGuard` cross-tenant `403` enforcement, CSRF origin checks, Helmet CSP, and audit logging. |
| **GitHub Integration & Traceability** | Complete | Selective repo links, branches, commits, PRs, issues, GitHub Actions sync, and evidence-verified Requirement Traceability Matrix (`VERIFIED` requires both code/commit/PR proof and passing tests). |
| **8-Agent AI Orchestration & Scanners** | Complete | Deterministic metrics + static secret/dependency scanners + optional Gemini summaries (`<UNTRUSTED_REPO_DATA>` isolation), human-gated backlog tasks, CI failure diagnostics, confirmed vs heuristic risks, CSV/print reports, editable draft weekly plans. |
| **Automated Report Scheduling & Realtime Mesh** | Complete | Hourly `ScheduleModule` cron (`ReportSchedulerService`) with per-Band timezones and duplicate prevention; Socket.IO room-scoped presence, live cursors, soft node locks, and `workspace:sync`. |
| **Frontend Workspace UI/UX** | Complete | Unified Light Cloud-Lavender (`#F5F6FA` / `#FFFFFF` / `#6C5CE7`) system across Landing, Overview, Task Board, AI Hub, Architecture Studio, Code Intelligence, Traceability Center, Reports, PRD, Whiteboard, Decisions, and Collaborators views with `ScrollableHeader` slide/close bars. |
| **Automated Tests, Builds & CI/CD** | Complete | Backend Vitest suite passing (**16 files / 102 tests**), Playwright E2E suite passing (**5/5 scenarios** in `e2e/weday.spec.ts`), `nest build` & `next build` passing, multi-stage Dockerfiles, and `.github/workflows/ci.yml`. |
| **External Cloud Secrets** | Credential-Dependent | External Google OAuth redirect, live Gemini LLM narrative generation, and SMTP email alerts activate once production API keys (`GOOGLE_CLIENT_ID`, `GEMINI_API`, `EMAIL_API_KEY`) are supplied. |

### ✅ Completed Tasks
- [x] Synced Prisma schema & generated baseline SQL migration (`backend/prisma/migrations/0001_init/migration.sql`) with authentication, intelligence, testing, risk, reporting, scheduling, planning, and audit models.
- [x] Enforced global JWT auth + `BandMemberGuard` membership checks across Band-scoped controllers (`403` on cross-tenant requests), AES-256-GCM credential encryption, and HMAC-SHA256 webhook signature verification.
- [x] Built `IntelligenceOrchestrator` coordinating all 8 AI agents with execution telemetry (`AgentExecution`), retry backoff, static secret/dependency scanning, prompt-injection sanitization, notifications, and audit trails.
- [x] Implemented `ReportSchedulerService` (`@Cron('0 * * * *')`) and UI configuration (`Intelligence -> Reports -> Automated Report Schedule`).
- [x] Redesigned all frontend views onto the Light Cloud-Lavender palette (`#F5F6FA` / `#FFFFFF` / `#6C5CE7`) with responsive KPI/chart grids, `weday-illustrations.tsx` SVGs, light Monaco code editor, light `ServerRail`, and harmonized Collaborators/PRD/Stage/Decisions workspaces.
- [x] Verified backend Vitest tests (`16 files / 102 tests` passing), Playwright E2E browser suite (`5/5` passing), and Next.js / NestJS production builds (`exit 0`).

### 🟡 Partially Completed (Works Locally; Optional Cloud Credentials)
- **Live Google Cloud OAuth Redirect:** Backend callback and HMAC-signed `oauth_state` verification are implemented; local Google sign-in (`POST /api/auth/google-local`, disabled in production) works offline, while live Google Cloud redirects require `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `backend/.env`.
- **LLM Narrative Code Analysis:** Deterministic code metrics and security/dependency scanners run out of the box; optional Gemini summaries activate automatically when `GEMINI_API` is provided.
- **Email Alerts & Isolated Repo Runner:** In-app notifications and CSV exports (`GET /reports/:id/csv`) are active; SMTP email delivery requires `EMAIL_API_KEY`, and untrusted repo tests ingest via GitHub Actions / structured CI payloads rather than executing inside the backend process ([SECURITY.md](SECURITY.md)).

### ⬜ Remaining Operational Steps (Pre-Deployment)
- [ ] Configure production secrets (`JWT_SECRET`, `TOKEN_ENCRYPTION_KEY`, `GITHUB_WEBHOOK_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GEMINI_API`, `EMAIL_API_KEY`) in deployment environment variables (see [DEPLOYMENT.md](DEPLOYMENT.md)).
- [ ] Provision external managed PostgreSQL + Redis instances and run `npx prisma migrate deploy` when deploying beyond local embedded DB / Docker Compose.

---

## 📚 Domain Terms & Concepts Explained

To help developers, designers, and managers collaborate seamlessly, **WEday** establishes a rich, domain-driven terminology:

### 1. **Band**
A **Band** is an isolated collaborative workspace or project boundary in WEday (similar to an organization or workspace in Slack/Linear). 
* Each Band possesses its own PRD, Architecture Graph, Stage Whiteboard, Task Board, Code Repositories, and Team Members.
* Bands have roles: `ADMIN`, `MEMBER`, and `VIEWER`.
* Access can be shared via an invitation code (`joinCode`).

### 2. **Crew & Crewmates**
**Crew** represents the developers, architects, and collaborators who are members of a Band.
* Each crewmate is assigned a unique, stable **Signature Color** (e.g., `#00F0FF`, `#A78BFA`) used throughout the workspace for live cursor tracking, avatar rings, discussion badges, and whiteboard annotations.
* Crewmates can connect directly, send Direct Messages, and view teammate activity streams in real time.

### 3. **PRD (Product Requirements Document)**
The **PRD** is the foundational planning artifact for any software built within a Band.
* Rather than a static text file, WEday's PRD is versioned (`PRDVersion`) and contains discrete, addressable **Requirements** (e.g., `FR-001`, `NFR-002`) with priorities, status tracking, and acceptance criteria.
* Requirements directly anchor downstream architectural nodes and GitHub pull requests.

### 4. **Stage**
The **Stage** is an infinite visual canvas and whiteboard powered by `@tldraw/tldraw`.
* Serves as the brainstorming and wireframing environment where team members draw user flows, sketch UI layouts, create sticky notes, and plan early concepts.
* Multi-user cursor tracking allows team members to co-design synchronously.

### 5. **Architecture Graph (Nodes & Edges)**
The visual, interactive system architecture map powered by `@xyflow/react` (React Flow).
* **Nodes**: Represent individual architectural entities such as microservices, databases, third-party APIs, frontend clients, or message queues.
* **Edges**: Represent communication protocols, data flows, and dependencies between nodes (e.g., `gRPC`, `REST`, `WebSocket`, `PubSub`).
* Nodes can be linked directly to PRD Requirements to ensure architectural coverage.

### 6. **Project Memory & Traceability Matrix**
The core engine that eliminates "knowledge drift" in software engineering.
* Creates mathematical relational links across the product lifecycle:
  $$\text{PRD Requirement} \longleftrightarrow \text{Architecture Node} \longleftrightarrow \text{Task} \longleftrightarrow \text{Code File} \longleftrightarrow \text{GitHub Commit / PR}$$
* Answers critical questions like: *"Why does this code exist?"*, *"Which requirements are impacted by modifying this service?"*, and *"Has this PRD requirement been implemented and merged?"*.

### 7. **Concerns & Quality Gates**
* A **Concern** is a formal risk, architectural objection, security vulnerability, or blocker flagged by a team member against a requirement or architecture version.
* Operates under a strict quality-gate lifecycle: `REPORTED` $\rightarrow$ `ACKNOWLEDGED` $\rightarrow$ `INVESTIGATING` $\rightarrow$ `RESOLVED`.
* An architecture version or milestone cannot be approved while open `CRITICAL` concerns remain unresolved.

### 8. **Discussions & Code Fingerprinting (SHA-256)**
* Discussions allow contextual conversations directly anchored to code lines, PRD sections, or architecture nodes.
* **Code Fingerprint**: When a discussion is opened on a code snippet, a SHA-256 hash of the exact lines is computed. Even if files are later edited or lines shift, WEday maintains the historic discussion anchor without losing context.

### 9. **Tasks & Milestones**
* **Tasks**: Actionable work units categorized by priority (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) and status (`TODO`, `IN_PROGRESS`, `DONE`, `CANCELLED`).
* Tasks can be assigned to Crewmates, scheduled with deadlines, and grouped under high-level **Milestones** (e.g., `v0.1.0 MVP`).

### 10. **Client Publication (Client Portal)**
* A dedicated, external-facing snapshot URL (`/client/:slug`) designed for non-technical stakeholders and clients.
* Provides a clean summary of approved milestones, delivery status, and release notes without exposing internal git chatter or unresolved developer concerns.
* Supports optional password protection and allows clients to submit structured **Change Requests**.

### 11. **Direct GitHub Login & Dev Login**
* **Direct GitHub Authorization (`POST /api/auth/github-direct`)**: Allows signing in directly with a GitHub username (and optional Personal Access Token) to retrieve your GitHub profile and browse account repositories (`GET /api/github/user/repos`) without third-party GitHub App installations.
* **Dev Login (`POST /api/auth/dev-login`)**: A built-in convenience endpoint for rapid offline local development (e.g., `weday-admin`).

### 12. **Realtime Mesh**
* An event-driven WebSocket layer powered by Socket.IO (`@nestjs/platform-socket.io`) that orchestrates room joining (`join:band`), live cursor positions (`canvas:cursor`), lock acquisitions (`canvas:node-lock`), and instant update toasts.

---

## 🛠 Architecture & Tech Stack

```
                          ┌────────────────────────┐
                          │   Next.js 16 Client    │
                          │ React 19 + Tailwind v4 │
                          └───────────┬────────────┘
                                      │ HTTP / WS
                                      ▼
                          ┌────────────────────────┐
                          │    NestJS 11 Backend   │
                          │   Express + Socket.io  │
                          └───────────┬────────────┘
                                      │
                 ┌────────────────────┴────────────────────┐
                 ▼                                         ▼
      ┌──────────────────────┐                  ┌──────────────────────┐
      │   PostgreSQL 16/18   │                  │     Redis 7 / Bull   │
      │     (Prisma ORM)     │                  │  (Background Queues) │
      └──────────────────────┘                  └──────────────────────┘
```

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, Tailwind CSS v4, Zustand, `@xyflow/react`, `@monaco-editor/react`, `@tldraw/tldraw`, Lucide Icons |
| **Backend** | NestJS 11, TypeScript, Express, Socket.IO, BullMQ, Helmet, Pino, Passport.js |
| **Persistence** | PostgreSQL (local embedded / Supabase), Prisma ORM 6.x |
| **Caching & Queues** | Redis 7, BullMQ, Upstash Redis |
| **Monorepo Tools** | Turborepo, pnpm workspaces, tsup |

---

## 📂 Monorepo Structure

```text
weday/
├── backend/                  # NestJS 11 Backend application
│   ├── prisma/               # Prisma schema & seed scripts
│   ├── src/
│   │   ├── common/           # Guards, interceptors, filters, decorators
│   │   ├── config/           # Zod environment validation
│   │   ├── database/         # PrismaService and database module
│   │   └── modules/          # Auth, Bands, PRD, Stage, Architecture, GitHub, Tasks, etc.
│   └── package.json
├── frontend/                 # Next.js 16 App Router frontend (Light Cloud-Lavender UI)
│   ├── app/                  # Pages: / (Landing), /workspace, /client/[slug]
│   ├── components/           # UI components, illustrations, canvas nodes, file trees, views
│   ├── lib/                  # Zustand stores, API client, Socket.io hooks
│   └── package.json
├── e2e/                      # Playwright end-to-end browser & API test suite (weday.spec.ts)
├── .github/workflows/        # GitHub Actions CI pipeline (unit tests, builds, Playwright E2E)
├── github-oauth-app/         # Standalone GitHub OAuth 2.0 system (React + Vite + Express + Prisma)
│   ├── backend/              # Express.js REST API, connect-pg-simple PG sessions, CSRF & OAuth state
│   ├── frontend/             # React 19 + Vite + Tailwind CSS v4 (10 routed pages)
│   ├── docker-compose.yml    # Containerized PostgreSQL + Backend + Frontend setup
│   └── README.md             # Full OAuth 2.0 setup, security, API & test documentation
├── packages/
│   └── types/                # Shared TypeScript models and WebSocket event contracts
├── scripts/                  # Embedded DB boot and demo seed scripts
├── docker-compose.yml        # Docker composition for PostgreSQL, Redis, and MinIO
├── package.json              # Monorepo root configuration
├── pnpm-workspace.yaml       # pnpm workspace definition
└── turbo.json                # Turborepo task pipeline configuration
```

---

## 🚀 Getting Started

### Prerequisites

* **Node.js**: `v20.0.0` or higher (recommended: `v22.x`)
* **pnpm**: `v9.0.0` or higher (`npm install -g pnpm`)
* **Git**: Installed and configured

### 1. Clone the Repository

```bash
git clone https://github.com/BhuvanaBhupathi/weday.git
cd weday
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Build Shared Types

```bash
pnpm --filter @friday/types build
```

### 4. Setup Environment Configuration

Copy the example environment file:

```bash
cp .env.example .env
cp .env.example backend/.env
```

Ensure `DATABASE_URL` and `DIRECT_URL` are set:
```env
DATABASE_URL="postgresql://friday:friday_dev_password@localhost:5432/friday_dev?schema=public"
DIRECT_URL="postgresql://friday:friday_dev_password@localhost:5432/friday_dev?schema=public"
JWT_SECRET="weday_development_jwt_secret_key_minimum_32_characters_long"
```

### 5. Start Database & Push Schema

You can run the embedded database without needing external Docker setup:

```bash
# Start embedded PostgreSQL server
node scripts/start-db.js

# In another terminal, apply Prisma migrations (or db push in dev):
cd backend
npx prisma migrate deploy

# Optional: Seed initial demo data (WEday Core band, tasks, PRD):
pnpm db:seed
```

*(Alternatively, if Docker is installed: `docker compose up -d`)*

### 6. Run the Application

Start both the backend and frontend concurrently using Turbo:

```bash
pnpm dev
```

Or run them individually:
* **Frontend**: `cd frontend && pnpm exec next dev -p 3001` (or `pnpm exec next start -p 3001` after `pnpm --filter frontend build`; runs on [http://localhost:3001](http://localhost:3001))
* **Backend**: `cd backend && node dist/main.js` (Runs on [http://localhost:4000](http://localhost:4000))

### 7. Run Tests & Production Builds

```bash
# Backend unit & integration tests (Vitest)
pnpm --filter @friday/backend test

# Production builds (all workspaces)
pnpm build

# End-to-end Playwright suite (with DB, backend on :4000, frontend on :3001 running)
pnpm test:e2e
```

---

See [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) for the live platform implementation audit, test coverage summary, security notes, and pending operational setup items.

---

## 📚 API & Documentation

### WEday Workspace
* **Web UI**: [http://localhost:3001](http://localhost:3001) (or `http://localhost:3000` when free)
* **Workspace**: [http://localhost:3001/workspace](http://localhost:3001/workspace)
* **Interactive Swagger API Docs**: [http://localhost:4000/api/docs](http://localhost:4000/api/docs)
* **Backend Health Endpoint**: [http://localhost:4000/health](http://localhost:4000/health)
* **Playwright E2E Tests**: `pnpm test:e2e`
* **Security Architecture & Isolated Execution Policy**: [SECURITY.md](SECURITY.md)
* **Production Deployment & Docker Guide**: [DEPLOYMENT.md](DEPLOYMENT.md)
* **Implementation & Verification Audit**: [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md)

### Standalone GitHub OAuth 2.0 App (`github-oauth-app/`)
* **Setup & Run Guide**: [github-oauth-app/README.md](github-oauth-app/README.md)
* **API Reference**: [github-oauth-app/API_DOCUMENTATION.md](github-oauth-app/API_DOCUMENTATION.md)
* **Security Policy**: [github-oauth-app/SECURITY.md](github-oauth-app/SECURITY.md)

---

## 🤝 Contributing

Contributions, feedback, and feature requests are welcome!
1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'feat: add AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

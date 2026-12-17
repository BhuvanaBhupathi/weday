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
* **Calibrated Ink-Slate Workspace UI (`unslop`)**: Redesigned landing hero (`hero-scene.jpg` + requirement-to-commit verification ledger), `Inter` + `IBM Plex Mono` (`tabular-nums`), horizontal `ScrollableHeader` slide bars across all toolbars, and sticky `X` close controls on every view, drawer, and modal.
* **Standalone GitHub OAuth 2.0 Module (`github-oauth-app/`)**: Included production-ready React + Vite + Express + PostgreSQL + Prisma OAuth 2.0 reference app ([documentation](github-oauth-app/README.md)).

---

## 📊 Implementation Progress & Remaining Tasks

> Full module-by-module engineering breakdown lives in [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md).

### Overall Completion Summary

| Area | Status | Details |
|---|---|---|
| **Database & Core Workspace API** | Complete | PostgreSQL 18 + Prisma 6 schema synced (`ConnectedAccount`, `CodeAnalysis`, `TestRun`, `TestCase`, `RiskAssessment`, `Report`, `WeeklyPlan`, `AgentExecution`, `AuditLog`). |
| **Authentication & Security** | Complete | Google OAuth 2.0 + local Google login, GitHub OAuth & Direct Auth, AES-256-GCM encrypted token storage, prompt-injection sanitization, audit logging. |
| **GitHub Integration Engine** | Complete | Selective repo links, branches, commits, PRs, issues, contributors, GitHub Actions workflows, zero-rate-limit public fallbacks. |
| **8-Agent AI Orchestration** | Complete | Deterministic metrics + optional Gemini summaries, human-gated backlog tasks, CI failure diagnostics, confirmed vs heuristic risks, CSV/print reports, editable draft weekly plans. |
| **Frontend Workspace UI/UX** | Complete | Unified Ink-Slate system across all workspace views, SVG trajectory charts, `ScrollableHeader` slide bars, and `X` close buttons on all views/drawers/modals. |
| **Automated Backend Tests & Builds** | Complete | Backend `nest build` passing, Vitest unit suite passing (**14 suites / 91 tests**), Frontend `next build` + TypeScript passing cleanly. |
| **External Cloud Secrets & E2E Tests** | Pending | Production `.env` keys (`GOOGLE_CLIENT_ID`, `GEMINI_API`, etc.) and Playwright E2E browser automation remain manual/pending. |

### ✅ Completed Tasks
- [x] Synced Prisma database schema (`friday_dev`) with authentication, intelligence, testing, risk, reporting, planning, and audit models.
- [x] Implemented Google OAuth (`GET /api/auth/google`, `/callback`, `POST /api/auth/google-local`), GitHub Direct login, and `GET/DELETE /api/auth/accounts` with AES-256-GCM token encryption.
- [x] Built `IntelligenceOrchestrator` coordinating all 8 AI agents with execution logs, role checks, prompt sanitizer, notifications, and audit trails.
- [x] Built `OverviewView`, `IntelligenceView`, `TasksView` approval queue, and calibrated SVG pass-rate charts fed by live PostgreSQL data.
- [x] Unified all workspace views (`Canvas`, `Stage`, `PRD`, `Architecture`, `Decisions`, `Code`, `Tasks`, `Traceability`, `Home`) onto Ink-Slate tokens with `ScrollableHeader` horizontal slide bars and close (`X`) controls.
- [x] Verified backend unit tests (`91/91` passing) and Next.js / NestJS production builds (`exit 0`).

### 🟡 Partially Completed (Works Locally; Optional Cloud Credentials)
- **Live Google Cloud OAuth Redirect:** Backend callback and signed `oauth_state` verification are implemented; local Google workspace sign-in (`POST /api/auth/google-local`) works offline, while live Google Cloud redirects await real `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `backend/.env`.
- **LLM Narrative Code Analysis:** Deterministic code metrics and heuristics run out of the box; optional Gemini summaries activate automatically when `GEMINI_API` is provided.
- **Email Alerts & Direct Binary PDF:** In-app notifications and CSV exports (`GET /reports/:id/csv`) are active server-side; PDF uses print-to-PDF and email delivery awaits an `EMAIL_API_KEY`.

### ⬜ Remaining Tasks
- [ ] Configure real external OAuth/AI production keys (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GEMINI_API`, `EMAIL_API_KEY`) and replace development fallback secrets (`JWT_SECRET`, `TOKEN_ENCRYPTION_KEY`) before public deployment.
- [ ] Add an automated Playwright E2E browser test suite covering full click-through flows in CI.
- [ ] Wire optional recurring `@Cron` schedules for automated daily/weekly digest generation in `ScheduleModule`.
- [ ] Optional isolated container runner (Docker/Firecracker) if running untrusted third-party repository test suites directly instead of syncing GitHub Actions / structured CI reports.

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
├── frontend/                 # Next.js 16 App Router frontend (WE. branding)
│   ├── app/                  # Pages: / (Landing), /workspace, /client/[slug]
│   ├── components/           # UI components, canvas nodes, file trees, views
│   ├── lib/                  # Zustand store, API client, Socket.io hooks
│   └── package.json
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
* **Frontend**: `cd frontend && pnpm exec next dev -p 3001` (Runs on [http://localhost:3001](http://localhost:3001) when port `3000` is occupied; or `pnpm dev` for default port `3000`)
* **Backend**: `cd backend && node dist/main.js` (Runs on [http://localhost:4000](http://localhost:4000))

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

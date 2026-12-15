# Contributing to GitPulse

## Workflow

1. Fork or branch from `main`.
2. Install dependencies: `npm install && npm --prefix backend install && npm --prefix frontend install`.
3. Create `.env` files from `.env.example` in `backend/` and `frontend/` (never commit `.env`).
4. Run formatting, linting, and tests before opening a PR:
   ```bash
   npm run format:check
   npm run lint
   npm test
   npm run build
   ```
5. Keep all route handlers thin by placing business logic in `services/` and validation in `middleware/`.

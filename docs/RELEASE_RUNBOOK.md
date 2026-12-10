# EduHub Release & Ops Runbook (Phase 5 baseline)

## Environments
- **Frontend**: Vite app (`frontend/`) deployed to static hosting (Vercel/Netlify/S3+CDN).
- **Backend**: Node/Express (`Backend/`) deployed to a managed Node host (Render/Railway/Fly/VM).
- **Database**: MongoDB Atlas (prod) / local Mongo (dev).

## Required environment variables
### Backend
- `PORT`, `NODE_ENV`, `MONGODB_URI`
- `FRONTEND_URL` (comma-separated allowlist supported)
- `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `CLERK_WEBHOOK_SECRET`
- `GROQ_API_KEY` (AI features)

### Frontend
- `VITE_API_BASE_URL`
- `VITE_CLERK_PUBLISHABLE_KEY`

## Pre-deploy checklist
1. `cd Backend && npm test` (syntax + unit smoke tests)
2. `cd frontend && npm run build`
3. Confirm Clerk production instance keys + webhook endpoint `/api/v1/webhooks/clerk`
4. Confirm Mongo indexes: `cd Backend && npm run migrate:indexes`
5. Verify CORS allowlist includes production frontend URL.

## Release steps
1. Merge to `main` (CI must pass).
2. Deploy backend with env vars/secrets configured in secret manager.
3. Run index migration (`npm run migrate:indexes`) against production DB.
4. Deploy frontend with production `VITE_*` env vars.
5. Smoke test: sign-in, `/api/v1/auth/me`, dashboard load, notification bell, announcement create.

## Rollback
- Re-deploy previous backend/frontend build.
- If schema/index migration caused issues, restore from DB backup/snapshot.
- Disable webhook processing in Clerk dashboard if webhook errors spike.

## Observability / operations notes
- Request IDs are returned as `X-Request-Id`; include in bug reports.
- Rate limiting is enabled for API/auth/AI routes.
- Current cache is in-memory (per instance) as Redis-ready hook; move to Redis for multi-instance deployments.
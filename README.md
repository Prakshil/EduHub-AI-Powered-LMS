# EduHub LMS

Independent directories:
- `frontend/` - React + Vite app (Clerk auth)
- `backend/` - Express + MongoDB API

## Local Setup

### 1) Backend (`backend/`)
- Create `backend/.env` from `backend/.env.example`
- Required: `PORT`, `CORS_ORIGIN`, `MONGODB_URL` (or DB vars), `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
- Install/start:
  - `cd backend`
  - `npm install`
  - `npm start`
- API default: `http://localhost:5000/api/v1`

### 2) Frontend (`frontend/`)
- Create `frontend/.env` from `frontend/.env.example`
- Required: `VITE_API_BASE_URL=http://localhost:5000/api/v1`, `VITE_CLERK_PUBLISHABLE_KEY`
- Install/start:
  - `cd frontend`
  - `npm install`
  - `npm run dev`
- App default: `http://localhost:5173`

## Auth
- Clerk-only sign-in/sign-up (`/sign-in`, `/sign-up`).
- Backend verifies Clerk tokens and syncs local Mongo users (`/api/v1/auth/me`).
- Roles (`admin`, `teacher`, `user`) are stored in MongoDB and enforced by backend RBAC.

## Builds / Checks
- Frontend: `cd frontend && npm run build`
- Backend syntax check: `cd backend && npm test`
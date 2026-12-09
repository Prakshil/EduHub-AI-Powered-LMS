# EduHub Frontend

React + Vite frontend for EduHub LMS.

## Setup
- Copy `.env.example` to `.env`
- Set `VITE_API_BASE_URL=http://localhost:5000/api/v1`
- Set `VITE_CLERK_PUBLISHABLE_KEY`

## Commands
- `npm install`
- `npm run dev`
- `npm run build`

Auth uses Clerk (`/sign-in`, `/sign-up`). The backend is in `../backend`.
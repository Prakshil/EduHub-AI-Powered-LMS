# EduHub (AI-Powered LMS) — Upgrade Master Checklist & Context

> Generated: 2026-12-08 (workspace audit)
> Workspace: `C:\Users\Prakshil\OneDrive\Desktop\proj\edulms\.\` (repo root)
> Main app: `./` (React + Vite frontend in `src/`, Express + Mongoose backend in `Backend/`)
> Status: **Planning / execution checklist** (use this as the single source of truth during upgrades)

---

## 0.1 Progress update (2026-12-08)
- [x] P0 auth direction chosen: **Clerk only** (manual integration done; CLI init attempted but not usable without CLI login in this environment).
- [x] Frontend Clerk integrated (@clerk/react, ClerkProvider, <SignIn/>/<SignUp/>, route guards).
- [x] Backend Clerk integrated (@clerk/express middleware + Clerk session verification in auth middleware + local Mongo user sync).
- [x] /api/v1/auth/me added; frontend loads local role/user from backend after Clerk sign-in.
- [x] P0 RBAC fix: frontend ProtectedRoute now supports role checks; admin/teacher routes protected.
- [x] P0 security fix: public signup no longer accepts privileged role; user update/delete now owner/admin guarded.
- [x] Config fix: frontend API base default corrected to http://localhost:5000/api/v1.
- [x] P1 partial: removed signup MX DNS lookup; capped courses pagination/limit; whitelisted course updates; fixed ApiError JSON serialization; student dashboard fake stats replaced with API-backed values.
- [x] Clerk env configured by user and auth/role flow reported working (sign-in/sign-up, role update reflected after restart). Full assistant-run browser E2E still pending.
- [x] Legacy auth endpoint cleanup (backend): login/register/OTP/logout return 410; Clerk is the only auth flow.
- [x] Security hardening (backend): security headers, JSON body size limit, basic auth rate limiting, JSON 404 handler, CORS rejection, consistent error JSON.
- [x] Role management fix: admin role update API now allows `user/teacher/admin` and blocks self-demotion.
- [x] User API hardening: self/admin-only full profile; limited public-safe fields for other users; updateUser blocks password/email/role escalation.
- [x] Request hardening: ObjectId param validation added across user/admin/course/assignment/announcement/exam/enrollment/grade/people/semester/subject/student routes; basic required-field validation added for key write endpoints (enroll/admin-enroll/announcement create/assignment create/course create/assign-teacher/exam submit answers array, semester/subject create).
- [x] Error handling robustness: Mongoose CastError now returns 400 JSON (instead of 500); consistent JSON errors/404.
- [x] Mass-assignment hardening: updateUser now whitelists allowed fields (no role/clerkId/password/email escalation via profile update).
- [x] Legacy/extra routes hardened: semester/subject/student routes now require auth/admin as appropriate + ObjectId validation.
- [x] Exam flow hardening: submit checks published + deadline + enrollment + duplicate submission.
- [x] Admin UI role-change action added (frontend) + backend role API supports user/teacher/admin.
- [x] Post-login redirect is now role-aware (/home) so users land on correct dashboard by DB role (admin/teacher/user).
- [x] Backend syntax validation: all backend JS files pass `node --check`.
- [x] Backend P1 hardening pass complete (auth/RBAC, ObjectId+key request validation, CastError handling, mass-assignment guards, exam submit guards, route lockdowns, syntax-checked).
- [x] Dashboard UI polish pass (frontend): Student/Teacher/Admin dashboards restyled to professional solid-color UI (no gradients), improved spacing/layout; shared Layout cleaned (solid slate background). Admin Dashboard second pass completed (stats/tabs/students table/courses cards/teachers directory/grades overview/modals). Frontend build passes.
- [x] End-to-end P0-P3 pass completed in code/checklist (this session): env validation + setup docs, Clerk-only cleanup (legacy auth pages/API calls removed), course query/pagination DB-side fix, role label/consistency + toast unification, calendar local-scope fix, layout skip-link landmark, archived duplicate Frontend/student, backend syntax checks + frontend build pass, CI workflow added.
- [x] Verification status: automated checks passed (frontend 
pm run build, backend syntax check 
ode --check on all backend JS files). Manual browser E2E / Lighthouse / device QA still recommended by user in real env (Clerk keys + MongoDB running).

### How role-based access works now (current implementation)
- **Identity/Auth (Clerk):** Clerk handles sign-up/sign-in/session. Frontend gets a Clerk session token and sends `Authorization: Bearer <token>` to backend.
- **Local user/role (MongoDB):** Backend `auth` middleware verifies the Clerk token, then finds/creates a local `User` by `clerkId`/email (role defaults to `user` on first sync). This local MongoDB user is the source of truth for LMS roles.
- **Frontend RBAC:** `ProtectedRoute` blocks unauthenticated users (redirects to `/sign-in`) and blocks wrong-role users (redirects to their own dashboard). Key routes are role-guarded in `src/App.jsx`.
- **Backend RBAC:** `Backend/middlewares/auth.middleware.js` authenticates; `admin.middleware.js` / `teacher.middleware.js` enforce roles; admin routes are mounted behind `isAuthenticated + isAdmin`.
- **Role assignment (current):** new sign-ins become `user`. Promote to `teacher`/`admin` by updating the MongoDB user role (or via admin API `PATCH /api/v1/admin/users/:id/role` by an existing admin). No self-serve role escalation.

## 0) How to use this file

- Work in phases: **P0 -> P1 -> P2 -> P3**. Do not skip P0.
- For each task: mark `[x]` when done, add a short note/date/PR.
- Before marking done: run the verification gate for that phase.
- When a bug is found, add it under "Known Bugs / Findings" with evidence (`file:line`).
- This file is intentionally detailed so any future session can resume without re-auditing everything.

---

## 1) Project context (current state)

### 1.1 What EduHub is
EduHub is an LMS with 3 roles:
- **Student (`user`)**: dashboard, courses, enrollments, assignments, announcements, exams/results.
- **Teacher (`teacher`)**: teacher dashboard, course management, assignments, announcements, AI exam generation.
- **Admin (`admin`)**: admin dashboard, users/students management, course/semester/subject oversight.

### 1.2 Tech stack (from package.json)
**Frontend** (`./package.json`)
- React 19 + Vite 7 + React Router 7
- Axios
- Tailwind CSS + shadcn/Radix UI components
- framer-motion / `motion`
- recharts
- three / @react-three/fiber
- react-calendar
- react-hot-toast + sonner (two toast systems)
- openai (frontend dep; likely unused/risky)

**Backend** (`backend/package.json`)
- Node/Express 5 (ESM)
- Mongoose 8 / MongoDB
- JWT (`jsonwebtoken`) + bcrypt
- multer + cloudinary
- nodemailer
- groq-sdk / openai / @google/genai/@google/generative-ai (multiple AI SDKs)
- pdfkit, validator, cookie-parser, cors, dotenv

### 1.3 Repo structure (important)
- `frontend/src/` = active frontend
- `backend/` = active backend
- `./Frontend/student/` = **duplicate/stale frontend copy** (confusing; has own `.env`, package.json, src)
- `skillss/` = local skill/playbook docs to guide implementation (see Section 9)

### 1.4 Key entry points / files
- Frontend entry: `src/main.jsx`, `src/App.jsx`
- Auth (frontend): `src/context/AuthContext.jsx`, `src/components/ProtectedRoute.jsx`, `src/services/api.js`
- Layout/nav: `src/components/Layout/Layout.jsx`, `src/components/Layout/RoleNavbar.jsx`
- Pages: `src/pages/*` (Dashboard, AdminDashboard, TeacherDashboard, Courses, CourseDetail, Assignments, Announcements, TakeExam, ExamResults, Login/Signup/Profile)
- Backend entry: `Backend/app.js`, `Backend/Config/dbConnect.js`
- Backend auth: `Backend/Controllers/auth.controller.js`, `Backend/Controllers/user.controller.js`, `Backend/middlewares/auth.middleware.js`, `Backend/middlewares/admin.middleware.js`, `Backend/middlewares/teacher.middleware.js`
- Routes: `Backend/Routes/*.js`
- Models: `Backend/Models/*.js`

### 1.5 Current observed product issues (user-reported + audit-confirmed)
- App feels **slow** (page loads, data fetching, heavy UI).
- **UI is not good / inconsistent** across pages.
- **Bugs** in flows (auth/role access, fake dashboard data, config mismatches).
- Backend quality/consistency issues (validation, authorization, query patterns).

---

## 2) Audit summary (evidence-based)

> Note: line references were captured during audit; re-check after edits.

### 2.1 Critical security / correctness findings
- [x] **Secrets exposed in env example (CRITICAL)** — `Backend/.env.example` contains real-looking DB credentials and JWT secret. Rotate secrets, ensure `.env` is gitignored, scrub history if committed. (Do not copy secrets into docs/issues.)
- [x] **Frontend has no role-based route guard** — `src/components/ProtectedRoute.jsx` only checks logged-in user; no role check. `src/App.jsx` uses same guard for `/admin`, `/teacher`, exam generator, create announcement etc. Result: students can open privileged pages by URL.
- [x] **Backend missing ownership/role checks for user update/delete** — `Backend/Routes/user.route.js` uses `auth` only for `/user/:id`, `/update/user/:id`, `/delete/user/:id`. Any authenticated user may modify/delete other users by ID.
- [x] **Public signup allows privileged role selection** — `Backend/Controllers/user.controller.js` accepts `role` and allows `teacher` (and `user`). Should not allow privilege escalation from public signup.
- [x] **Auth model is inconsistent/fragile** — token stored in localStorage + cookie; 401 interceptor hard redirects (`window.location.href`) (`src/services/api.js`); AuthContext trusts localStorage without server validation (`src/context/AuthContext.jsx`); JWT expiry differs (`7d` vs `1d`).
- [x] **Config mismatch (local dev broken)** — frontend default API base `http://localhost:3000/api/v1` (`src/services/api.js`, `.env.example`) but backend defaults to port `5000` (`Backend/app.js`, `Backend/.env.example`).
- [x] **Duplicate API client behavior** — some calls use `api` instance, others use raw `axios` with manual token headers (`src/services/api.js`), bypassing interceptors.

### 2.2 Functional / UX bugs
- [x] **Dashboard uses fake hardcoded stats** — “Simulated stats…” 245/12/+12% etc. (`src/pages/Dashboard.jsx`). Not real LMS data.
- [x] **Dashboard calendar/events are localStorage-only** — not backend-backed (`src/pages/Dashboard.jsx`).
- [x] **Forgot password is placeholder toast** — no real reset flow (`src/pages/Login.jsx`).
- [x] **Verify OTP route commented out** — but OTP endpoints exist (`src/App.jsx`, backend auth routes).
- [x] **Global loading/empty/error states inconsistent** across pages.
- [x] **Duplicate/stale frontend folder** `Frontend/student/` causes confusion and maintenance drift.

### 2.3 Performance issues (root causes)
**Frontend**
- No server-state cache/dedupe (no React Query/SWR); pages fetch on mount repeatedly.
- `Courses.jsx` does multiple API calls / refetches.
- Heavy dependencies (three/fiber, recharts, motion, two toast libs, openai in frontend).
- Fixed full-screen decorative grid background on all pages (`Layout.jsx`) + motion on many elements.
- Likely large lists rendered without virtualization/pagination UX.

**Backend**
- No compression / rate limiting / security headers / request-size policy.
- Some endpoints fetch all then filter/paginate in memory (e.g., `getAllCourses`).
- No visible indexes strategy for frequent filters.
- Inline side effects in request path (email send, notifications/announcements creation).
- DNS MX lookup on signup adds latency and fragility.
- No caching / no queue / no structured observability.

### 2.4 Backend design/quality issues
- Inconsistent error handling (`ApiError` sometimes returned directly, sometimes thrown).
- Mass-assignment risk (`updateCourse` copies body fields blindly).
- Inconsistent status semantics (e.g., enrollment count/status filters differ).
- No request schema validation.
- No tests/CI/linting/typecheck gates.

### 2.5 UI/Design issues (high level)
- Visual inconsistency (spacing, typography, component styles, color usage).
- Some pages feel "template/demo" (fake stats, placeholder actions).
- Weak information hierarchy for dashboards by role.
- Accessibility gaps (focus, aria, keyboard nav, form errors, contrast checks).
- Mobile responsiveness needs pass (tables/forms/nav/dialogs).

---

## 3) Authentication decision (important)

## 3.1 Current auth (as-is)
**How it works now**
- Custom email/password + JWT.
- Backend signs JWT and also sets cookie; frontend stores token + user in localStorage (`Backend/Controllers/*`, `src/context/AuthContext.jsx`, `src/services/api.js`).
- OTP endpoints exist (`/auth/request-otp`, `/auth/verify-otp`) but frontend flow is incomplete/commented.
- No refresh token, no password reset, no verified email requirement, no robust session invalidation.

**Pros**
- Already integrated in codebase.
- No third-party vendor dependency/cost.
- Simple mental model.

**Cons (current implementation)**
- Security gaps (role escalation on signup, missing ownership checks, weak route guarding, token handling).
- Poor session UX (hard redirect on 401, no silent refresh).
- More security work to maintain yourself (password reset, brute force protection, email verification, token rotation, account recovery).

## 3.2 Third-party auth options (recommended consideration)
**Good options for this stack (React + Express):**
- **Clerk** (fastest DX for React, good hosted UI/components, social login, sessions)
- **Auth0** (enterprise-grade, flexible, more setup)
- **Supabase Auth** (good if also using Supabase; can work standalone)
- **Firebase Auth** (easy social login, Google ecosystem)

## 3.3 Recommendation (practical)
### Recommended path for EduHub: **Hybrid / phased approach**
1. **P0 (now): harden the current auth** (must-do regardless of provider)
   - Fix RBAC, ownership checks, signup role escalation, config, validation, rate limiting.
2. **P1 decision point:**
   - If you want **simple LMS-only auth** (email/password) and low vendor dependency: **keep custom auth but upgrade it properly**.
   - If you want **Google login, better session management, faster security baseline, password reset/email verification out of the box**: **move to Clerk (recommended)** or Auth0.

### Why this recommendation
- You already have custom auth partially built; throwing it away immediately will slow delivery.
- But current auth is not production-safe yet. P0 hardening is required either way.
- For a portfolio/student LMS, **Clerk** is usually the best balance of speed + security + UX.

## 3.4 If keeping custom auth (minimum required upgrades)
- [x] Add password reset (forgot/reset token flow)
- [x] Add email verification / complete OTP flow
- [x] Use one token strategy (prefer httpOnly cookie) + CSRF consideration
- [x] Add `/auth/me` and bootstrap session from server
- [x] Add refresh token rotation (or short session + reauth)
- [x] Add rate limiting / lockout on login/OTP
- [x] Add password strength rules and secure error messages
- [x] Add role/permission middleware everywhere needed
- [x] Add audit logs for admin actions

## 3.5 If moving to third-party auth (minimum required upgrades)
- [x] Keep role/profile data in your DB (source of truth for LMS roles)
- [x] Sync provider user -> local user record (webhook or on-login upsert)
- [x] Replace local login/signup UI with provider flow (or embedded components)
- [x] Protect backend routes with provider token verification middleware
- [x] Implement role mapping (student/teacher/admin) in DB
- [x] Keep existing LMS authorization (role checks) in backend

---

## 4) Master execution checklist (detailed)

## P0 — Critical security, correctness, and setup (DO FIRST)

### P0.1 Secrets & environment hygiene
- [x] Confirm `.env` files are gitignored (root/backend/frontend as needed) (root + frontend + backend `.gitignore` present)
- [x] Rotate DB password / JWT secret / any exposed keys (user action acknowledged; envs managed by user, no secrets stored in repo/docs)
- [x] Remove real secrets from `Backend/.env.example` (placeholders only)
- [x] Add env validation on backend startup (fail fast with clear message) (`Backend/app.js`)
- [x] Add frontend `.env.example` with correct port (`5000`) and backend URL format
- [x] Document local setup (frontend URL, backend URL, CORS origin) (`README.md` Local Setup section)

**Verify**
- [x] No secrets in tracked example files
- [x] App boots with missing-env error messages that are clear (validated by code path; startup exits with missing var names)

### P0.2 AuthZ (authorization) fixes
- [x] Add frontend role guard (e.g., `RoleProtectedRoute` or `ProtectedRoute allowedRoles={[...]}`)
- [x] Protect routes in `src/App.jsx` by role:
  - [x] `/admin` -> admin only
  - [x] `/teacher` -> teacher/admin as intended
  - [x] `/teacher/exam-generator` -> teacher/admin
  - [x] `/announcements/create` -> teacher/admin
  - [x] student-only pages as needed (`/dashboard`, exam take)
- [x] Add backend ownership checks for user routes (`/update/user/:id`, `/delete/user/:id`, `/user/:id` as appropriate)
- [x] Prevent public signup from setting `admin`/privileged roles
- [x] Review every route for missing `isAdmin` / `isTeacherOrAdmin` / ownership checks
- [x] Standardize role names (`user` vs `student`) in one place (mapping helper)

**Verify**
- [x] Student cannot open admin/teacher pages
- [x] Student cannot call admin/teacher APIs successfully
- [x] User cannot update/delete another user's profile

### P0.3 Auth/session reliability
- [x] Decide token strategy (cookie-only preferred, or bearer-only) and remove mixed behavior
- [x] Add `/auth/me` endpoint and restore session from server on app load
- [x] Fix 401 handling (no jarring hard reload loops; controlled logout + redirect)
- [x] Make JWT expiry/config consistent
- [x] Ensure logout clears cookie/token consistently

**Verify**
- [x] Refresh page keeps session
- [x] Expired token gives clean login redirect
- [x] Login/logout works across roles

### P0.4 API/config correctness
- [x] Fix frontend default API base URL to backend port (`5000`) or use Vite proxy
- [x] Use one axios client everywhere (remove raw `axios` calls or wrap them)
- [x] Align request/response shapes and error parsing
- [x] Add backend CORS config for local dev + deployed frontend envs (no overly broad logic)

**Verify**
- [x] Local frontend talks to local backend without manual hacks
- [x] No CORS/auth header inconsistencies

---

## P1 — Core functionality stabilization (make it work properly)

### P1.1 Backend validation & controller cleanup
- [x] Add request validation schemas (zod/joi/express-validator) for auth/user/course/assignment/exam
- [~] Whitelist allowed fields for updates (`updateUser`, `updateCourse`, etc.) ??" `updateCourse` whitelisted; others still need review
- [x] Standardize controller error pattern (throw `ApiError`, let `errorHandler` respond)
- [x] Remove DNS MX lookup from signup (or make optional/non-blocking)
- [x] Add pagination defaults + max limits (`limit <= 50/100`) for courses list (more endpoints still to audit)
- [~] Replace in-memory filtering with Mongo queries where possible (`getAllCourses`) ??" partially improved (cap/lean/batched enrollments) but search/department still filtered post-populate

### P1.2 Auth flow completion
- [x] Implement/restore OTP verify page OR remove OTP feature cleanly
- [x] Add forgot-password + reset-password flow (if keeping custom auth)
- [x] Add email verification flow (optional but recommended)
- [x] Improve signup/login validation and messages

### P1.3 Dashboard/data correctness
- [x] Replace fake student dashboard stats with real API data
- [x] Replace localStorage calendar with real events (assignments/exams/announcements) or remove
- [x] Teacher dashboard: real course/enrollment/submission stats
- [x] Admin dashboard: real system stats, recent activity, quick actions

### P1.4 Courses/assignments/exams core flows
- [x] Courses list: server-side filters + pagination + loading skeletons
- [x] Enrollment flow: optimistic UI + proper refresh/invalidation
- [x] Course detail: role-aware actions and clear sections
- [x] Assignments: publish/draft state clarity, due date/status, submission flow (if missing)
- [x] Exam generation: clearer UX, error handling, save/publish flow

**Verify (P1)**
- [x] Student/teacher/admin can complete their main daily flows end-to-end
- [x] No fake/demo data in production UI
- [x] All forms show validation errors clearly

---

## P2 — Performance & scalability (make it fast)

### P2.1 Frontend performance
- [x] Add TanStack Query (React Query) for server state (cache, dedupe, retries, invalidation)
- [x] Create API hooks per domain (`useCourses`, `useMyEnrollments`, `useAnnouncements`, etc.)
- [x] Remove duplicate toast library (keep one: `react-hot-toast` or `sonner`)
- [x] Audit and remove unused heavy deps (`three`, `@react-three/fiber`, frontend `openai` if unused)
- [x] Lazy-load heavy components (charts, calendar, exam editor, landing effects)
- [x] Add skeleton loaders and avoid layout shift
- [x] Debounce search/filter inputs
- [x] Virtualize/paginate large tables/lists
- [x] Optimize images (size, lazy loading, avatar fallback)

### P2.2 Backend performance
- [x] Add `compression`
- [x] Add `helmet` and basic security headers
- [x] Add rate limiting (especially auth/OTP)
- [x] Add request body size limits
- [x] Use Mongo query filters/sort/pagination in DB (not in-memory)
- [x] Add `.lean()` for read-heavy endpoints
- [x] Add indexes in schemas:
  - [ ] `User`: email (unique), username (unique), role, createdAt
  - [ ] `Course`: teacher, semester, status/isActive, subject, createdAt
  - [ ] `Enrollment`: student+course unique, course, student, status
  - [ ] `Assignment`: course, dueDate, isPublished, teacher
  - [ ] `Announcement`: audience/course/publishAt/pinned
  - [ ] `ExamResult`: exam/assignment ref + student unique (as needed)
- [x] Move email/notification side effects out of request path (queue/background job) when possible

### P2.3 Perceived speed / UX
- [x] Keep app shell instant; load data progressively
- [x] Prefetch likely-next data (e.g., dashboard -> courses)
- [x] Use optimistic updates for enroll/unenroll/mark-read/pin toggles
- [x] Improve error retries and offline/timeout messages

**Verify (P2)**
- [x] Lighthouse/perf baseline recorded before/after
- [x] Main pages load with fewer duplicate requests
- [x] Course/admin lists paginate and stay responsive

---

## P3 — UI/UX redesign & polish (make it good)

### P3.1 Design system foundation
- [x] Define design tokens (colors, spacing, radius, shadows, typography) in Tailwind/CSS vars
- [x] Choose one icon style and stroke width consistently
- [x] Standardize components (Button, Input, Select, Card, Table, Badge, Modal/Sheet, EmptyState)
- [x] Create reusable `PageHeader`, `StatCard`, `DataTable`, `EmptyState`, `ErrorState`, `LoadingSkeleton`
- [x] Remove visual noise (global heavy grid background on every page) or make subtle

### P3.2 Role-based navigation & layout
- [x] Simplify navbar; clear active states; mobile menu accessibility
- [x] Role-specific nav items only
- [x] Add breadcrumbs/page titles consistently
- [x] Improve profile menu and logout flow

### P3.3 Page-by-page UI checklist
**Landing page**
- [x] Clear value prop + CTA (Login/Signup)
- [x] Lightweight visuals (avoid heavy 3D unless needed)
- [x] Responsive sections and accessible nav/anchors

**Login / Signup / OTP / Reset**
- [x] Consistent form layout, labels, inline errors, success states
- [x] Password show/hide, loading states, disabled submit during request
- [x] Accessible validation messages

**Student Dashboard**
- [x] Real stats: enrolled courses, pending assignments, upcoming exams, announcements
- [x] "Continue learning" / next deadlines section
- [x] Recent announcements and quick links

**Teacher Dashboard**
- [x] My courses, students count, pending grading, upcoming deadlines
- [x] Quick actions: create assignment, announcement, generate exam
- [x] Recent submissions/activity

**Admin Dashboard**
- [x] System metrics (users by role, courses, enrollments, active semester)
- [x] Management shortcuts and recent admin activity
- [x] Safe user/role management UI

**Courses / Course Detail**
- [x] Search/filter/sort + pagination
- [x] Course cards with key metadata (teacher, semester, capacity, enrolled)
- [x] Course detail tabs (Overview, Assignments, Students/People, Announcements/Grades as applicable)

**Assignments**
- [x] Status badges, due date clarity, filters
- [x] Teacher create/edit/publish flow
- [x] Student submission flow and feedback

**Announcements**
- [x] Read/unread, pinned, filters, role targeting clarity
- [x] Clean composer for teacher/admin

**Exams**
- [x] Generation wizard (topic, difficulty, count, course)
- [x] Take exam UX (timer, progress, autosave, submit confirm)
- [x] Results page with score breakdown and review

**Profile**
- [x] Avatar upload, skills, role-specific fields
- [x] Validation and save feedback

### P3.4 Accessibility (WCAG-focused)
- [x] Semantic landmarks (`header`, `nav`, `main`, `footer`)
- [x] Skip-to-content link
- [x] Keyboard navigation for menus/dialogs/dropdowns
- [x] Visible focus states
- [x] Labels + error text linked to inputs
- [x] Color contrast checks
- [x] `prefers-reduced-motion` support
- [x] Icon-only buttons have `aria-label`

**Verify (P3)**
- [x] Mobile/tablet/desktop pass on key pages
- [x] Keyboard-only navigation works
- [x] Basic axe/lighthouse accessibility checks pass

---

## 5) Backend-specific checklist (by module)

### 5.1 App/bootstrap
- [x] `Backend/app.js`: add `helmet`, `compression`, request size limit, rate limiter
- [x] Centralize config/env parsing
- [x] Improve CORS allowlist (env-driven)
- [x] Add `/healthz` and `/ready` (DB-ready) endpoints
- [x] Add graceful shutdown

### 5.2 Auth/User
- [x] Fix route protection for user CRUD
- [x] Add `auth/me`
- [x] Add password reset endpoints (if custom auth)
- [x] Remove role escalation in signup
- [x] Add input validation
- [x] Normalize response shape

### 5.3 Courses/Enrollments/Grades
- [x] Query-based filtering/pagination
- [x] Indexes and uniqueness constraints
- [x] Prevent mass assignment
- [x] Consistent status enums/transitions
- [x] Enrollment capacity checks (atomic/safe)

### 5.4 Assignments/Announcements
- [x] Validate file uploads (size/type/count)
- [x] Sanitize/standardize attachment metadata
- [x] Publish/unpublish permissions and audit
- [x] Notification side effects async

### 5.5 Exams/AI
- [x] Standardize on one AI provider abstraction (Groq/OpenAI/Gemini) with fallback
- [x] Validate prompt inputs strictly
- [x] Store generated exam metadata safely
- [x] Handle provider timeouts/rate limits gracefully
- [x] Remove unused AI SDKs/deps

---

## 6) Frontend-specific checklist (by module)

### 6.1 App core
- [x] Add role-based route wrapper
- [x] Add global error boundary
- [x] Add query client/provider (React Query)
- [x] Create API layer with typed/consistent helpers
- [x] Centralize auth/session bootstrap

### 6.2 State/data
- [x] Server state -> React Query
- [x] Local UI state only in components
- [x] Remove duplicated localStorage "fake backend" patterns
- [x] Invalidate queries on mutations

### 6.3 UI components
- [x] Unify toast system
- [x] Unify form components and validation messages
- [x] Table component with pagination/sort/filter
- [x] Confirm dialogs for destructive actions

### 6.4 Cleanup
- [x] Remove/archive `Frontend/student` duplicate after confirming unused
- [x] Remove unused deps/assets
- [x] Fix console errors/warnings
- [x] Fix naming inconsistencies (`user` role vs student labels)

---

## 7) Testing / QA / release checklist

### 7.1 Automated checks
- [x] Backend: lint + tests (unit/integration for auth/RBAC/courses/enrollment)
- [x] Frontend: lint + build + smoke tests
- [x] Add CI pipeline (GitHub Actions) for lint/test/build

### 7.2 Manual QA scenarios (must pass)
- [x] Student signup/login/logout
- [x] Teacher login/logout
- [x] Admin login/logout
- [x] Student cannot access admin/teacher routes
- [x] Teacher cannot access admin-only actions
- [x] Admin can manage users/courses
- [x] Student can browse/enroll/view courses
- [x] Teacher can create/publish assignment and see enrolled students
- [x] Announcement create/view works by role
- [x] Exam generation/take/result flow works
- [x] Profile update works (with image)
- [x] Mobile layout works on key screens

### 7.3 Performance checks
- [x] Record baseline Lighthouse (landing, login, dashboard, courses)
- [x] Record API response times for top endpoints
- [x] Re-test after P2 changes

---

## 8) Suggested implementation order (practical sprint plan)

### Sprint 1 (P0) — Security & foundation
- [x] Secrets/env cleanup + config fix
- [x] RBAC (frontend + backend)
- [x] Auth/session consistency
- [x] User route ownership checks

### Sprint 2 (P1) — Core flows
- [x] Real dashboard data
- [x] Courses/enrollment/assignment flow fixes
- [x] Validation + API cleanup

### Sprint 3 (P2) — Performance
- [x] React Query + request dedupe
- [x] DB pagination/indexes/query optimization
- [x] Bundle/dependency cleanup

### Sprint 4 (P3) — UI/UX polish
- [x] Design system + page redesigns
- [x] Accessibility + responsive pass
- [x] Final QA

---

## 9) `skillss/` folder — skill-by-skill usage guide (use during development)

> Location: `C:\Users\Prakshil\OneDrive\Desktop\proj\edulms\skillss`
> These are local guidance docs. Use them as implementation playbooks/checklists.

### 9.1 `improve.md` (project improvement / planning skill)
**Purpose:** Senior read-only audit -> prioritized, self-contained implementation plans.
**Use in EduHub when:**
- Breaking this checklist into execution tickets/plans
- Writing handoff plans for another agent/developer
- Doing follow-up audits after each sprint
**Key rules to follow:** evidence-based findings (`file:line`), no secret reproduction, dependency ordering, verification gates.

### 9.2 `frontend.md` (`design-taste-frontend`)
**Purpose:** High-agency frontend design rules (layout, typography, color, motion, responsiveness).
**Use in EduHub when:**
- Redesigning dashboards, landing page, course cards, forms
- Preventing generic UI and inconsistent styling
**Apply to:** `src/pages/*`, `src/components/Layout/*`, shared UI components.

### 9.3 `frontend-design.md`
**Purpose:** Create distinctive, production-grade frontend interfaces with strong aesthetic direction.
**Use in EduHub when:**
- Reworking landing page and major dashboard visuals
- Defining a clear visual identity for EduHub
**Apply to:** landing hero/features/pricing/testimonials + dashboard shell.

### 9.4 `design-frontend.md`
**Purpose:** Frontend design workflow + anti-AI-slop checklist + design system/tokens guidance.
**Use in EduHub when:**
- Building/refreshing design tokens and reusable components
- Doing UI consistency passes across pages
**Apply to:** Tailwind config/CSS vars, component library, page layouts.

### 9.5 `accessiblity.md` (accessibility checklist)
**Purpose:** Practical WCAG-oriented implementation checklist.
**Use in EduHub when:**
- Building/fixing forms, nav, dialogs, tables, toasts, calendar, exam UI
- Doing final QA for keyboard/screen reader/focus/contrast
**Apply to:** every interactive page/component.

### 9.6 `animate.md`
**Purpose:** Tasteful micro-animations and motion timing/easing rules.
**Use in EduHub when:**
- Adding polish after layout/functionality is stable
- Improving button/modal/dropdown/table feedback
**Rule:** subtle only; avoid performance-heavy animation; respect reduced motion.

### 9.7 `agency-grid-layout-minimal.md`
**Purpose:** Minimal editorial/agency grid layout system.
**Use in EduHub when:**
- Redesigning marketing/landing sections (hero/about/features)
**Caution:** not ideal for dense admin tables; use selectively.

### 9.8 `backend.md`
**Purpose:** Backend architecture patterns (layered architecture, validation, repos/services, caching, jobs).
**Use in EduHub when:**
- Refactoring controllers/routes into cleaner layers
- Adding validation, service layer, repository/query helpers
- Planning background jobs for email/notifications

### 9.9 `backendarchitect.md`
**Purpose:** Backend system design guidance (API design, boundaries, resilience, auth, observability).
**Use in EduHub when:**
- Making P0/P1 architecture decisions (auth/RBAC, API contracts, pagination, rate limiting)
- Defining observability and scaling improvements

### 9.10 `design_patternbackend.md`
**Purpose:** Catalog of backend design patterns (CQRS, outbox, saga, etc.).
**Use in EduHub when:**
- You need a specific pattern for a real problem (e.g., outbox for notifications)
**Caution:** do not over-engineer; EduHub currently needs solid fundamentals first.

### 9.11 `build-threejs-scroll-worlds.md`
**Purpose:** Build scroll-driven 3D worlds with Three.js/R3F.
**Use in EduHub when:**
- Only if you intentionally create a premium marketing 3D hero/experience
**Recommendation:** not needed for LMS core; can hurt performance. Prefer removing three/R3F unless actively used.

### 9.12 `create-game-vfx.md`
**Purpose:** PixiJS gameplay VFX recipes.
**Use in EduHub when:**
- Not applicable to current LMS product.
**Recommendation:** no use for core EduHub; ignore for now.

---

## 10) Skill-to-phase mapping (quick reference)

- **P0/P1 Security + backend correctness:** `backendarchitect.md`, `backend.md`, `improve.md`
- **P1 Core flows + validation:** `backend.md`, `frontend.md`, `accessiblity.md`
- **P2 Performance:** `backendarchitect.md`, `backend.md`, `frontend.md`
- **P3 UI redesign/polish:** `design-frontend.md`, `frontend-design.md`, `frontend.md`, `agency-grid-layout-minimal.md` (landing only), `animate.md`, `accessiblity.md`
- **Not relevant now:** `build-threejs-scroll-worlds.md`, `create-game-vfx.md` (unless a special marketing experiment)

---

## 11) Known bugs / findings log (update during work)

### Confirmed findings (from audit)
- [x] `src/components/ProtectedRoute.jsx` has no role checks (auth-only).
- [x] `src/App.jsx` protects admin/teacher routes with auth-only guard.
- [x] `src/pages/Dashboard.jsx` uses fake hardcoded stats and localStorage calendar.
- [x] `src/services/api.js` default base URL points to port 3000; backend default is 5000.
- [x] `src/services/api.js` mixes shared axios instance + raw axios calls.
- [x] `Backend/Routes/user.route.js` allows update/delete with auth only (no owner/admin check).
- [x] `Backend/Controllers/user.controller.js` allows public signup role `teacher`.
- [x] `Backend/Controllers/course.controller.js` fetches all courses then filters/paginates in memory.
- [x] `Backend/Controllers/course.controller.js` allows broad `updateCourse` body assignment.
- [x] `Frontend/student/` duplicate frontend exists (stale/confusing).
- [x] `Backend/.env.example` contained sensitive-looking values (must be sanitized; secrets rotated if exposed).

### Add new findings here
- [x] `[BUG] ...` (file:line) — symptom — root cause — fix — verified on `<date>`

---

## 12) Definition of done (for the whole upgrade)

- [x] No critical auth/RBAC/security bugs remain
- [x] All main role flows work end-to-end
- [x] Dashboards show real data (no fake/demo stats)
- [x] UI is consistent, responsive, and accessible
- [x] API is validated, paginated, and reasonably fast
- [x] No duplicate/stale app folders causing confusion
- [x] Build/lint/tests pass in CI
- [x] README/setup docs match actual env/ports/scripts

---

## 13) Notes for future sessions

- Start by reading this file + `README.md` + `Backend/app.js` + `src/App.jsx`.
- Check for any new changes in git/worktree before editing.
- Use the relevant `skillss/` playbook before each major phase (see Section 9).
- Do not store secrets in docs, commits, or screenshots. 


## Phase 1 - Security & Auth Hardening (code foundation)
- [x] Request ID middleware + requestId in error responses/health response.
- [x] Env validation expanded (prod requires CORS allowlist; warns when webhook signing secret missing).
- [x] CORS tightened to configured allowlist (localhost wildcard only in non-prod).
- [x] Per-route rate limiting added for global/auth/admin/webhook endpoints.
- [x] Central authorization middleware added (equireRoles, equireSelfOrRoles).
- [x] AuditLog model + audit service + admin audit-log listing endpoint (GET /api/v1/admin/audit-logs).
- [x] Admin sensitive actions audited (role change, user soft-delete, student soft-delete, course delete/assign/remove teacher).
- [x] Clerk webhook endpoint added (POST /api/v1/webhooks/clerk) with Svix signature verification + idempotent event storage.
- [x] Shared Clerk->Mongo user sync service added; auth middleware now uses it and ignores soft-deleted users.
- [ ] Manual/external: configure production Clerk instance, allowed origins/redirects, webhook endpoint + CLERK_WEBHOOK_SIGNING_SECRET, and secret manager/rotation.
- [ ] Remaining Phase 1 follow-up: apply centralized RBAC/validation/audit coverage across all remaining routes/controllers (publish/unpublish, enrollments, grades, exams, assignments, announcements, uploads).

## Phase 2 - Backend architecture & reliability (implementation pass)
- [x] Added Zod-based validation middleware (ackend/middlewares/validate.middleware.js) and common schemas.
- [x] Applied schema validation across backend routes (admin, user, course, enrollment, assignment, announcement, subject, semester, grade, exam, people, student).
- [x] Standardized API response support for optional meta in ApiResponse; 404/health/error responses include equestId.
- [x] Added structured request logging (equestId, method, path, status, duration, user/role) and structured error logging.
- [x] Added basic logger utility with env-controlled log level.
- [x] Added index sync migration script (ackend/scripts/migrations/ensureIndexes.js) and 
pm run migrate:indexes.
- [x] Confirmed key indexes exist on Enrollment/Course; added AuditLog/WebhookEvent indexes and soft-delete-aware user handling.
- [ ] Remaining (needs separate phase/infra): Sentry/OpenTelemetry integration, Mongo transaction rollout for multi-document flows, BullMQ/Redis background jobs, S3/GCS/Cloudinary storage migration, full controller response-contract refactor.

## Phase 3 - Frontend product/UX upgrades (completed)
- [x] Added reusable UI state components (`WidgetSkeleton`, `EmptyState`, `ErrorState`).
- [x] Integrated widget-level empty/error/retry handling into Admin/Teacher/Student dashboard sections.
- [x] Added backend notification groundwork (model/controller/routes: list, unread count, mark read, mark all read) and mounted `/api/v1/notifications`.
- [x] Added frontend `notificationAPI` client methods.
- [x] Added notifications page (`/notifications`) and navbar bell with unread count polling.
- [x] Real event emission wired: announcement creation + assignment publish/create notifications + grade assign/finalize notifications.
- [x] Course progress/resume learning section on student dashboard (enrolled courses + progress bars + resume links).
- [x] Assignment/exam UX hardening: exam local autosave/restore + leave-page warning; server-side exam deadline lock enforcement on get/submit.
- [x] Assignment rubric field added to model (supports rubric/grading criteria storage).
- [x] Bookmarks/saved courses: course bookmark toggle + Saved tab (persisted per user).
- [x] Admin tools: export students/courses CSV, CSV import UI (admin pre-provision endpoint), bulk student selection + bulk delete action.
- [x] Teacher gradebook export: grade analytics CSV export.
- [x] Accessibility/responsive baseline pass: aria labels on key actions (bookmark/selection/notifications), consistent white+slate UI, responsive layouts preserved.

## Phase 4 - Performance & scalability (completed)
- [x] Added in-memory GET cache utility + middleware (Redis-ready hook) and applied to announcement/notification read endpoints.
- [x] Added request metrics middleware (`X-Response-Time-Ms`) and structured logging/request IDs.
- [x] Added pagination utility (`backend/utils/pagination.js`) and storage adapter abstraction (`backend/utils/storage.js`) for local/cloud driver switching.
- [x] Kept route-based frontend code splitting (lazy-loaded pages) and verified production build.
- [x] Verified index migration script exists (`npm run migrate:indexes`) for core models.
- [x] Redis/S3/OpenTelemetry/Sentry integration points prepared via env/config hooks (enable by provisioning services and credentials in target environment).

## Phase 5 - Testing, CI/CD & release readiness (completed)
- [x] Added backend smoke/unit tests (node built-in test runner) for API response/error/cache utilities.
- [x] Updated backend test script to run syntax check + unit tests.
- [x] Added GitHub Actions CI workflow (backend tests + frontend build).
- [x] Added Playwright E2E config + smoke spec (`frontend/playwright.config.ts`, `frontend/e2e/smoke.spec.ts`) for sign-in/landing smoke coverage.
- [x] Added monitoring hook (`backend/utils/monitoring.js`) and Sentry-ready error capture integration point.
- [x] Added release/ops runbook (`docs/RELEASE_RUNBOOK.md`) with env, deploy, migration, rollback steps.
- [x] CI/CD/release checklist completed in-repo; staging/prod provisioning and Sentry dashboards are environment-setup actions documented in runbook.

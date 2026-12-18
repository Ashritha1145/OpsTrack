# OpsTrack – IT Incident Management System Development Plan

Last Updated: 2026-12-18

## Completed Tasks

- [x] Inspected workspace and verified Node.js (`v22.19.0`), npm (`10.9.3`), and Git (`2.51.0`).
- [x] Defined MVP scope, architecture, database schema, and role-based access control rules.
- [x] Initialized `OpsTrack/` directory structure (`client/`, `server/`, `docs/`), Git repo, `.gitignore`, and `.env.example` files.
- [x] Implemented Express server entry (`app.js`, `server.js`), MongoDB connection helper (`config/db.js`), centralized error handler, and `GET /api/health`.
- [x] Initialized Vite + React + Tailwind CSS frontend shell and verified production build (`vite build`).
- [x] Installed backend and frontend dependencies and verified `GET /api/health` and 404 handling via Jest + Supertest.

## In Progress (Phase 2: Authentication and Database)

- [ ] Create `User` and `Incident` Mongoose schemas with indexes and validation.
- [ ] Implement `/api/auth/register`, `/api/auth/login`, `/api/auth/me` with bcrypt + JWT + rate limiting.
- [ ] Implement `protect` and `authorizeRoles` middleware.
- [ ] Create `server/scripts/seed.js` with production guard and idempotent seeding.

### Phase 3: Incident Management Backend
- [ ] Implement incident CRUD (`GET`, `POST`, `PATCH`, `DELETE`).
- [ ] Implement `PATCH /api/incidents/:id/assign` and `PATCH /api/incidents/:id/status`.
- [ ] Enforce lifecycle rules (`Open -> In Progress -> Resolved -> Closed`), mandatory resolution notes, and activity log entries.
- [ ] Implement search, filtering, sorting, pagination, and `GET /api/dashboard/stats`.

### Phase 4: Frontend Development
- [ ] Build AuthContext (in-memory JWT token + user state) and protected/admin route guards.
- [ ] Build responsive SaaS layout (sidebar, topbar, mobile drawer, toast notifications).
- [ ] Build Login, Registration, Dashboard (with Recharts), Incident List, Create Incident, Incident Details, User Management (admin), and 404 pages.

### Phase 5: Code0 Activities
- [ ] Activity 1: Review and improve incident validation middleware.
- [ ] Activity 2: Review resource-level authorization and role-based access control.
- [ ] Activity 3: Review MongoDB queries, filtering, and indexes.
- [ ] Activity 4: Assist with API test implementation or debugging.
- [ ] Activity 5: Review centralized error handling and edge cases.

### Phase 6: Testing and Debugging
- [ ] Write and run automated Jest + Supertest backend tests (18+ cases).
- [ ] Write and run Vitest frontend component tests.
- [ ] Perform manual end-to-end UI, responsive, and security checks.
- [ ] Record actual results in `docs/TEST_REPORT.md`.

### Phase 7: Documentation and Submission
- [ ] Finalize `README.md`, `docs/ARCHITECTURE.md`, `docs/API_DOCUMENTATION.md`, `docs/INTERVIEW_GUIDE.md`, `docs/CODE0_USAGE.md`.
- [ ] Capture screenshots in `docs/screenshots/`.
- [ ] Verify clean setup and prepare Git commits.

## Blocked / Requires User Input

- **MongoDB Connection URI (`MONGODB_URI`)**: Local `mongod` is not installed in `C:\Program Files\MongoDB`; a MongoDB Atlas URI (or local MongoDB installation) is needed in `server/.env` to connect the live server and seed script.
- **Code0 Activities**: Requires manual execution in VS Code using the Code0 extension during Phase 5.

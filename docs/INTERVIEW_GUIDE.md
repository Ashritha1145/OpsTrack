# OpsTrack – Technical Interview Guide

This guide helps explain every architectural, security, database, and testing decision in **OpsTrack** clearly during a technical interview.

---

## 1. Core Concepts Explained Simply

- **Why this project was selected:** Small IT operations teams often track outages in scattered spreadsheets or chat threads, losing ownership and audit trails. OpsTrack models a streamlined ITSM (IT Service Management) incident lifecycle inspired by enterprise tools like ServiceNow, focused on clear accountability (`Open -> In Progress -> Resolved -> Closed`).
- **The practical problem it solves:** Centralizes incident intake, priority triage, engineer assignment, mandatory resolution documentation, role-based access control, and live operational metrics in one web dashboard.
- **Why MERN was selected:** JavaScript across MongoDB, Express, React, and Node.js enables a single language from UI to database, fast JSON API serialization, flexible document storage for embedded activity logs, and clean component reuse.
- **How frontend and backend communicate:** React components call helper functions in `client/src/api/endpoints.js`, which use a configured Axios client (`axiosClient.js`). Axios attaches the `Authorization: Bearer <token>` header on outgoing requests and catches `401` responses globally to clear expired sessions. Express routes the request through security, authentication, validation, and controller layers and returns a consistent `{ success, message, data }` JSON payload.
- **How MongoDB stores incident information:** `User` documents store normalized account records (`email` unique index, `password` hash with `select: false`, `role`). `Incident` documents store core metadata (`incidentNumber` unique index, `category`, `priority`, `status`), ObjectId references (`reportedBy`, `assignedTo`) populated via Mongoose `.populate()`, and an embedded `activityLog` array so audit history loads in a single read.
- **How authentication works:** On registration or login, the server verifies credentials and signs a JWT (`sub` = user ID, `role`, expiration `JWT_EXPIRES_IN`). Subsequent requests include `Authorization: Bearer <token>`, which `protect` verifies using `jwt.verify()` and loads the user from MongoDB.
- **How JWT works:** A JSON Web Token has three base64url parts (`Header.Payload.Signature`) signed with `HMAC-SHA256` using `JWT_SECRET`. The server does not need to store session state in memory; instead, it verifies the signature and expiration timestamp on each request.
- **Authentication vs. Authorization:**
  - *Authentication* answers **"Who are you?"** (handled by `login` + `protect` JWT verification).
  - *Authorization* answers **"What are you allowed to do?"** (handled by `authorizeRoles('admin')` and resource-level checks like verifying `reportedBy` or `assignedTo`).
- **How passwords are secured:** Passwords require at least 8 characters, are hashed before saving in `User.js`'s `pre('save')` hook using `bcryptjs` with a per-user salt (`genSalt(10)`), have `select: false` so queries never fetch them accidentally, and are stripped in `toJSON`.
- **How RBAC works:** Public `/api/auth/register` hardcodes `role: 'user'` to prevent privilege escalation. Admin-only endpoints (`GET /api/users`, `PATCH /api/incidents/:id/assign`, `DELETE /api/incidents/:id`, and closing resolved incidents) enforce `req.user.role === 'admin'` on the backend—never trusting frontend UI hiding alone.
- **How resource ownership is verified:** Standard users can only view incidents where `reportedBy` or `assignedTo` matches `req.user._id`. Only the reporter of an `Open` incident can edit `title`/`description`/`category`; only the `assignedTo` user (or `admin`) can move an incident to `In Progress` or `Resolved`.
- **How status transitions are validated:** `ALLOWED_STATUS_TRANSITIONS` defines a strict directed graph (`Open -> In Progress -> Resolved -> Closed`). Any transition not in the allowed array for the current state is rejected with `400 Bad Request`. Resolving requires non-empty `resolutionNotes`, and `Closed` incidents reject all edits.
- **How search and filtering work:** `GET /api/incidents` builds a dynamic MongoDB `$and` filter combining the user's RBAC scope, exact matches for `priority`/`status`/`category`, and a regex-escaped case-insensitive `$or` search across `incidentNumber`, `title`, `description`, and `category`, followed by `.sort()`, `.skip()`, and `.limit()`.
- **How dashboard statistics are calculated:** `GET /api/dashboard/stats` uses MongoDB's Aggregation Pipeline (`$match` for role scope + `$facet` with `$group` stages) to compute totals by status, priority, and category in one database round-trip alongside the 5 most recent accessible incidents.
- **How error handling works:** Controllers forward errors via `next(error)` to `errorHandler.js`, which maps `AppError`, Mongoose `CastError`/`ValidationError`/`11000`, JWT errors, and malformed JSON into uniform `{ success: false, message, errors }` responses and hides internal messages for 500 errors in production.
- **How automated tests work:** Backend tests use Jest + Supertest against an isolated test database (`TEST_MONGODB_URI` or `mongodb-memory-server`), clearing collections between tests so test cases stay independent. Frontend tests use Vitest + React Testing Library + jsdom.
- **Security measures implemented:** `helmet` HTTP headers, strict `cors` origin, `express-rate-limit` on `/api/auth/*`, `express-validator` input validation, `validateObjectId`, field allow-listing against mass assignment, regex escaping against ReDoS, bcrypt hashing, JWT expiration, and in-memory frontend token storage.
- **Known limitations:** In-memory JWT clears on full browser refresh (requires re-login); no email/SMS notifications or file attachments; single-assignee model.
- **Future improvements:** `httpOnly` refresh token cookies for persistent sessions without `localStorage`, SLA breach timers, comment threads, and CSV export.

---

## 2. 20 Project-Specific Interview Questions & Concise Answers

1. **Why did you embed `activityLog` inside `Incident` instead of creating a separate `ActivityLog` collection?**
   An incident has a bounded number of lifecycle events, and details views always need the timeline alongside the incident. Embedding avoids joins and makes status updates + audit logging atomic in one `save()`.
2. **How do you prevent a user from registering themselves as an admin?**
   In `authController.register`, the server explicitly passes `role: ROLES.USER` to `User.create()` and ignores any `role` field sent in `req.body`.
3. **Why did you store the JWT in React memory instead of `localStorage`?**
   Any JavaScript running on the page (including an XSS payload) can read `localStorage`. Keeping the token in React state/closure mitigates persisted token theft, with the trade-off of re-authenticating on hard page reload.
4. **How do you prevent mass assignment vulnerabilities on `PATCH /api/incidents/:id`?**
   Standard users are restricted to an explicit allow-list (`title`, `description`, `category`), and any request containing disallowed keys (like `priority` or `assignedTo`) is rejected with `403`.
5. **Why do you escape regex characters in search queries?**
   Passing raw `req.query.search` into `new RegExp()` allows special characters like `(` or `.*` to throw syntax errors or cause ReDoS (Regular Expression Denial of Service). Escaping metacharacters treats search input as literal text.
6. **How does `incidentNumber` stay unique under concurrent creation?**
   It uses `crypto.randomBytes(3)` (16.7M combinations/year) plus a MongoDB unique index and a retry loop that regenerates if MongoDB throws a duplicate-key error (`11000`).
7. **What happens if someone passes an invalid ID like `/api/incidents/123`?**
   `validateObjectId` checks `mongoose.Types.ObjectId.isValid(id)` before hitting the database and returns `400 Bad Request`.
8. **Why does `User.password` have `select: false`?**
   So `User.find()` or `.populate()` never accidentally loads or leaks password hashes; only `login` opts in via `.select('+password')`.
9. **Can an assigned user close their own resolved incident?**
   No. Per ITSM separation of duties, assigned users and admins can move incidents to `In Progress` and `Resolved`, while only `admin` users can transition `Resolved -> Closed`.
10. **What prevents an incident from being resolved without documentation?**
    `updateIncidentStatus` trims `resolutionNotes` (from body or existing record) and returns `400` if empty when transitioning to `Resolved`.
11. **What happens to a `Closed` incident if someone sends a `PATCH` request?**
    Both `updateIncident`, `assignIncident`, and `updateIncidentStatus` check `incident.status === 'Closed'` early and reject modifications with `400`.
12. **How does `GET /api/dashboard/stats` compute multiple breakdowns efficiently?**
    It uses MongoDB's `$facet` aggregation stage so total count, `byStatus`, `byPriority`, and `byCategory` are computed in a single database scan after `$match`.
13. **Why did you separate `createApp()` in `app.js` from `server.js`?**
    Supertest can import `createApp()` and test routes directly without calling `app.listen()` or connecting to the development database.
14. **How does the Axios response interceptor handle expired JWTs?**
    When a protected API returns `401` (excluding `/auth/login` and `/auth/register`), the interceptor invokes `AuthContext`'s `logout()` handler to clear the session and trigger redirect to `/login`.
15. **How do you ensure standard users cannot see other users' private incidents?**
    `listIncidents` and `getDashboardStats` apply `{ $or: [{ reportedBy: req.user._id }, { assignedTo: req.user._id }] }` whenever `req.user.role !== 'admin'`, and `getIncidentById` runs `canUserAccessIncident`.
16. **How does `seed.js` avoid breaking production or duplicating data?**
    It immediately exits if `NODE_ENV === 'production'`, avoids `deleteMany`, and checks existing emails and deterministic `INC-2026-SEEDXX` numbers before inserting.
17. **Why use `bcryptjs` instead of `SHA-256` for passwords?**
    `SHA-256` is fast and vulnerable to GPU brute-forcing. `bcryptjs` is intentionally slow (configurable cost factor) and automatically embeds a unique salt per password.
18. **How do you handle Mongoose validation or duplicate key errors cleanly?**
    `errorHandler.js` inspects `err.name` (`ValidationError`, `CastError`, `JsonWebTokenError`) and `err.code === 11000` and translates them into `400`, `401`, or `409` JSON responses.
19. **Why use `express-rate-limit` only on `/api/auth` routes?**
    Auth endpoints are targets for credential-stuffing and brute-force attacks; rate limiting protects them without throttling legitimate dashboard or incident browsing.
20. **How would you scale OpsTrack if incident volume grew 100x?**
    Add compound indexes aligned with top filter queries, move `activityLog` to a capped/paginated audit collection if logs grow large per ticket, add server-side caching for dashboard aggregates, and switch auth to short-lived access tokens + `httpOnly` refresh cookies.

---

## 3. Two-Minute Live Demo Script

1. **Introduction (15s):** "OpsTrack is a MERN-stack IT Incident Management System designed for small IT teams to report, triage, assign, and resolve incidents with full auditability and role-based access control."
2. **Standard User Flow (35s):** "I'll sign in as a standard user (`alice@opstrack.local`). On the Dashboard, Alice only sees KPIs and Recharts graphs for incidents she reported or was assigned. Let's open **Report Incident**, create a High-priority Network incident, and see it get a unique `INC-2026-XXXXXX` ID in `Open` status with an initial activity log entry."
3. **Admin Triage & Assignment (30s):** "Now I'll sign in as the Administrator. Notice the global dashboard totals and the Admin-only **Users** directory. Opening Alice's incident, I'll assign it to Bob."
4. **Resolution & Lifecycle Enforcement (30s):** "Signing in as Bob, the assignee sees the **Start Investigation** action (`Open -> In Progress`). When marking it **Resolved**, resolution notes are mandatory—empty notes are rejected both on the UI and API. Finally, the Admin reviews the resolution notes and closes the incident (`Resolved -> Closed`), locking further edits and preserving the complete timeline."
5. **Wrap-up (10s):** "All lifecycle rules, ownership checks, and aggregations are covered by automated Jest/Supertest API tests and Vitest frontend checks."

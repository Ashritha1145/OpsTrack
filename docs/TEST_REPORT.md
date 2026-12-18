# OpsTrack – Test Report

Last Updated: 2026-12-18

---

## 1. Automated Backend Tests (`Jest + Supertest + MongoMemoryServer`)

- **Command Executed:** `npm test` (`jest --runInBand --forceExit`) in `server/`
- **Isolated Database:** `MongoMemoryServer` (MongoDB 7.0.24, collections cleared between tests)
- **Result Summary:** **3 passed, 3 total suites | 16 passed, 16 total tests** (`40.185 s`)

| Test Case ID | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| API-01 | Health check (`GET /api/health`) | `200 OK`, `status: "ok"`, DB state reported | Returned `200 OK` with expected payload | Pass |
| API-02 | Unknown API route (`GET /api/does-not-exist`) | `404 Not Found` JSON error envelope | Returned `404` with `success: false` | Pass |
| AUTH-01 | Successful user registration & role lock (`POST /api/auth/register`) | `201 Created`, normalized email, `role: "user"` even if `role: "admin"` sent, no password in body | Passed all assertions | Pass |
| AUTH-02 | Duplicate email registration rejection | `409 Conflict` with `success: false` | Returned `409` on case-insensitive duplicate email | Pass |
| AUTH-03 | Invalid registration data rejection | `400 Bad Request` with validation `errors` array | Returned `400` with field errors | Pass |
| AUTH-04 | Successful login (`POST /api/auth/login`) | `200 OK`, JWT returned, password omitted | Returned `200 OK` with token and user profile | Pass |
| AUTH-05 | Invalid login credentials rejection | `401 Unauthorized` | Returned `401` | Pass |
| AUTH-06 | Unauthorized `/api/auth/me` access vs authenticated access | `401` without token, `200` with valid Bearer JWT | Passed both assertions | Pass |
| AUTH-07 | Admin-only user directory (`GET /api/users`) | `403` for standard user, `200` for admin without passwords | Passed both assertions | Pass |
| INC-01 | Incident creation (`POST /api/incidents`) | `201`, server sets `status: "Open"`, `INC-YYYY-XXXXXX`, `reportedBy`, initial `activityLog` | Passed all assertions | Pass |
| INC-02 | Invalid incident payload & invalid ObjectId | `400 Bad Request` for both | Returned `400` for invalid payload and malformed ID | Pass |
| INC-03 | Incident retrieval & ownership restrictions | Reporter views/edits open incident (`200`); unrelated user gets `403`; reporter priority edit gets `403` | Passed all assertions | Pass |
| INC-04 | Admin assignment vs unauthorized assignment | Standard user assignment returns `403`; admin assignment returns `200` and grants assignee read access | Passed all assertions | Pass |
| INC-05 | Lifecycle transitions, mandatory resolution notes, admin-only close, closed lock | Rejects skip (`400`), unassigned progress (`403`), empty notes (`400`), user close (`403`), closed edit (`400`); allows valid progression and sets `resolvedAt` | Passed all assertions | Pass |
| INC-06 | Admin-only deletion (`DELETE /api/incidents/:id`) | Standard user gets `403`; admin gets `200`; subsequent `GET` returns `404` | Passed all assertions | Pass |
| INC-07 | Search, filtering, pagination & role-scoped dashboard stats | Search/filter query returns matching slice; `user` gets personal stats; `admin` gets global stats | Passed all assertions | Pass |

---

## 2. Automated Frontend Tests (`Vitest + React Testing Library`)

- **Command Executed:** `npm test` (`vitest run`) in `client/`
- **Result Summary:** **1 passed, 1 total file | 5 passed, 5 total tests** (`18.86 s`)

| Test Case ID | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| FE-01 | Empty login form client validation | Displays email and password error messages | Errors rendered in DOM | Pass |
| FE-02 | Show/hide password toggle | Switches input `type` between `password` and `text` | Toggled as expected | Pass |
| FE-03 | Registration confirm password mismatch | Displays mismatch validation message | Error rendered in DOM | Pass |
| FE-04 | `ProtectedRoute` unauthenticated redirect | Redirects `/dashboard` to `/login` when unauthenticated | Redirected cleanly | Pass |
| FE-05 | Priority/Status badges and 404 fallback | Renders badge labels and 404 view | Rendered cleanly | Pass |

- **Frontend Production Build (`npm run build` / `vite build`):** Passed (`2076 modules transformed`, built in `35.66 s`).

---

## 3. Manual End-to-End Frontend & Security Checks

> Pending live `MONGODB_URI` configuration in `server/.env`, database seeding (`npm run seed`), and browser walkthrough.

| Test Case ID | Workflow / Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| E2E-01 | Registration & Login UI | New user registers, signs in, navigates to Dashboard | Pending live DB | Not Run |
| E2E-02 | Protected & Admin Route Guards | Unauthenticated user redirected to `/login`; standard user redirected from `/users` | Pending live DB | Not Run |
| E2E-03 | Create Incident & Validation Feedback | Creates incident, shows toast, navigates to details | Pending live DB | Not Run |
| E2E-04 | Incident Details & Activity Timeline | Renders metadata and chronological timeline | Pending live DB | Not Run |
| E2E-05 | Administrator Assignment | Admin assigns ticket to user; assignee sees ticket | Pending live DB | Not Run |
| E2E-06 | Status Updates & Mandatory Resolution Notes | Empty notes blocked; valid notes resolve incident and set `resolvedAt` | Pending live DB | Not Run |
| E2E-07 | Search, Filters & Pagination | Live search and dropdown filters update table and pagination | Pending live DB | Not Run |
| E2E-08 | Dashboard Live Aggregation | KPI cards and Recharts graphs update after incident changes | Pending live DB | Not Run |
| E2E-09 | Logout & Mobile Responsiveness | Sign out clears memory token; sidebar drawer works on mobile viewports | Pending live DB | Not Run |
| E2E-10 | Error & Empty States | Empty filters show clear state; server errors show retry banner | Pending live DB | Not Run |

---

## 4. Bugs Identified and Fixed During Development

1. **Missing `ComSpec` in Windows shell environment during `npm install`:** Package postinstall scripts failed with `ERR_INVALID_ARG_TYPE` (`file` undefined). Fixed by setting `ComSpec=C:\Windows\System32\cmd.exe` in command execution.
2. **Mongoose duplicate schema index warning:** `User.js` and `Incident.js` declared both `unique: true` on field definitions and explicit `schema.index(..., { unique: true })`. Removed the redundant `schema.index` lines.

---

## 5. Known Limitations

- **In-memory JWT persistence:** Tokens are stored in React memory (`AuthContext`) rather than `localStorage` for XSS protection; a full browser page reload requires signing in again.
- **No attachments or notifications:** Incident tickets store text descriptions and resolution notes only; email/Slack notifications and file uploads are out of MVP scope.
- **Single assignee per incident:** An incident can be assigned to one engineer at a time.

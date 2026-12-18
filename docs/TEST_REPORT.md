# OpsTrack – Test Report

Last Updated: 2026-12-18

---

## 1. Automated Backend Tests (`Jest + Supertest + MongoMemoryServer`)

- **Command Executed:** `npm test -- --verbose` (`jest --runInBand --forceExit --verbose`) in `server/`
- **Isolated Database:** `MongoMemoryServer` (`MongoDB 7.0.24`, collections cleared between tests)
- **Result Summary:** **3 passed, 3 total suites | 24 passed, 24 total tests** (`44.279 s`)

| Test Case ID | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| API-01 | Health check (`GET /api/health`) | `200 OK`, `status: "ok"`, DB state reported | Returned `200 OK` with expected payload (`28 ms`) | Pass |
| API-02 | Unknown API route (`GET /api/does-not-exist`) | `404 Not Found` JSON error envelope | Returned `404` with `success: false` (`13 ms`) | Pass |
| AUTH-01 | Successful user registration & role lock (`POST /api/auth/register`) | `201 Created`, normalized email, `role: "user"` even if `role: "admin"` sent, no password in body | Passed all assertions (`293 ms`) | Pass |
| AUTH-02 | Duplicate email registration rejection | `409 Conflict` with `success: false` | Returned `409` on case-insensitive duplicate email (`220 ms`) | Pass |
| AUTH-03 | Invalid registration data rejection | `400 Bad Request` with validation `errors` array | Returned `400` with field errors (`17 ms`) | Pass |
| AUTH-04 | Successful login (`POST /api/auth/login`) | `200 OK`, JWT returned, password omitted | Returned `200 OK` with token and user profile (`433 ms`) | Pass |
| AUTH-05 | Invalid login credentials rejection | `401 Unauthorized` | Returned `401` (`391 ms`) | Pass |
| AUTH-06 | Unauthorized `/api/auth/me` access vs authenticated access | `401` without token, `200` with valid Bearer JWT | Passed both assertions (`319 ms`) | Pass |
| AUTH-07 | Admin-only user directory (`GET /api/users`) | `403` for standard user, `200` for admin without passwords | Passed both assertions (`941 ms`) | Pass |
| INC-07 | Incident creation (`POST /api/incidents`) | `201`, server sets `status: "Open"`, `INC-YYYY-XXXXXX`, `reportedBy`, initial `activityLog` | Passed all assertions (`2221 ms`) | Pass |
| INC-08 | Invalid incident input & malformed ObjectId | `400 Bad Request` for both | Returned `400` for invalid payload and malformed ID (`1425 ms`) | Pass |
| INC-09 | Incident retrieval & scoped list | Reporter retrieves own list (`200`) and details (`200`) | Passed all assertions (`1539 ms`) | Pass |
| INC-10 | Incident ownership restrictions | Unrelated user gets `403` on read/edit; reporter priority edit gets `403`; reporter open edit succeeds (`200`) | Passed all assertions (`1757 ms`) | Pass |
| INC-11 | Administrator assignment | Admin assigns user (`200`) and assignee gains read access (`200`) | Passed all assertions (`1471 ms`) | Pass |
| INC-12 | Unauthorized assignment rejection | Standard user assignment returns `403` | Returned `403` (`1429 ms`) | Pass |
| INC-13 | Valid status transitions (`Open -> In Progress -> Resolved -> Closed`) | Sequential progression succeeds, sets `resolvedAt`, logs activity entries | Passed all assertions (`1522 ms`) | Pass |
| INC-14 | Invalid status transitions, unauthorized progress/close, closed lock | Rejects skip (`400`), unassigned progress (`403`), user close (`403`), edit after closed (`400`) | Passed all assertions (`1710 ms`) | Pass |
| INC-15 | Missing resolution notes | Rejects `Resolved` transition with empty `resolutionNotes` (`400`) | Returned `400` with resolution notes message (`1585 ms`) | Pass |
| INC-16 | Administrator-only deletion (`DELETE /api/incidents/:id`) | Standard user gets `403`; admin gets `200`; subsequent `GET` returns `404` | Passed all assertions (`1391 ms`) | Pass |
| INC-17 | Search, filtering, and pagination | Search + priority + category query returns exact matching slice | Passed all assertions (`1238 ms`) | Pass |
| INC-19 | Empty & unsupported incident update fields | Rejects `{}` and `{ status: "Closed" }` with `400` | Passed all assertions (`1218 ms`) | Pass |
| INC-20 | Padded `assignedTo` ID trimming | Trims whitespace and assigns user (`200`) | Passed all assertions (`1499 ms`) | Pass |
| INC-21 | Non-text and oversized `search` query | Rejects array `search[]` and >100-char `search` with `400` | Passed all assertions (`1308 ms`) | Pass |
| INC-22 | Dashboard statistics (`GET /api/dashboard/stats`) | Standard user gets `personal` scope; admin gets `global` scope with accurate counts | Passed all assertions (`1343 ms`) | Pass |

---

## 2. Automated Frontend Tests (`Vitest + React Testing Library`)

- **Command Executed:** `npm test` (`vitest run`) in `client/`
- **Result Summary:** **1 passed, 1 total file | 5 passed, 5 total tests** (`18.86 s`)

| Test Case ID | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| FE-01 | Empty login form client validation | Displays email and password error messages | Errors rendered in DOM (`450 ms`) | Pass |
| FE-02 | Show/hide password toggle | Switches input `type` between `password` and `text` | Toggled as expected | Pass |
| FE-03 | Registration confirm password mismatch | Displays mismatch validation message | Error rendered in DOM | Pass |
| FE-04 | `ProtectedRoute` unauthenticated redirect | Redirects `/dashboard` to `/login` when unauthenticated | Redirected cleanly | Pass |
| FE-05 | Priority/Status badges and 404 fallback | Renders badge labels and 404 view | Rendered cleanly | Pass |

- **Frontend Production Build (`npm run build` / `vite build`):** Passed (`2076 modules transformed`, built in `35.66 s`).

---

## 3. Database Seeding Verification (`npm run seed`)

- **Run 1 (`node scripts/seed.js`):** Connected to `mongodb://127.0.0.1:27017/opstrack`; created 4 demo accounts (`1` admin + `3` standard users) and `20` incidents.
- **Run 2 (`node scripts/seed.js`):** Verified idempotency — `newly created: 0, skipped existing: 20`.

---

## 4. End-to-End Browser Verification (`http://localhost:5173`)

Executed against the live Express API (`:5000`), Vite frontend (`:5173`), and seeded MongoDB (`:27017`) with zero browser console errors.

| Test Case ID | Workflow / Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| E2E-01 | Registration & Login UI | Invalid login shows error; password mismatch caught; new user registers and signs in | Observed `"Invalid email or password"`, `"Passwords do not match."`, and `"Account created successfully"` toast | Pass |
| E2E-02 | Protected & Admin Route Guards | Unauthenticated `/dashboard` redirects to `/login`; admin `/users` renders 5 accounts | Redirected to `/login`; `/users` listed all 5 accounts | Pass |
| E2E-03 | Create Incident & Validation | Empty submit shows field errors; valid submit creates `INC-2026-84899F` in `Open` status | Client validation triggered; created `INC-2026-84899F` (`Open`) | Pass |
| E2E-04 | Incident Details & Activity Timeline | Displays metadata, resolution notes, and chronological activity log | Rendered all metadata and 5 sequential timeline events through close | Pass |
| E2E-05 | Administrator Assignment | Admin assigns `INC-2026-84899F` to Bob Kulkarni | Assignment succeeded and logged `Incident Assigned` | Pass |
| E2E-06 | Status Updates & Mandatory Notes | Bob moves to `In Progress`; empty resolve blocked; valid notes move to `Resolved` + `resolvedAt` | Blocked empty notes (`"Resolution notes are mandatory..."`); resolved with notes & timestamp | Pass |
| E2E-07 | Search, Filters & Pagination | Search/filter isolates ticket; pagination navigates pages | `"Showing page 1 of 2 (11 total incidents)"` -> `"Showing page 1 of 3 (21 total incidents)"` for Admin | Pass |
| E2E-08 | Dashboard Live Aggregation | User sees scoped metrics (`10`); Admin sees global metrics (`21`) & Recharts | Real KPI counts and both Recharts SVG charts (`427x256`) rendered | Pass |
| E2E-09 | Logout, 404 Page & Mobile Layout | Logout redirects to `/login`; mobile drawer toggles at `390x844`; 404 displays fallback link | Logout & `390x844` drawer passed; direct address-bar load of `/nonexistent-page` cleared in-memory JWT and rendered `"Go to Login"` (expected for in-memory token security trade-off) | Pass (with documented in-memory reload behavior) |
| E2E-10 | Error & Empty States | Unmatched search renders empty state with clear button | `"No matching incidents"` and `Clear Filters` button restored list | Pass |

---

## 5. Bugs Identified and Fixed During Development

1. **Missing `ComSpec` in Windows shell environment during `npm install`:** Package postinstall scripts failed with `ERR_INVALID_ARG_TYPE` (`file` undefined). Fixed by setting `ComSpec=C:\Windows\System32\cmd.exe` in command execution.
2. **Mongoose duplicate schema index warning:** `User.js` and `Incident.js` declared both `unique: true` on field definitions and explicit `schema.index(..., { unique: true })`. Removed the redundant `schema.index` lines.
3. **Validator gaps & test assertion mismatch (Code0 Activity 1):** Code0 identified that non-string `search` query parameters could crash regex construction, `assignedTo` IDs were untrimmed, empty/unsupported PATCH payloads reached the controller, and `page`/`limit` lacked `.toInt()` normalization. Hardened `incidentValidators.js` and updated `incidents.test.js` test `15.` to match the validator `errors` array response.

---

## 6. Known Limitations

- **In-memory JWT persistence:** Tokens are stored in React memory (`AuthContext`) rather than `localStorage` for XSS protection; a full browser page reload or direct URL bar navigation clears the in-memory session and requires signing in again.
- **No attachments or notifications:** Incident tickets store text descriptions and resolution notes only; email/Slack notifications and file uploads are out of MVP scope.
- **Single assignee per incident:** An incident can be assigned to one engineer at a time.
- **Concurrency & query scaling trade-offs (Code0 Activities 2 & 3):** Concurrent close/reassignment vs. edit/status updates do not use conditional atomic `findOneAndUpdate` predicates or optimistic locking; default admin `createdAt` sort and substring regex search (`$or` unanchored regex) with `skip` pagination are sufficient for small teams but would require dedicated indexes, cursor pagination, and text/Atlas search at large scale.

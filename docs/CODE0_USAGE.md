# Code0 AI Development Tool Usage Log

This document records genuine development activities performed using the **Code0 VS Code Extension** during the development of **OpsTrack – IT Incident Management System**, kept separate from Antigravity assistance.

> Three genuine Code0 review and implementation activities were completed in VS Code on 2026-12-18 (meeting the 3–5 activity requirement). Activities 4 and 5 remain optional/not executed.

---

## Activity 1: Review and Improve Incident Validation Middleware

- **Activity title:** Incident validation review and middleware hardening
- **Date:** 2026-12-18
- **Development problem:** Ensure request validation for incident listing, updating, assignment, and resolution catches non-string query parameters, untrimmed ObjectIds, empty or unsupported update fields, blank resolution notes, and unnormalized pagination values.
- **Files involved:**
  - `server/src/validators/incidentValidators.js`
  - `server/tests/incidents.test.js`
- **Review focus / prompt theme:** Audit `incidentValidators.js` for input validation edge cases, non-string `search` values, assignment ID trimming, update payload allow-listing, resolution notes checks, and pagination normalization.
- **Code0's actual findings & recommendations:**
  - `GET /api/incidents` `search` query parameter could be passed as a non-string (e.g., array `search[]=...`) and crash regex construction in the controller.
  - `assignedTo` in `assignIncidentValidator` was not trimmed before ObjectId validation.
  - `PATCH /api/incidents/:id` allowed empty `{}` payloads or unsupported fields before reaching the controller, and optional `title`/`description` values needed explicit `.notEmpty()` checks after trimming.
  - Transitioning to `Resolved` required non-blank `resolutionNotes` validation at the validator layer.
  - `page` and `limit` query parameters were validated as integers without `.toInt()` normalization.
- **Changes accepted or rejected:**
  - **Accepted & implemented in `server/src/validators/incidentValidators.js`:** Added object/non-empty/editable-field allow-list check (`['title', 'description', 'category', 'priority']`) and `.notEmpty()` on optional `title`/`description`; added `.trim()` on `assignedTo`; added custom `Resolved` non-blank `resolutionNotes` check and `.bail()` before trimming; added `.toInt()` normalization on `page`/`limit` and `.isString().bail().trim().isLength({ max: 100 })` on `search`.
  - **Added tests in `server/tests/incidents.test.js`:** Added test cases `19.` (empty & unknown update fields), `20.` (padded `assignedTo` ID trimming), and `21.` (non-text array `search` and >100-char `search`), and updated test `15.` to assert the validator `errors` array shape.
- **What I independently verified:**
  - First test run exposed an outdated assertion in test `15.` (`res.body.message` vs `res.body.errors` after validation moved to `express-validator`). Updated the assertion and re-ran the isolated `MongoMemoryServer` test suite (`15 tests, 1 suite` passed in `incidents.test.js`), followed by the full project suite.
- **Verification command or test:** `npm test` in `server/` (`jest --runInBand --forceExit`)
- **Final outcome:** Accepted and merged; incident validation now rejects malformed, empty, oversized, and mass-assignment payloads consistently at the middleware boundary.
- **Evidence or screenshot, if available:** Diff in `server/src/validators/incidentValidators.js` and `server/tests/incidents.test.js`.

---

## Activity 2: Review Resource-Level Authorization and Role-Based Access Control

- **Activity title:** JWT, roles, and incident authorization security review
- **Date:** 2026-12-18
- **Development problem:** Verify that JWT authentication, role-based middleware, and controller-level ownership/status checks contain no privilege escalation, IDOR, or concurrency gaps.
- **Files involved:**
  - `server/src/middleware/authMiddleware.js`
  - `server/src/controllers/incidentController.js`
  - `server/src/routes/incidentRoutes.js`
- **Review focus / prompt theme:** Audit JWT verification, role enforcement, and resource-level authorization across `authMiddleware.js`, `incidentRoutes.js`, and `incidentController.js`.
- **Code0's actual findings & recommendations:**
  - Initial security pass reported no JWT or route-level authorization vulnerabilities.
  - A focused follow-up review identified two controller **time-of-check/time-of-use (TOCTOU)** race-condition risks:
    1. A concurrent close operation could race with an in-flight incident edit (`updateIncident`).
    2. Concurrent reassignment or closure could make an assignee's status authorization check stale in `updateIncidentStatus`.
  - **Recommendation:** Use conditional atomic MongoDB updates (`findOneAndUpdate` with status/assignee predicates) or optimistic concurrency control (`__v` version checks).
- **Changes accepted or rejected:**
  - **Documented for post-MVP hardening (no code changes made during this activity):** Given the small-team MVP scope and deadline, controller changes were deferred and recorded in `docs/ARCHITECTURE.md` / `docs/TEST_REPORT.md` as a known concurrency limitation.
- **What I independently verified:**
  - Inspected `authMiddleware.js`, `incidentRoutes.js`, and `incidentController.js` to confirm single-request RBAC, ownership, and closed-incident guards remain intact and tested in `auth.test.js` and `incidents.test.js`.
- **Verification command or test:** No auth/controller code changes were made, and no new concurrency tests were run for these findings.
- **Final outcome:** Confirmed zero JWT or route-level RBAC gaps; documented TOCTOU atomic-update hardening as a future improvement.
- **Evidence or screenshot, if available:** Review summary recorded in this log and `docs/TEST_REPORT.md`.

---

## Activity 3: Review MongoDB Queries, Filtering, and Indexes

- **Activity title:** MongoDB queries, filtering, and index performance review
- **Date:** 2026-12-18
- **Development problem:** Evaluate Mongoose schema indexes, search/filter queries, and pagination efficiency in `User`, `Incident`, `incidentController.js`, and `dashboardController.js`.
- **Files involved:**
  - `server/src/models/Incident.js`
  - `server/src/models/User.js`
  - `server/src/controllers/incidentController.js`
  - `server/src/controllers/dashboardController.js`
- **Review focus / prompt theme:** Review Mongoose indexes, regex search filtering, pagination strategy, and `$facet` dashboard aggregations.
- **Code0's actual findings & recommendations:**
  - The default admin `createdAt` sort lacks a matching leading `{ createdAt: -1 }` index (existing compound indexes lead with `status`, `reportedBy`, or `assignedTo`).
  - Unanchored case-insensitive substring regex search (`new RegExp(escapeRegex(search), 'i')`) cannot leverage standard B-tree indexes efficiently at scale.
  - Deep `.skip()` pagination and exact `countDocuments()` add linear scan work as collection size grows.
  - `User.role` index is low-selectivity (`user` / `admin`) and unused by current application queries.
  - **Recommendations:** Inspect representative `.explain()` query plans, add indexes for measured hot paths, consider text/Atlas search and cursor pagination for large datasets, and drop the `User.role` index if it remains unused.
- **Changes accepted or rejected:**
  - **Documented for post-MVP optimization (no model or controller changes made):** Deferred schema index modifications and cursor pagination to keep the assessment MVP straightforward while documenting the trade-offs.
- **What I independently verified:**
  - Reviewed `server/src/models/User.js`, `server/src/models/Incident.js`, and `server/src/controllers/incidentController.js` and confirmed regex escaping (`escapeRegex`) and `limit` clamping (`max 50`) are active.
- **Verification command or test:** No model or controller changes were made, and no query-plan (`explain`) or load/performance tests were run.
- **Final outcome:** Identified concrete index and query scalability trade-offs for interview discussion and future optimization.
- **Evidence or screenshot, if available:** Review findings documented in this log and `docs/TEST_REPORT.md`.

---

## Activity 4: Assist with API Test Implementation or Debugging

- **Status:** Optional — not executed (3 genuine Code0 activities completed above).

---

## Activity 5: Review Centralized Error Handling and Identify Potential Edge Cases

- **Status:** Optional — not executed (3 genuine Code0 activities completed above).

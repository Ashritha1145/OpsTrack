# OpsTrack – REST API Documentation

Base URL (development): `http://localhost:5000/api`

All responses follow a consistent JSON envelope:

**Success**
```json
{
  "success": true,
  "message": "Action description",
  "data": {}
}
```

**Error**
```json
{
  "success": false,
  "message": "Error summary",
  "errors": [{ "field": "email", "message": "Please provide a valid email address" }]
}
```

---

## 1. Health Check

### `GET /api/health`
- **Auth:** Public
- **Response (`200 OK`):** Returns API status, environment, database connection state (`connected`, `disconnected`, etc.), uptime, and timestamp.

---

## 2. Authentication APIs

### `POST /api/auth/register`
- **Auth:** Public (rate limited)
- **Body:** `{ "name": "Alice Nair", "email": "alice@example.com", "password": "Password123!" }`
- **Rules:** Email is normalized; password must be >= 8 characters; `role` is always set to `user` server-side.
- **Response (`201 Created`):** `{ token, user }` (without password hash).

### `POST /api/auth/login`
- **Auth:** Public (rate limited)
- **Body:** `{ "email": "alice@example.com", "password": "Password123!" }`
- **Response (`200 OK`):** `{ token, user }`.
- **Errors:** `401 Unauthorized` on invalid credentials.

### `GET /api/auth/me`
- **Auth:** Bearer JWT (`protect`)
- **Response (`200 OK`):** `{ user }`.

---

## 3. User APIs

### `GET /api/users`
- **Auth:** Bearer JWT + `admin` role (`protect`, `authorizeRoles('admin')`)
- **Response (`200 OK`):** Read-only list of registered users (`_id`, `name`, `email`, `role`, `createdAt`, `updatedAt`).

---

## 4. Incident APIs

All incident endpoints require `Authorization: Bearer <token>`.

### `GET /api/incidents`
- **Query Parameters:**
  - `search` (string): Case-insensitive regex-escaped search across `incidentNumber`, `title`, `description`, `category`.
  - `priority`: `Critical` | `High` | `Medium` | `Low`
  - `status`: `Open` | `In Progress` | `Resolved` | `Closed`
  - `category`: `Network` | `Hardware` | `Software` | `Security` | `Cloud Infrastructure` | `Database` | `Other`
  - `sortBy`: `createdAt` | `updatedAt` | `priority` | `status` (default `createdAt`)
  - `order`: `asc` | `desc` (default `desc`)
  - `page` (default `1`), `limit` (1–50, default `10`)
- **Visibility Scope:** Admins see all incidents; standard users see only incidents where `reportedBy` or `assignedTo` matches their user ID.
- **Response (`200 OK`):** `{ incidents, pagination: { total, page, limit, totalPages } }`.

### `POST /api/incidents`
- **Body:** `{ "title": "...", "description": "...", "category": "Network", "priority": "High" }`
- **Server Enforcements:** Forces `status: "Open"`, sets `reportedBy` from JWT, generates unique `INC-YYYY-XXXXXX`, and records initial `Incident Created` activity log entry.
- **Response (`201 Created`):** Populated incident document.

### `GET /api/incidents/:id`
- **Auth:** `admin`, `reportedBy`, or `assignedTo`.
- **Response (`200 OK`):** Populated incident document with `activityLog`.
- **Errors:** `400` invalid ObjectId, `403` forbidden, `404` not found.

### `PATCH /api/incidents/:id`
- **Rules:**
  - Rejects `Closed` incidents (`400`).
  - Standard user: must be `reportedBy`, incident must be `Open`, and only `title`, `description`, `category` are permitted (`403` otherwise).
  - Admin: can update `title`, `description`, `category`, `priority`.
  - Appends field-level entries to `activityLog`.

### `PATCH /api/incidents/:id/assign`
- **Auth:** `admin` only (`403` for standard users).
- **Body:** `{ "assignedTo": "<userObjectId>" }`
- **Rules:** Rejects `Closed` incidents (`400`); verifies assignee exists (`404`); records `Incident Assigned` activity log entry.

### `PATCH /api/incidents/:id/status`
- **Body:** `{ "status": "In Progress" | "Resolved" | "Closed", "resolutionNotes": "..." }`
- **Lifecycle Rules:**
  - Only allows `Open -> In Progress -> Resolved -> Closed` (`400` otherwise).
  - `In Progress` and `Resolved`: allowed for `assignedTo` user or `admin` (`403` otherwise).
  - `Resolved`: requires non-empty `resolutionNotes` (`400` if missing) and sets `resolvedAt`.
  - `Closed`: allowed for `admin` only (`403` for standard users).
  - Records status transition in `activityLog`.

### `DELETE /api/incidents/:id`
- **Auth:** `admin` only (`403` for standard users).
- **Response (`200 OK`):** `{ id, incidentNumber }`.

---

## 5. Dashboard API

### `GET /api/dashboard/stats`
- **Auth:** Bearer JWT (`protect`)
- **Scope:** Global (`scope: "global"`) for `admin`; reported/assigned (`scope: "personal"`) for `user`.
- **Response (`200 OK`):** `{ scope, total, open, inProgress, resolved, closed, critical, byStatus, byPriority, byCategory, recentIncidents }`.

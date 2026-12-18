# OpsTrack – System Architecture

## 1. Architectural Overview

OpsTrack uses a modular **client-server MERN architecture** separating presentation, HTTP routing, request validation, authorization, business logic, and MongoDB persistence.

```mermaid
flowchart LR
    User["User Browser (React + Vite)"] -->|"Axios HTTP + Bearer JWT"| Router["Express Router (/api/*)"]
    Router --> Security["Helmet + CORS + Rate Limiter"]
    Security --> Auth["JWT protect & authorizeRoles Middleware"]
    Auth --> Validator["express-validator Middleware"]
    Validator --> Controller["Controllers (Business & Lifecycle Logic)"]
    Controller --> Models["Mongoose Models (User, Incident)"]
    Models --> MongoDB[("MongoDB Database")]
```

## 2. Database Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ INCIDENT : "reports (reportedBy)"
    USER ||--o{ INCIDENT : "resolves (assignedTo)"
    INCIDENT ||--|{ ACTIVITY_LOG : "embeds"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role
        date createdAt
        date updatedAt
    }

    INCIDENT {
        ObjectId _id PK
        string incidentNumber UK
        string title
        string description
        string category
        string priority
        string status
        ObjectId reportedBy FK
        ObjectId assignedTo FK
        string resolutionNotes
        date resolvedAt
        date createdAt
        date updatedAt
    }

    ACTIVITY_LOG {
        ObjectId _id
        string action
        string previousValue
        string newValue
        ObjectId performedBy FK
        date timestamp
    }
```

## 3. Incident Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> Open : "POST /api/incidents (Server sets Open)"
    Open --> InProgress : "PATCH /status (Assigned User or Admin)"
    InProgress --> Resolved : "PATCH /status + Mandatory resolutionNotes (Assigned User or Admin)"
    Resolved --> Closed : "PATCH /status (Admin Only)"
    Closed --> [*] : "Read-only (Locked)"
```

## 4. Key Architectural Decisions

1. **Embedded `activityLog` Subdocuments:** Storing audit events directly inside each `Incident` document avoids multi-collection joins on `GET /api/incidents/:id` and keeps incident history atomic with status/field updates.
2. **In-Memory JWT Storage (`AuthContext`):** The React client stores the Bearer JWT in memory (`AuthContext` + Axios module variable) rather than `localStorage`. This protects tokens from being read by malicious scripts via XSS, with the deliberate MVP trade-off that a full browser page reload requires signing in again (mitigable in future iterations using `httpOnly` refresh cookies).
3. **App Factory Separation (`app.js` vs `server.js`):** Exporting `createApp()` separately from `server.js` allows Jest + Supertest to exercise the full Express middleware and route stack without binding a long-lived production listener.
4. **Collision-Resistant Incident Numbers:** `INC-YYYY-XXXXXX` uses `crypto.randomBytes(3)` (16.7M combinations per year) backed by a MongoDB unique index and a bounded retry loop on duplicate-key (`11000`) errors.
5. **Strict Server-Side RBAC & Ownership Enforcement:** Frontend UI hides unavailable controls for clarity, while the backend enforces every permission (`admin` role, `reportedBy` / `assignedTo` checks, field allow-lists, and valid state transitions) independently.

# OpsTrack – IT Incident Management System

A centralized, full-stack MERN (MongoDB, Express.js, React.js, Node.js) IT incident management platform built for small IT operations teams to report, triage, assign, track, and resolve technical incidents with role-based access control and full audit history.

---

## 1. Practical Problem Statement

Small IT and cloud operations teams frequently track outages and support escalations across ad-hoc chat messages or spreadsheets. This causes lost ownership, inconsistent prioritization, missing resolution documentation, and poor visibility into unresolved critical issues.

## 2. Proposed Solution

**OpsTrack** provides a unified SaaS-style operations console modeled on IT Service Management (ITSM) workflows:
- Every incident receives a unique, collision-resistant ticket ID (`INC-YYYY-XXXXXX`).
- A strict, server-enforced lifecycle (`Open -> In Progress -> Resolved -> Closed`) guarantees accountability.
- Mandatory resolution notes and an embedded activity timeline preserve an audit trail of every change.
- Role-based access control (`user` vs `admin`) protects sensitive administrative actions on the backend and frontend.

---

## 3. Features and Functionality

### Standard User
- Register (always assigned standard `user` role) and log in securely.
- View personal dashboard metrics and charts scoped to reported or assigned incidents.
- Create new incidents with category and priority.
- Search, filter (priority, status, category), and paginate accessible incidents.
- Edit `title`, `description`, and `category` of their own `Open` incidents.
- Move incidents assigned to them from `Open -> In Progress` and `In Progress -> Resolved` (with mandatory resolution notes).
- Inspect full incident metadata and chronological activity history.

### Administrator
- View global dashboard statistics and charts across all incidents.
- View all incidents and read-only registered user directory (`GET /api/users`).
- Assign incidents to registered team members.
- Update incident priority and edit non-closed incidents.
- Close `Resolved` incidents (`Resolved -> Closed`), locking further modifications.
- Delete incidents after explicit confirmation.

---

## 4. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18 (Vite), JavaScript (ES6+), React Router v6, Axios, Tailwind CSS, Lucide React, Recharts, React Context API |
| **Backend** | Node.js, Express.js, Mongoose, JSON Web Token (`jsonwebtoken`), `bcryptjs`, `express-validator`, `dotenv`, `cors`, `helmet`, `express-rate-limit` |
| **Database** | MongoDB (local or MongoDB Atlas) |
| **Testing** | Jest + Supertest + `mongodb-memory-server` (backend API), Vitest + React Testing Library (frontend) |

---

## 5. Application Architecture

```mermaid
flowchart LR
    Client["React + Vite Frontend (AuthContext + Axios)"] -->|"HTTP + Bearer JWT"| Express["Express App (Helmet, CORS, Rate Limiter)"]
    Express --> AuthMW["JWT & RBAC Middleware"]
    AuthMW --> Validators["express-validator Middleware"]
    Validators --> Controllers["Controllers (Lifecycle & Business Rules)"]
    Controllers --> Models["Mongoose Models (User, Incident)"]
    Models --> DB[("MongoDB")]
```

Detailed architectural notes are available in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and endpoint specs in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

---

## 6. Database Design

```mermaid
erDiagram
    USER ||--o{ INCIDENT : "reportedBy"
    USER ||--o{ INCIDENT : "assignedTo"
    INCIDENT ||--|{ ACTIVITY_LOG : "embedded"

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
```

- **Categories:** `Network`, `Hardware`, `Software`, `Security`, `Cloud Infrastructure`, `Database`, `Other`
- **Priorities:** `Critical`, `High`, `Medium`, `Low`
- **Statuses:** `Open`, `In Progress`, `Resolved`, `Closed`

---

## 7. Project Folder Structure

```text
OpsTrack/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── dashboard/
│   │   │   ├── incidents/
│   │   │   └── layout/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── __tests__/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/
│   ├── scripts/
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── screenshots/
│   ├── API_DOCUMENTATION.md
│   ├── ARCHITECTURE.md
│   ├── CODE0_USAGE.md
│   ├── INTERVIEW_GUIDE.md
│   └── TEST_REPORT.md
├── .gitignore
├── DEVELOPMENT_PLAN.md
└── README.md
```

---

## 8. Prerequisites

- **Node.js** >= 20 (tested on `v22.19.0`) and **npm** >= 10
- **MongoDB** (MongoDB Atlas connection string or local MongoDB Community Server)
- **Git**

---

## 9. Setup and Installation

```bash
# 1. Install backend dependencies
cd server
npm install

# 2. Install frontend dependencies
cd ../client
npm install
```

---

## 10. Environment Variable Configuration

Copy `.env.example` to `.env` in both `server/` and `client/` (real `.env` files are excluded by `.gitignore`).

**`server/.env`**
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=<your_mongodb_connection_string>
TEST_MONGODB_URI=
JWT_SECRET=<replace_with_a_strong_random_secret>
JWT_EXPIRES_IN=8h
CLIENT_URL=http://localhost:5173
SEED_ADMIN_NAME=OpsTrack Admin
SEED_ADMIN_EMAIL=admin@opstrack.local
SEED_ADMIN_PASSWORD=<demo_admin_password>
SEED_USER_PASSWORD=<demo_user_password>
```

**`client/.env`**
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 11. Database Seeding

The development seed script creates 1 administrator, 3 standard users, and 20 realistic incidents across all categories, priorities, and lifecycle statuses. It refuses to run when `NODE_ENV=production` and skips records that already exist without deleting unrelated data.

```bash
cd server
npm run seed
```

Demo accounts are configured exclusively via `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and `SEED_USER_PASSWORD` in `server/.env` (never committed to Git).

---

## 12. Running the Application

In two separate terminals:

```bash
# Terminal 1: Start Express API
cd server
npm run dev

# Terminal 2: Start Vite React dev server
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 13. Running Tests

```bash
# Backend API & integration tests (Jest + Supertest + isolated MongoMemoryServer)
cd server
npm test

# Frontend unit/component tests (Vitest + React Testing Library)
cd client
npm test

# Frontend production build check
cd client
npm run build
```

---

## 14. API Endpoint Summary

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & database health status |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Register standard user |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate & receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user profile |
| `GET` | `/api/users` | Admin | Read-only user directory |
| `GET` | `/api/incidents` | Authenticated | Search, filter, paginate accessible incidents |
| `POST` | `/api/incidents` | Authenticated | Create new incident (`Open`) |
| `GET` | `/api/incidents/:id` | Admin / Reporter / Assignee | Fetch incident & activity timeline |
| `PATCH` | `/api/incidents/:id` | Admin / Reporter (`Open`) | Update permitted incident fields |
| `PATCH` | `/api/incidents/:id/assign` | Admin | Assign incident to registered user |
| `PATCH` | `/api/incidents/:id/status` | Admin / Assignee | Progress lifecycle (`Open -> In Progress -> Resolved -> Closed`) |
| `DELETE` | `/api/incidents/:id` | Admin | Delete incident |
| `GET` | `/api/dashboard/stats` | Authenticated | Role-scoped KPI counts & chart data |

---

## 15. Screenshots

### Sign In
![OpsTrack Login](docs/screenshots/login.png)

### Global Operations Dashboard
![OpsTrack Dashboard](docs/screenshots/dashboard.png)

### Incident List & Filtering
![OpsTrack Incidents](docs/screenshots/incidents.png)

### Incident Details & Activity Timeline
![OpsTrack Incident Details](docs/screenshots/incident-details.png)

---

## 16. AI Development Experience & Code0 Activities

- **Antigravity:** Assisted with project scaffolding, modular Express/React architecture, Mongoose schema design, automated test setup, browser E2E verification, and documentation structure.
- **Code0 (VS Code Extension):** Three genuine review/implementation activities were performed in VS Code and logged in full in [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md):
  1. **Incident Validation Hardening:** Identified non-string `search` risk, untrimmed `assignedTo`, empty/unsupported `PATCH` payloads, missing `.toInt()` pagination normalization, and validator-layer `resolutionNotes` enforcement; updated `server/src/validators/incidentValidators.js` and added 3 regression tests in `server/tests/incidents.test.js`.
  2. **JWT, Roles, and Incident Authorization Review:** Confirmed zero JWT or route-level RBAC flaws and surfaced two controller time-of-check/time-of-use (TOCTOU) race risks (concurrent close vs. edit and reassignment/close vs. status update), documented for future atomic-update hardening.
  3. **MongoDB Queries and Indexes Review:** Identified missing leading `{ createdAt: -1 }` index for default admin sorting, B-tree index limitations with unanchored regex search and deep `skip` pagination, and an unused `User.role` index, documented for future query-plan optimization.

---

## 17. Testing Summary

- **Backend Automated Tests (`server/npm test`):** 3 test suites passed, **24 tests passed** (`health.test.js`, `auth.test.js`, `incidents.test.js`).
- **Frontend Automated Tests (`client/npm test`):** 1 test file passed, **5 tests passed** (`App.test.jsx`), and `vite build` succeeded (`2076 modules transformed`).
- **Browser E2E & Seeding Verification:** Verified `npm run seed` idempotency (`4` users, `20` incidents) and tested all end-to-end UI workflows across Standard User and Administrator roles with zero console errors.
- Full test matrix and bug log are documented in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

---

## 18. Known Limitations

- **In-memory JWT storage:** Chosen over `localStorage` to protect against XSS token theft; hard browser reloads or direct address-bar navigations clear the session and require signing in again.
- **Single-assignee model:** Incidents support one assignee at a time without multi-team watcher lists or file attachments.
- **Concurrency & query scaling:** Controller updates do not yet use conditional atomic predicates for simultaneous admin close/reassign races, and search/pagination relies on unanchored regex + `skip` suited to small-team incident volumes.

---

## 19. Future Enhancements

- `httpOnly` refresh token cookies for seamless session persistence across browser refreshes.
- SLA response/resolution countdown timers and email/webhook alerts for `Critical` incidents.
- Comment threads and file attachments on incident detail pages.

---

## 20. Author

**Chethan S.**

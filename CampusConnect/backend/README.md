# CampusConnect Backend

Node.js + Express + SQLite backend for the **CampusConnect** institutional portal.

---

## Architecture Overview

```text
backend/
├── config/          # Environment loading & express-session SQLite store config
├── controllers/     # HTTP request/response handlers
├── database/        # SQLite connection (WAL + foreign keys ON) & schema.sql
├── docs/            # API docs, DB schema docs, Frontend mapping, Postman collection
├── middleware/      # Auth, RBAC roles, param validation, logger, error handler
├── routes/          # Modular Express route definitions mounted at /api
├── scripts/         # One-time DB init (initDb.js) & initial Admin creation (createAdmin.js)
├── services/        # Business logic and SQLite transactions
├── tests/           # End-to-end automated API test suite (node:test)
├── utils/           # ApiError, response envelope, validators, date helpers
├── .env.example     # Environment variable template
├── .gitignore
├── app.js           # Express app factory
├── package.json
└── server.js        # HTTP server entry point (default port 5000)
```

---

## Windows PowerShell Setup & Run Commands

### 1. Navigate to the backend folder and install dependencies
```powershell
cd D:\MindFUl_CampusConnect\CampusConnect\backend
npm install
```

### 2. Configure environment variables
```powershell
Copy-Item .env.example .env
```
Open `.env` and set a strong random `SESSION_SECRET` (at least 32 characters).

### 3. Initialize the SQLite database schema
```powershell
npm run db:init
```

### 4. Create the initial Administrator account (one-time setup)
Run interactively (prompts only for Email Address and hidden Password):
```powershell
npm run admin:init
```
Or pass arguments explicitly in PowerShell:
```powershell
node scripts/createAdmin.js --email "admin@campusconnect.edu" --password "YourStrongPassword123!"
```

### 5. Start the backend server
Production / standard start:
```powershell
npm start
```
Development auto-reload (Node 20+):
```powershell
npm run dev
```
The API will listen on `http://localhost:5000` (health endpoint: `http://localhost:5000/api/health`).

### 6. Run the automated test suite
```powershell
npm test
```

---

## Serving Frontend + Backend Together (Optional)
- **Option A (Separate Dev Server, e.g. VS Code Live Server on port 5500):**  
  Keep `FRONTEND_ORIGIN=http://127.0.0.1:5500,http://localhost:5500` in `.env` and use `credentials: 'include'` in `fetch()` requests.
- **Option B (Same-Origin via Express):**  
  Set `SERVE_FRONTEND=true` in `.env` to serve `../frontend` directly from `http://localhost:5000`.

---

## Modules Supported
- **Authentication & RBAC:** Session-based login, logout, password reset, and role enforcement (`Administrator`, `Faculty`, `Student Coordinator`, `Student`).
- **Faculty Module (`/api/faculty`):** Student management & search, student monitoring overview, course CRUD, announcement draft/publish/edit/delete, and event CRUD.
- **Student Module (`/api/students`, `/api/courses`):** Self-profile retrieval/update, published announcements, event discovery/registration/cancellation, club join/leave, course viewing, and notifications.
- **Campus Operations:** Coordinator club membership approvals, Admin event approvals, competitions, lost & found, feedback, and calendar.

---

## Documentation
- [API Documentation](docs/API_DOCS.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Frontend-to-Backend API Mapping](docs/FRONTEND_API_MAPPING.md)
- [Postman Collection](docs/CampusConnect.postman_collection.json)

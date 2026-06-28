# API Client Platform (Postman Clone)

A full-stack clone of the Postman API client: build real HTTP requests, organize them
into collections, manage environments/variables, inspect live responses, and browse
request history — built with **Next.js (TypeScript)** on the frontend and
**FastAPI + SQLite** on the backend.

⚡ **Live Demo**: [https://pulse-api-studio.vercel.app](https://pulse-api-studio.vercel.app/)  
🔌 **Backend API / Docs**: [https://pulseapi-studio.onrender.com/docs](https://pulseapi-studio.onrender.com/docs)

---

## Application Screenshots

Below are screenshots of the fully implemented and functional modules within the platform:

### 1. API Client Workspace
![API Client Workspace](./screenshots/Screenshot_28-6-2026_1746_localhost.jpeg)
*The core workspace shell showing tabbed request headers, URL parameters, body contents, and the pretty-printed JSON response viewer.*

### 2. Team Workspaces
![Team Workspaces](./screenshots/Screenshot_28-6-2026_1811_localhost.jpeg)
*Manage collaborative teams, view specific team collections, and assign/invite members with roles (Admin/Member).*

### 3. Mock Servers
![Mock Servers](./screenshots/Screenshot_28-6-2026_1840_localhost.jpeg)
*Lists mock servers, reveals public mock endpoints, and lets you edit the mock HTTP status, custom headers, and response bodies for every request.*

### 4. Interactive API Documentation
![API Reference Documentation](./screenshots/Screenshot_28-6-2026_1733_127.0.0.1.jpeg)
*Auto-generated document page listing endpoints with request query parameters and side-by-side code snippet code generators (cURL, Fetch, Python) and mock response previews.*

### 5. Performance Monitors
![Uptime Monitors](./screenshots/Screenshot_28-6-2026_1857_localhost.jpeg)
*Visual dashboard checking API uptime, recording request times, and documenting granular Javascript script test assertion results.*

---

## Tech Stack

| Layer    | Technology |
|----------|------------|
| Frontend | Next.js 14 (App Router, TypeScript), Tailwind CSS, Axios, react-hot-toast |
| Backend  | FastAPI, SQLAlchemy, httpx (outbound request runner) |
| Database | SQLite (file-based, auto-created and seeded on first run) |

---

## Project Structure

```
postman-clone/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app, CORS, router registration
│   │   ├── database.py        # SQLAlchemy engine/session
│   │   ├── models.py          # ORM models (schema)
│   │   ├── schemas.py         # Pydantic request/response models
│   │   ├── varutils.py        # {{variable}} resolution helper
│   │   ├── seed.py            # Seeds demo collections/environments/history
│   │   └── routers/
│   │       ├── collections.py # Collections + saved requests CRUD
│   │       ├── environments.py# Environments + variables CRUD
│   │       ├── history.py     # History list/delete/clear
│   │       └── proxy.py       # POST /api/send — the real HTTP request runner
│   ├── requirements.txt
│   └── run.sh
└── frontend/
    ├── app/
    │   ├── page.tsx            # Landing page (flower-arc video hero)
    │   ├── workspace/page.tsx  # Main Postman-style workspace
    │   └── coming-soon/page.tsx# Placeholder for mocked features
    ├── components/             # KeyValueEditor, MethodSelector, AuthEditor,
    │                           # BodyEditor, ResponseViewer, Sidebar,
    │                           # EnvironmentBar, SaveRequestModal
    ├── lib/                    # types.ts, api.ts (typed API client)
    └── public/                 # flower-arc.mp4 / .jpg (hero background)
```

---

## Setup Instructions

### 1. Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Or simply:

```bash
cd backend
./run.sh
```

The SQLite database (`postman_clone.db`) is created automatically and **seeded**
with a sample collection (JSONPlaceholder / httpbin requests), two environments
(Development / Production), and a couple of history entries — the app is usable
immediately. The API is available at `http://localhost:8000`, with interactive
docs at `http://localhost:8000/docs`.

### 2. Frontend (Next.js)

```bash
cd frontend
npm install
cp .env.local.example .env.local   # set NEXT_PUBLIC_API_URL if backend isn't on :8000
npm run dev
```

Visit `http://localhost:3000` for the landing page, or `http://localhost:3000/workspace`
to go straight to the API client.

---

## Architecture Overview

Here is a visual map of the system's architecture, demonstrating how Next.js routes map to database schemas and background execution contexts:

```mermaid
graph TD
    subgraph Frontend [Next.js Client]
        Workspace["/workspace (API Client Shell)"]
        Teams["/teams (Workspace & Member Management)"]
        MocksUI["/mocks (Response Mock Config)"]
        Docs["/docs (Interactive Collection API Reference)"]
        MonitorsUI["/monitors (Status Charts & Script Logs)"]
    end

    subgraph Backend [FastAPI Server]
        RouterCollections["/api/collections (Workspace Isolation)"]
        RouterTeams["/api/teams (CRUD + Members)"]
        RouterMocks["/api/mocks & /mock/* (Wildcard Path Matcher)"]
        RouterMonitors["/api/monitors (Trigger Runs + Logs)"]
        ProxyRunner["/api/send (Proxy Request Runner)"]
        
        Scheduler["Asyncio Monitor Scheduler (Background Loop)"]
        Executor["Monitor Run Executor"]
    end

    subgraph External [Outbound API Targets]
        APITarget["Public/Private APIs (httpx calls)"]
    end

    subgraph Database [SQLite DB]
        SQLite["postman_clone.db (Tables: collections, requests, teams, mocks, monitors, history, cookies)"]
    end

    subgraph Sandbox [JS Sandboxed Execution]
        NodeRunner["Node.js Runner (monitor_runner.js)"]
    end

    %% Flow connections
    Workspace --> ProxyRunner
    Workspace --> RouterCollections
    Teams --> RouterTeams
    MocksUI --> RouterMocks
    Docs --> RouterCollections
    MonitorsUI --> RouterMonitors
    
    ProxyRunner --> APITarget
    RouterMocks --> RouterCollections
    
    %% DB Interactions
    RouterCollections --> SQLite
    RouterTeams --> SQLite
    RouterMocks --> SQLite
    RouterMonitors --> SQLite
    
    %% Monitors workflow
    Scheduler --> Executor
    Executor --> ProxyRunner
    Executor --> NodeRunner
    Executor --> SQLite
```

- **The backend acts as the request runner.** The frontend never calls third-party
  APIs directly — it POSTs a request definition to `POST /api/send`, and the FastAPI
  backend uses `httpx` to make the real outbound call. This sidesteps browser CORS
  restrictions entirely and gives a single place to log history, resolve `{{variables}}`,
  and apply auth headers.
- **Variable resolution** happens server-side (`varutils.py`): the active environment's
  variables are loaded, and any `{{key}}` token in the URL, params, headers, or body is
  substituted before the request is sent.
- **Every send is recorded** in the `history` table — including failed/timed-out requests
  — with the full request snapshot, status code, timing, and size, so any entry can be
  reopened and re-run from the sidebar.
- **The frontend is a single workspace shell** (`/workspace`) with:
  - A left sidebar (Collections / History tabs, search, CRUD actions)
  - A tabbed request builder area (multiple open requests, dirty-state dot)
  - A method + URL bar with Send/Save
  - Params / Headers / Body / Auth sub-tabs for the active request
  - A response pane below with Pretty (syntax-highlighted JSON) / Raw / Headers tabs,
    plus status code, time, and size

---

## Database Schema

```
collections
├── id (PK, uuid)
├── name
├── description
└── created_at

saved_requests
├── id (PK, uuid)
├── collection_id (FK → collections.id, cascade delete)
├── name
├── method                 GET | POST | PUT | PATCH | DELETE | HEAD | OPTIONS
├── url
├── params                 JSON: [{key, value, enabled}]
├── headers                JSON: [{key, value, enabled}]
├── body_mode              none | raw | form-data | x-www-form-urlencoded
├── body_raw
├── body_raw_type          json | text
├── body_form              JSON: [{key, value, enabled}]
├── auth_type               none | bearer | basic
├── auth_data               JSON: {token} or {username, password}
├── created_at
└── updated_at

environments
├── id (PK, uuid)
├── name
└── created_at

environment_variables
├── id (PK, uuid)
├── environment_id (FK → environments.id, cascade delete)
├── key
├── value
└── enabled

history
├── id (PK, uuid)
├── method
├── url
├── request_snapshot       JSON: full request config at send time
├── status_code
├── response_time_ms
├── response_size_bytes
├── error
└── created_at
```

**Relationships:** `collections 1—N saved_requests`, `environments 1—N environment_variables`.
`history` is intentionally denormalized (it stores a full JSON snapshot of the request)
so that reopening an old history entry doesn't depend on the original saved request
still existing.

---

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/collections` | List all collections with nested requests |
| POST | `/api/collections` | Create a collection |
| PUT | `/api/collections/{id}` | Rename/update a collection |
| DELETE | `/api/collections/{id}` | Delete a collection (cascades requests) |
| POST | `/api/collections/{id}/requests` | Save a request into a collection |
| PUT | `/api/collections/requests/{id}` | Update a saved request |
| DELETE | `/api/collections/requests/{id}` | Delete a saved request |
| GET | `/api/environments` | List environments + variables |
| POST | `/api/environments` | Create an environment |
| PUT | `/api/environments/{id}` | Update an environment's variables |
| DELETE | `/api/environments/{id}` | Delete an environment |
| GET | `/api/history` | List history entries (most recent first) |
| DELETE | `/api/history/{id}` | Delete one history entry |
| DELETE | `/api/history` | Clear all history |
| POST | `/api/send` | **Send a real HTTP request** through the backend runner |

---

## Bonus Features — Implemented

| Feature | Status | Notes |
|---|---|---|
| Pre-request & test scripts | ✅ | Sandboxed via `new Function()` in the browser, exposing only a restricted `pm` object (`pm.environment.get/set`, `pm.test`, `pm.expect`, `pm.response`). No access to `window`, `fetch`, or the surrounding app — see `lib/scriptRunner.ts`. Results shown in the "Test Results" tab. |
| Import / Export (Postman Collection v2.1) | ✅ | `GET /api/collections/{id}/export` returns v2.1 JSON; `POST /api/collections/import` accepts a v2/v2.1 file. UI: ⬇ on a collection row to export, "Import Collection" button in the sidebar to upload. |
| Code snippet generation | ✅ | "Code" tab on the request builder generates cURL, JS `fetch`, and Python `requests` snippets — see `lib/snippets.ts`. |
| Cookie management | ✅ | Backend `cookies` table; `Set-Cookie` response headers are captured automatically per domain and replayed on matching requests. Manage manually via the "Cookies" button in the top bar. |
| Dark mode | ✅ | Theme toggle in the top bar (🌙/☀️), persisted to `localStorage`. |
| Keyboard shortcuts | ✅ | `Ctrl/Cmd+Enter` send, `Ctrl/Cmd+S` save, `Ctrl/Cmd+T` new tab. |

## Mocked / Placeholder Sections

As allowed by the brief, these are "Coming Soon" placeholders reachable from the top bar:
Team Workspaces, Mock Servers, API Documentation generation, Monitors.

## Assumptions

- Single default logged-in user — no auth/login flow (per assignment's mocked-section allowance).
- `form-data` is sent as regular form fields (no binary file upload UI in this version).
- Pre-request/test scripts run in the browser (not on the backend) — this keeps script execution naturally sandboxed away from the server and database, and is sufficient for the variable-setting / assertion use cases Postman scripts are typically used for.
- Cookie capture relies on standard `Set-Cookie` parsing (name/value/domain); attributes like `HttpOnly`/`Secure`/expiry are not separately enforced since this is a local dev tool, not a browser.
- CORS on the backend is wide open (`allow_origins=["*"]`) for ease of local/demo deployment — tighten this for production.

## Deployment Notes

- **Backend**: deploy to Render/Railway as a standard Python web service (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`). SQLite file persists on disk — for Render, attach a persistent disk if you need data to survive redeploys.
- **Frontend**: deploy to Vercel. Set `NEXT_PUBLIC_API_URL` to your deployed backend URL.

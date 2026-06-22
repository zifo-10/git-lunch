# Fooder 🍔

Fooder is a team food ordering web application designed for small teams to collect daily food orders seamlessly. 

A moderator creates a session, shares the unique link with coworkers, and everyone adds their order without needing an account. The moderator then views all orders, aggregates them in a grouped view, and exports them to place the order.

---

## Architecture Overview

Fooder is built using **Clean Architecture** patterns, ensuring a high degree of decoupling, testability, and swappability of layers.

```mermaid
graph TD
    Client[React Frontend] -->|HTTP Request| API[FastAPI Routers]
    API -->|Validation & Auth| Service[Business Services]
    Service -->|I/O Operations| StorageInterface[Base Storage Interface]
    StorageInterface -->|Implement| JSONStorage[JSON Local File Storage]
    JSONStorage -->|Write/Read| JSONFile[(sessions.json)]
```

### Folder Structure

```text
git-lunch/
├── docker-compose.yml       # Multi-container orchestra setup
├── .env.example             # Template for variables configurations
├── .env                     # Active container configurations (ignored in git)
├── backend/
│   ├── app/
│   │   ├── config.py        # Config loader using pydantic-settings
│   │   ├── main.py          # FastAPI application hook & static mounts
│   │   ├── routers/         # REST API endpoints (Auth, Sessions, Uploads, Exports)
│   │   ├── services/        # Business logic handlers (AuthService, SessionService, ExportService)
│   │   ├── schemas/         # Pydantic schemas validating payload shapes
│   │   ├── storage/         # Base interfaces & JSON safe persistence layer
│   │   └── models/          # Core domain models
│   ├── requirements.txt     # Backend python dependencies list
│   └── Dockerfile           # FastAPI container definition with auto-reload
└── frontend/
    ├── src/
    │   ├── api/             # Axios client containing request/response interceptors
    │   ├── components/      # Common components (Toast, Countdown, Modals, Drag-Drop Upload)
    │   ├── pages/           # Pages (Login, Dashboard, CreateSession, SessionDetails, PublicOrder)
    │   ├── types/           # TypeScript contracts and structures
    │   ├── App.tsx          # Router mapping and route protection
    │   ├── main.tsx         # Virtual DOM renderer entry point
    │   └── index.css        # Tailwind styles & slide-in micro-animations
    ├── vite.config.ts       # Vite config equipped with dev proxies
    ├── tailwind.config.js   # Tailwind custom theme setup (Orange & Green colors)
    ├── package.json         # Frontend Node dependencies list
    └── Dockerfile           # Node/React container configuration with hot reload
```

---

## Features

- **Aesthetic UX**: Designed with a cohesive orange primary (`#f97316`) and green accent (`#22c55e`) palette, rounded cards, subtle shadows, and micro-animations.
- **Moderator Dashboard**: Login secure gate, search previous sessions, duplicate past details, or delete sessions safely.
- **Dynamic Countdown**: Live countdown displays for public pages and dashboard cards, auto-closing sessions once deadlines hit.
- **Pre-filled Forms**: Recognizes return visitors by their session ID in `localStorage` and pre-fills their order details, allowing quick corrections.
- **Duplication & Reopen**: Easily clone previous restaurants/menus with a new deadline, or extend active sessions to allow late orders.
- **Grouped Cooking View**: Aggregates duplicate orders automatically (e.g. `3 × Double Burger`) to ease placing calls with restaurants.
- **Multi-Format Export**: Single-click downloads of order lists in CSV, Excel (`.xlsx`), or clean Plain Text formats.

---

## Environment Variables

Configure these settings inside the `.env` file at the root level:

| Variable | Description | Default |
| :--- | :--- | :--- |
| `MODERATOR_EMAIL` | Credentials to log in to the Moderator dashboard | `zedny@fooder` |
| `MODERATOR_PASSWORD` | Password for the Moderator dashboard | `zizofooder` |
| `JWT_SECRET` | Secret key used to sign Auth tokens | `supersecretchangeit` |
| `STORAGE_DIR` | Internal storage folder path | `/app/storage` |
| `UPLOAD_DIR` | Internal file upload destination path | `/app/uploads` |
| `CORS_ORIGINS` | Permitted origins lists separated by commas | `http://localhost:3000` |

---

## Running with Docker (Recommended)

Docker Compose builds the React and FastAPI containers, configures internal networking (no hardcoded localhost in code), and mounts volumes for hot-reloads.

### Prerequisites
- Docker & Docker Compose installed.

### Steps
1. Navigate to the root directory.
2. Run the application:
   ```bash
   docker compose up --build
   ```
3. Open the applications in your browser:
   - **Frontend**: [http://localhost:3000](http://localhost:3000)
   - **Backend API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs) (Swagger)

---

## Storage & Uploads Details

### JSON Database Persistence
All data is stored inside `storage/sessions.json` dynamically. To guarantee high consistency and safety during concurrent writes:
- **Thread Locks**: Utilizes Python `threading.Lock` to block interleaving I/O writes.
- **Atomic Operations**: Saves updates to a temporary file before performing a Posix `os.replace` rename operation, ensuring that database updates are all-or-nothing.
- **Database Swappability**: Adheres to the `BaseStorage` interface contract, making it trivial to drop in SQLAlchemy/SQL, MongoDB, or Redis in the future.

### Upload System
- Uploads are sent to `/uploads` on the backend.
- Files are saved with unique UUID names to prevent collisions.
- The uploads folder is mounted as static files in FastAPI and proxied via Vite dev server so that clients fetch menus easily.

---

## Future Improvements
- **Database Swapping**: Implement a postgres-based repository utilizing standard ORMs.
- **Cookie Auth**: Transition from localStorage bearer tokens to HTTP-only secure cookies for improved session isolation.
- **Real-Time Websockets**: Stream order list updates live to the moderator dashboard without requiring page refreshes.
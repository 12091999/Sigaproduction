# CV.Sigaproduction

Full stack application with a React + TypeScript frontend, a Laravel for Rust web host, and a Go API.

## Structure

- `frontend/src/` — React application, routes, components, and utilities.
- `frontend/data/` — frontend datasets and static application data.
- `resources/js/` — minimal Inertia/Vite bridge into the frontend app.
- `resources/css/` and `resources/views/` — host styles and HTML shell.
- `src/` — Rust web host, sessions, Inertia integration, and `/api` gateway.
- `backend/` — Go API, migrated endpoints, and legacy API proxy.
- `database/migrations/` and `database/schema/` — Rust application database definitions.
- `archive/` — preserved inactive frontend snapshot; it is not part of the build.

The browser calls `/api` on the Rust host. Rust forwards API requests to Go at `GO_API_URL` (default `http://localhost:8124`). Go handles migrated endpoints and proxies endpoints not yet migrated to `LEGACY_API_URL` (default `http://localhost:8123`).

The Go service currently includes health checks and organizer service catalog CRUD. Its JSON catalog and uploaded images live under `backend/storage/` by default. Set `CATALOG_FILE` to select another catalog file.

## Requirements

- Rust toolchain compatible with `Cargo.toml`
- Go 1.24 or newer
- Node.js 22.18, 24.11, or newer

## Local development

Copy `.env.example` to `.env`, set the required secrets, then run `npm install` and `npm run dev`. The default SQLite database is `storage/app/database.sqlite`. Go uses port `8124`; the legacy API uses port `8123`.

Run a service separately with `npm run dev:server` (Rust), `npm run dev:api` (Go), `npm run dev:vite` (frontend), or `npm run dev:queue` (Rust queue worker). The Go health endpoint is `http://localhost:8124/health`.
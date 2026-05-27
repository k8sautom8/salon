# Salon Management System

Self-hosted web application for running a unisex salon: online appointments, specialist schedules, services, and admin operations. Built as a single deployable stack with a Go API and a React customer-facing app.

The default branding in this repository is **Glowup Unisex Salon**; location name, logo, and copy can be changed in admin settings and static assets.

## Features

### Customer app

| Area | Description |
|------|-------------|
| **Home** | Salon location, specialists, and services at a glance |
| **Book** | Choose date → specialist → service → **morning / afternoon / evening** window → available time slot |
| **Visit** | Map and directions to the salon |
| **Profile** | Sign-in, language, and the member’s own appointments |

Booking rules (IST):

- No appointments on past dates or on **closed weekdays** / **bank holidays**
- At least **15 minutes** notice before the slot start
- Slots respect **service duration** (15–90 minutes) and **overlap** with existing bookings for the same specialist
- Day split into three **4-hour periods**: Morning (10:00–14:00), Afternoon (14:00–18:00), Evening (18:00–22:00)

### Admin (Settings)

| Section | Description |
|---------|-------------|
| **Location** | Display name, address, map coordinates |
| **Services** | Name, price, image, duration (15 / 30 / 45 / 60 / 75 / 90 min) |
| **Specialists** | Staff profiles, services offered, images |
| **Schedule** | Weekly closed days (e.g. Monday off) |
| **Holidays** | Salon-wide closed dates |
| **Rota** | Specialist leave and cover assignments |
| **Appointments** | Day view, book for any member, reschedule, cancel |

Admins can book **any free 15-minute start** for the day (not limited to period packing rules) and are not subject to the 15-minute-ahead customer rule when booking on behalf of a member.

### Platform

- **Auth** — Local accounts and OAuth / SSO providers
- **Members** — User roles (admin vs member)
- **API** — Connect RPC + REST (gRPC-Gateway), OpenAPI from Protocol Buffers
- **Database** — SQLite (default), MySQL, or PostgreSQL
- **i18n** — English, Hindi, Marathi (and extensible locale files)

## Tech stack

| Layer | Stack |
|-------|--------|
| Backend | Go 1.26, Echo v5, Connect RPC |
| Frontend | React 18, TypeScript, Vite 7, TanStack Query, Tailwind CSS v4 |
| API contract | Protocol Buffers (`buf generate`) |
| Data | SQL migrations for SQLite, MySQL, PostgreSQL |

## Quick start (development)

### Prerequisites

- Go 1.26+
- Node.js 24+ and [pnpm](https://pnpm.io) 11+
- [Buf](https://buf.build/docs/installation) (for proto changes)

### 1. Start the API server

```bash
go run ./cmd/memos --port 8081
```

Data is stored under `./.salon-data` by default (SQLite). Use `--data` to point elsewhere.

### 2. Start the web dev server

```bash
cd web
pnpm install
pnpm dev
```

Open **http://localhost:3001**. The dev server proxies API requests to port **8081**.

### 3. First login

Create the first user through the auth flow, then promote them to admin in the database or through your deployment process. Use **Settings** to configure location, services, specialists, and schedule before taking live bookings.

## Production build

```bash
# Frontend → embedded static assets
cd web && pnpm install && pnpm release

# Single binary (from repo root)
go build -o salon-server ./cmd/memos
./salon-server --port 5230
```

Or use the multi-stage **Docker** image:

```bash
cd web && pnpm install && pnpm release
docker build -f scripts/Dockerfile -t salon:latest .
docker run -d --name salon -p 5230:5230 -v salon-data:/var/opt/memos salon:latest
```

Open **http://localhost:5230**.

## Configuration

| Flag / env | Purpose |
|------------|---------|
| `--port` | HTTP listen port (default `5230`) |
| `--data` | Data directory (database, uploads) |
| `--mode` | `dev` or `prod` |

Database driver and DSN are configured via instance settings (admin **Storage** / system settings) or environment variables supported by the server profile loader.

## Project layout

```
cmd/memos/              # Server CLI entrypoint
server/
  router/api/v1/       # Salon + auth + user APIs
  router/frontend/     # SPA static hosting
store/
  migration/           # SQL schema (sqlite, mysql, postgres)
  db/                  # Database drivers
proto/api/v1/          # SalonService and related protos
web/src/
  pages/salon/         # Home, Book, Visit, Profile
  components/Settings/ # Admin salon sections
  hooks/               # React Query (useSalonQueries, etc.)
```

Salon-specific API surface lives under `/api/v1/salon/*` (profile, services, workers, rota, holidays, appointments, time slots).

## Common commands

```bash
# Backend tests
go test ./...
go test -v ./store/...

# Lint
golangci-lint run

# Frontend
cd web && pnpm lint && pnpm build

# Regenerate protos after editing .proto files
cd proto && buf generate
```

See **AGENTS.md** for contributor-oriented architecture notes and conventions.

## Booking flow (summary)

```mermaid
flowchart LR
  A[Pick date] --> B[Pick specialist]
  B --> C[Pick service]
  C --> D[Pick period]
  D --> E[Pick slot]
  E --> F[Confirm]
```

1. **Date** — Must be open (not closed weekday / holiday / past).
2. **Specialist** — Only staff bookable on that date (respects rota).
3. **Service** — Drives duration and which slots fit in a period.
4. **Period** — Morning, afternoon, or evening (4 hours each, IST).
5. **Slot** — Duration-aligned starts; unavailable if overlapping or too soon.

## License

This project is licensed under the [MIT License](LICENSE).

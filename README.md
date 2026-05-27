# Salon Management System

Self-hosted web application for running a unisex salon: online appointments, specialist schedules, services, and admin operations. Built as a single deployable stack with a Go API and a React customer-facing app.

The default branding in this repository is **Glowup Unisex Salon**; location name, logo, and copy can be changed in admin settings and static assets.

## Features

### Customer app

| Area | Description |
|------|-------------|
| **Home** | Specialists and services (responsive grid on desktop, swipe on mobile) |
| **Book** | Date → specialist → service → **morning / afternoon / evening** → time slot |
| **Visit** | Map and directions to the salon |
| **Profile** | Sign-in, language, and the member’s own appointments |

Booking rules (IST):

- No appointments on past dates or on **closed weekdays** / **bank holidays**
- At least **15 minutes** notice before the slot start
- Slots respect **service duration** (15–90 minutes) and **overlap** with existing bookings for the same specialist
- Day split into three **4-hour periods**: Morning (10:00–14:00), Afternoon (14:00–18:00), Evening (18:00–22:00)

### Admin app

| Area | Description |
|------|-------------|
| **Alerts** (bottom nav) | Live notifications when members register or book / cancel appointments |
| **Settings → Salon** | Location, services, specialists, schedule, holidays, rota, appointments |
| **Settings → System** | Public site URL, sign-up rules, branding |
| **Settings → Notification** | SMTP / Gmail for email alerts to admins |

Admin appointment booking can use **any free 15-minute start** for the full day and is not limited by the customer 15-minute-ahead rule when booking on behalf of a member.

### Admin notifications

When a **member** (not an admin) registers, books, or cancels an appointment:

- Every **admin** gets an in-app notification (badge on **Alerts** updates in real time via SSE—no page refresh).
- If **Notification → Email** is enabled and the admin has an email on their account, they also receive an email with a link to **Settings → Appointments**.

## Tech stack

| Layer | Stack |
|-------|--------|
| Backend | Go 1.26, Echo v5, Connect RPC |
| Frontend | React 18, TypeScript, Vite 7, TanStack Query, Tailwind CSS v4 |
| API contract | Protocol Buffers (`buf generate`) |
| Data | SQL migrations for SQLite, MySQL, PostgreSQL |
| Real-time | Server-Sent Events (`/api/v1/sse`) for notification and memo updates |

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

Optional startup URL (used when not set in admin settings):

```bash
go run ./cmd/memos --port 8081 --instance-url https://salon.example.com
```

### 2. Start the web dev server

```bash
cd web
pnpm install
pnpm dev
```

Open **http://localhost:3001**. The dev server proxies API requests to port **8081**.

### 3. First-time setup

1. Open the app and **sign up** — the first account becomes **admin**.
2. Go to **Settings → System → Basic** and set **Public site URL** (your HTTPS address, e.g. `https://salon.ajlab.uk`).
3. Configure **Settings → Salon** (location, services, specialists, schedule).
4. Optional: **Settings → Notification** — enable SMTP for email alerts (Gmail App Password works with port 587 + STARTTLS).

## Production build

```bash
# Frontend → embedded static assets
cd web && pnpm install && pnpm release

# Single binary (from repo root)
go build -o salon-server ./cmd/memos
./salon-server --port 5230 --instance-url https://salon.ajlab.uk
```

Or use the multi-stage **Docker** image:

```bash
cd web && pnpm install && pnpm release
docker build -f scripts/Dockerfile -t salon:latest .
docker run -d --name salon \
  -p 5230:5230 \
  -e MEMOS_INSTANCE_URL=https://salon.ajlab.uk \
  -v salon-data:/var/opt/memos \
  salon:latest
```

Open your public URL (e.g. **https://salon.ajlab.uk**).

## Configuration

### Server flags and environment

| Flag / env | Purpose |
|------------|---------|
| `--port` | HTTP listen port (default `5230`) |
| `--data` | Data directory (database, uploads) |
| `--instance-url` / `MEMOS_INSTANCE_URL` | Public site URL (fallback if not set in admin UI) |
| `--driver` / `MEMOS_DRIVER` | Database driver: `sqlite`, `mysql`, `postgres` |
| `--dsn` / `MEMOS_DSN` | Database connection string |

### Public site URL (required for email links)

Used in notification emails and deep links (e.g. `https://yoursite/setting#salon-appointments`).

**Preferred:** **Settings → System → Basic → Public site URL** (saved in the database, no redeploy).

**Alternative:** set at server start:

```bash
MEMOS_INSTANCE_URL=https://salon.ajlab.uk
```

If both are set, the **admin UI value wins**.

### Email notifications

**Settings → Notification** — configure SMTP (host, port, credentials, from address). Use **Send test email** to verify. Each admin user needs an **email** on their account (Settings → My account or Members) to receive alerts.

## Project layout

```
cmd/memos/              # Server CLI entrypoint
server/
  router/api/v1/       # Salon, auth, user, notification APIs
  router/frontend/     # SPA static hosting
  notification/        # Inbox email dispatch (salon + memo events)
store/
  migration/           # SQL schema (sqlite, mysql, postgres)
  db/                  # Database drivers
proto/api/v1/          # SalonService and related protos
web/src/
  pages/salon/         # Home, Book, Visit, Profile, Notifications (admin)
  components/Settings/ # Admin salon + system + notification sections
  hooks/               # React Query (useSalonQueries, useUserQueries, etc.)
```

Salon APIs live under `/api/v1/salon/*` (profile, services, workers, rota, holidays, appointments, time slots).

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

<div align="center">

# NIKAH

### A more thoughtful way to meet.

An elegant, bilingual matrimony experience for people and families building a future together.

[Overview](#overview) · [Features](#features) · [Run locally](#run-locally) · [Project structure](#project-structure)

</div>

---

## Overview

NIKAH is a Bangladeshi matrimony platform designed for brides, grooms, parents, and guardians. It brings profile discovery, family-managed biodata, introductions, and conversations together in one respectful experience, in both English and Bangla.

The frontend can be explored on its own with local demo data. Connect the FastAPI backend when you want authentication and persistent PostgreSQL data.

## Features

| Discover | Connect | Stay in control |
| --- | --- | --- |
| Browse and filter biodata profiles | Send and respond to family interests | Manage profile and photo visibility |
| View detailed profiles and preferences | Shortlist profiles for later | Block profiles and report concerns |
| Switch between English and Bangla | Continue conversations in-app | Keep guardian contact details private |

- **Designed for families:** biodata can be managed by the person or by a parent/guardian.
- **Privacy-minded:** guardian contact details are protected by server-side privacy rules.
- **Installable:** the frontend includes Progressive Web App support.
- **Responsive:** a focused mobile experience with desktop navigation.

## Tech stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Bun
- **Backend:** FastAPI, SQLAlchemy (async), Alembic
- **Database:** PostgreSQL

## Run locally

### Frontend

Install [Bun](https://bun.sh/) if it is not already available, then run:

```bash
cd client
bun install --frozen-lockfile
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). The frontend can run without the API, using its local demo state.

To connect it to a local backend, create `client/.env.local`:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Restart the frontend after changing environment variables.

### Backend (optional)

The backend requires Python 3.12 or newer, [uv](https://docs.astral.sh/uv/), and a running PostgreSQL database.

```bash
cd server
uv sync
```

On first setup, copy `server/.env.example` to `server/.env` and set `DATABASE_URL` to your local PostgreSQL database. **Check the URL before running migrations or seed data** so you don't modify a hosted database by mistake.

```bash
uv run alembic upgrade head
uv run python -m app.services.seed  # Optional: load sample profiles
uv run fastapi dev
```

The API is available at [http://localhost:8000](http://localhost:8000); interactive documentation is at [http://localhost:8000/docs](http://localhost:8000/docs).

### Admin workspace

The admin workspace is available at `/admin` after signing in. Access is restricted by the backend to user IDs listed in `ADMIN_USER_IDS` (comma-separated); obtain an account's `userId` from its authentication response, then set the allowlist in the backend environment and restart the API. Apply the database migrations before using admin tools.

Administrators can view platform analytics, search and manage member accounts, approve or reject biodata, resolve safety reports, change discovery and review settings, and inspect an append-only admin activity log. Admin actions are persisted in the database and checked server-side; hiding the admin navigation link is not used as authorization.

### Verify the frontend

```bash
cd client
bun run lint
bun run build
```

## Project structure

```text
client/   React application and PWA
server/   FastAPI application, migrations, and seed data
```

## Database notes

- Apply Alembic migrations to the intended database before using database-backed API features.
- Keep demo seed data for development or explicitly approved demos; don't seed a live production database by default.
- For production, run migrations as a controlled backend deployment step—not as part of the Vercel frontend build.

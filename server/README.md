# NIKAH Backend — FastAPI + PostgreSQL

Production-structured async FastAPI backend designed for the NIKAH Bangladeshi Matrimony frontend.

## Prerequisites

- Python 3.14 (managed automatically by uv if needed)
- [uv](https://docs.astral.sh/uv/getting-started/installation/)
- Docker Desktop, if using the Docker Compose setup

## Quickstart with Docker Compose

From the project root (the directory containing `docker-compose.yml`):

```bash
docker compose up --build
```

This starts:
- **PostgreSQL 16** on `localhost:5432`
- **FastAPI API** on `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`)
- Runs Alembic migrations and seeds sample Bangladeshi biodata automatically.

## Connect the React Frontend

In the project root `.env` file, add:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Restart `npm run dev` on port `3000`. The frontend automatically switches from local demo mode to the live FastAPI backend.

## Local Development (Without Docker)

```bash
cd server
uv sync
[ -f .env ] || cp .env.example .env
uv run alembic upgrade head
uv run python -m app.services.seed
uv run fastapi dev
```

`uv sync` creates an isolated `.venv` and installs the exact versions from `uv.lock`.
Run commands with `uv run` so the virtual environment is selected automatically; manual activation is optional.
For production, the Docker image starts the app with `fastapi run`.

Manage dependencies with `uv add <package>` and `uv remove <package>`. To update locked
versions within the constraints in `pyproject.toml`, run `uv lock --upgrade`.

## Key Privacy & Trust Guarantees

- **Server-side contact masking**: Guardian phone numbers are never returned unmasked unless an interest between the two families is `accepted` and `contact_privacy != "private"`.
- **Independent verification columns**: `phone_verified_at`, `biodata_reviewed_at`, and `identity_verified_at` are stored as separate nullable timestamps.
- **Bidirectional blocking**: Blocked users are excluded in both directions inside PostgreSQL queries.

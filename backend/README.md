# NIKAH Backend — FastAPI + PostgreSQL

Production-structured async FastAPI backend designed for the NIKAH Bangladeshi Matrimony frontend.

## Quickstart with Docker Compose

```bash
cd backend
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

## Local Python Development (Without Docker)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
python -m app.services.seed
uvicorn app.main:app --reload --port 8000
```

## Key Privacy & Trust Guarantees

- **Server-side contact masking**: Guardian phone numbers are never returned unmasked unless an interest between the two families is `accepted` and `contact_privacy != "private"`.
- **Independent verification columns**: `phone_verified_at`, `biodata_reviewed_at`, and `identity_verified_at` are stored as separate nullable timestamps.
- **Bidirectional blocking**: Blocked users are excluded in both directions inside PostgreSQL queries.

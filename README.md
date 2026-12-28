# ATOM DROPS

A smart, multi-tenant ecosystem for product reuse (FYDP, UIU CSE).

```
frontend/   React + TypeScript + Vite + Tailwind CSS
backend/    Java 21 + Spring Boot + PostgreSQL
report/     Project report
```

## Run locally

1. Start PostgreSQL (Postgres.app). Database `atomdrops`, user `atomdrops`.
2. Secrets: copy `backend/.env.example` to `backend/.env` and fill it in (this file is git-ignored).
3. Backend: `cd backend && ./dev.sh` (starts PostgreSQL if needed, then Spring Boot) → http://localhost:8080
4. Frontend: `cd frontend && npm run dev` → http://localhost:5173

## Accounts and login

| Role | Sign up at | Approval |
|---|---|---|
| Customer | `/signup` | Active immediately |
| Seller | `/signup` | Under review until an admin approves |
| Repairer | `/signup` | Under review until an admin approves |
| Admin | cannot sign up | Logs in only at `/admin/login` |

- The first admin is created on startup from `ADMIN_EMAIL` / `ADMIN_PASSWORD`
  (locally in `backend/.env`, on Render as environment variables). There are no default credentials in the code.
- Login uses JWT: a 15-minute access token kept in memory plus a refresh token in an httpOnly cookie.
  Passwords are stored as BCrypt hashes.

### Backend environment variables (production)

| Variable | Purpose |
|---|---|
| `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` | Neon PostgreSQL |
| `JWT_SECRET` | At least 32 random characters |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | First platform admin |
| `GOOGLE_CLIENT_ID` | Google sign-in (free); leave empty to hide it |
| `CORS_ORIGINS` | Frontend URL(s), comma separated |
| `COOKIE_SECURE` | `true` on HTTPS |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Product photos (free plan). Without them photos go to `backend/uploads`, which Render does not keep |
| `DEMO_DATA` | `true` adds demo shops and products when the catalogue is empty |

### Google sign-in setup (free)

1. https://console.cloud.google.com → create a project.
2. *APIs & Services → OAuth consent screen*: External, app name ATOM DROPS.
3. *Credentials → Create credentials → OAuth client ID → Web application*.
   Authorized JavaScript origins: `http://localhost:5173` (and the Vercel URL later).
4. Copy the Client ID and start the backend with `GOOGLE_CLIENT_ID=<client id>`.

## Tests

Backend tests use their own local database, never the one in `backend/.env`:

```
createdb -h localhost -U postgres -O atomdrops atomdrops_test   # once
cd backend && ./mvnw test
```

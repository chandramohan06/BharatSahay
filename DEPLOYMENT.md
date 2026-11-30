# BharatSahay — Production Deployment Guide (Render + MongoDB Atlas)

This guide covers deploying the remaining BharatSahay services on **Render Free Tier** alongside the already-live Python AI service.

- **Repository:** `https://github.com/chandramohan06/BharatSahay` (branch: `main`)
- **Database:** MongoDB Atlas (Free M0 Cluster)
- **Live AI Service:** `https://bharatsahay-ai-eq80.onrender.com`

---

## 1. Health-Check URLs

| Service | Health Endpoint | Expected Response |
| --- | --- | --- |
| AI Service (Live) | `https://bharatsahay-ai-eq80.onrender.com/health` | `200 OK` JSON (`status`) |
| Backend API | `https://<your-api-service>.onrender.com/api/v1/health` | `200 OK` JSON (`success: true`, `aiService`) |
| Frontend Web | `https://<your-web-service>.onrender.com/` | `200 OK` HTML |

---

## 2. Render Backend Web Service (`bharatsahay-api`)

Create a **Web Service** on Render (or use the root `render.yaml` Blueprint) with these exact settings:

| Setting | Value |
| --- | --- |
| **Environment / Runtime** | `Node` |
| **Plan** | `Free` |
| **Root Directory** | *(leave blank / repo root)* |
| **Build Command** | `npm ci && npm run build:packages && npm run build --workspace=apps/api` |
| **Start Command** | `npm run start --workspace=apps/api` |
| **Health Check Path** | `/api/v1/health` |

### Backend Environment Variables

| Variable | Required | Value / Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | `production` |
| `PORT` | Yes | `10000` (Render default port) |
| `MONGODB_URI` | Yes | MongoDB Atlas SRV connection string (e.g. `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/bharatsahay?retryWrites=true&w=majority`) |
| `JWT_SECRET` | Yes | Strong random secret, **at least 32 characters** (must not be a dev placeholder) |
| `JWT_EXPIRES_IN` | No | `7d` (default) |
| `AI_SERVICE_URL` | Yes | `https://bharatsahay-ai-eq80.onrender.com` |
| `AI_REQUEST_TIMEOUT_MS` | No | `45000` (recommended on Render Free tier to accommodate AI cold starts) |
| `API_BASE_URL` | Yes | Public URL of this Render backend (e.g. `https://bharatsahay-api.onrender.com`) |
| `ALLOWED_ORIGINS` | Yes | Comma-separated frontend origins with **no trailing slash** (e.g. `https://bharatsahay-web.onrender.com`) |
| `ADMIN_EMAIL` | For seeding | Admin login email used by `seedAdmin` |
| `ADMIN_PASSWORD` | For seeding | Strong admin password (≥ 8 chars, not `CHANGE_ME`) |

> **Note on Ephemeral Storage:** Render Free Web Services use ephemeral local disk. Temporary files uploaded to `apps/api/uploads/temp_documents` are cleared on restart/redeploy.

---

## 3. Render Frontend Static Site (`bharatsahay-web`)

Create a **Static Site** on Render (or use `render.yaml`) with these exact settings:

| Setting | Value |
| --- | --- |
| **Plan** | `Free` |
| **Root Directory** | *(leave blank / repo root)* |
| **Build Command** | `npm ci && npm run build --workspace=apps/web` |
| **Publish Directory** | `apps/web/dist` |

### SPA Routing Rewrite Rule (Required)
In Render Dashboard → **Redirects/Rewrites** (already defined in `render.yaml`):
- **Source:** `/*`
- **Destination:** `/index.html`
- **Action:** `Rewrite`

### Frontend Environment Variables

| Variable | Required | Value / Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | `https://<your-api-service>.onrender.com/api/v1` (must include `/api/v1` and is baked in at build time) |

---

## 4. Recommended Deployment Sequence

1. **MongoDB Atlas:**
   - Ensure your M0 cluster is active, database user is created, and Network Access allows `0.0.0.0/0` (for Render dynamic outbound IPs).
   - Confirm `AI_SERVICE_URL` (`https://bharatsahay-ai-eq80.onrender.com`) and the AI service's `MONGODB_URI` point to the same Atlas database.
2. **Deploy Backend (`bharatsahay-api`):**
   - Create the Render Web Service with the build/start commands and env vars above.
   - Temporarily set `ALLOWED_ORIGINS` to `http://localhost:3000` if the frontend URL is not created yet.
   - Verify `https://<your-api-service>.onrender.com/api/v1/health` returns `200 OK`.
3. **Seed Initial Data (One-time):**
   - From a local terminal (with `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` set in `.env`) or Render Shell, run:
     ```bash
     npm run seed:schemes
     npm run seed:admin
     ```
4. **Deploy Frontend (`bharatsahay-web`):**
   - Create the Render Static Site with `VITE_API_BASE_URL=https://<your-api-service>.onrender.com/api/v1` and the `/* -> /index.html` rewrite rule.
   - Note the assigned `https://<your-web-service>.onrender.com` URL.
5. **Update Backend CORS:**
   - Set `ALLOWED_ORIGINS=https://<your-web-service>.onrender.com` in the Render Backend environment variables and redeploy/restart the backend.

---

## 5. Final Testing Checklist

- [ ] `https://bharatsahay-ai-eq80.onrender.com/health` returns `200 OK`.
- [ ] `https://<your-api-service>.onrender.com/api/v1/health` returns `200 OK` with `aiService: "healthy"` (after cold-start wake-up).
- [ ] Frontend loads at `https://<your-web-service>.onrender.com/` with no console or CORS errors.
- [ ] Direct navigation / page refresh on `/search`, `/eligibility`, `/documents`, `/login` loads properly (SPA rewrite working).
- [ ] Public scheme browsing and AI search return schemes from MongoDB Atlas / AI service.
- [ ] Citizen registration, login, and `/dashboard` access work with JWT auth.
- [ ] Admin login and `/admin` route work for the seeded admin account.

# Dayly — Daily Routine, Fitness, Nutrition & Goal Manager

**Dayly** is a mobile-first **MERN + Docker Compose Progressive Web App (PWA)** designed to unify daily routines, tasks, habits, workouts, nutrition, weight tracking, and multi-horizon goals in one calm, private dashboard.


---


## Architecture & Tech Stack

- **Frontend PWA:** React 19, Vite 6, Tailwind CSS v4, React Router v7, TanStack React Query v5, Recharts, Lucide React
- **Backend REST API:** Node.js 22 (ESM), Express 4, Zod validation, `bcryptjs`, `jsonwebtoken`, Helmet, CORS, `express-rate-limit`
- **Database & ODM:** MongoDB 8 + Mongoose 8 (`mongodb-memory-server` for isolated automated API tests)
- **Containers & Reverse Proxy:** Docker Compose (`dev` and `prod`), Nginx (static serving + `/api` proxy), `mongo-express` (dev UI on port `8081`)
- **Testing:** Vitest + Supertest

---

## Development Phases

-  **Phase 0 — Scope & Navigation:** Frozen v1 scope, user/admin roles, 13-screen navigation map (Desktop Sidebar + Mobile Bottom Tab Bar), and measurable acceptance criteria.
-  **Phase 1 — Environment & Docker Setup:** Multi-stage Dockerfiles, `docker-compose.yml`, `docker-compose.dev.yml`, `nginx.conf`, `.env.example`, `.gitignore`, and Baby Pink/Blush/Cream UI conventions.
-  **Phase 2 — Database Design & Calculation Engine:** 16+ Mongoose collections with `user_id` + `date` indexes and pure, unit-tested `calculations.js` service (BMI, Mifflin-St Jeor BMR, TDEE, safe-rate warning, protein bounds, MET burn, Goal Progress %).
-  **Phase 3 — Auth, Profile & Targets API:** Email/password JWT register/login/logout, body stats, diet & allergies, `kg`/`lb` & `cm`/`ft` units, timezone, theme, manual protein override, and `/api/v1/me/targets`.
-  **Phase 4 — Daily Routine, Tasks & Habits Tracker:** Categorized tasks (`health`, `work`, `study`, `personal`), recurring rules (`daily`, `weekly`, `custom`), reschedule/skip states, Morning Glow & Night Wind-Down routine templates, habit check-ins, streak counters, and 12-week heatmap.
-  **Phase 5 — Exercise Tracker & Workout Plans:** Seeded 21-exercise MET library + custom exercises, multi-set workout logger with automatic MET `calories_burned`, Push/Pull/Legs repeatable splits, and per-exercise Personal Records (PRs).
-  **Phase 6 — Nutrition, Water & Weekly Diet Plan:** Food search + Indian presets, meal logs, macro rings, `+250 ml` water quick-add, weekly planner, and grocery lists *(schemas & routes provisioned)*.
-  **Phase 7 — Weight, Body Measurements & Health Metrics:** Weight trend with 7-day moving average, projected goal date, body measurements, private photos, sleep/mood/steps/vitals, and supplement reminders *(schemas & routes provisioned)*.
-  **Phase 8 — Hierarchical Goals & Progress Aggregation:** 5-horizon goal tree (`week` → `year`), milestones, automatic log/task aggregation, and weekly/monthly reviews *(schemas & routes provisioned)*.
-  **Phase 9 — Dashboard, Reports, Reminders & PWA:** Full `/dashboard/today` aggregation, PDF/CSV export, `node-cron` + Web Push/Email reminders, and offline Service Worker sync *(route provisioned)*.
-  **Phase 10 — Testing, Hardening & Deployment:** Full E2E Playwright/Cypress suite, daily `mongodump` backups, production VPS/Nginx deployment, and error monitoring.

---

## Physiological & Goal Calculation Engine

All formulas live in [`server/services/calculations.js`](server/services/calculations.js) and are enforced server-side:

- **BMI:** $\text{weight (kg)} / \text{height (m)}^2$
- **BMR (Mifflin-St Jeor):**
  - Male: $10 \times \text{weight(kg)} + 6.25 \times \text{height(cm)} - 5 \times \text{age} + 5$
  - Female: $10 \times \text{weight(kg)} + 6.25 \times \text{height(cm)} - 5 \times \text{age} - 161$
  - Other: midpoint offset (`-78`)
- **TDEE:** $\text{BMR} \times \text{activity factor}$ (`sedentary: 1.2`, `light: 1.375`, `moderate: 1.55`, `very_active: 1.725`)
- **Calorie Target & Safe-Rate Guardrail:** Adjusts TDEE by `weekly_rate_kg * 1100` kcal/day for weight loss (minimum 1,200 kcal floor) or surplus for gain; triggers a warning whenever planned weight loss exceeds **1 kg/week**.
- **Protein Target:** `1.2–1.6 g/kg` (general fitness) or `1.6–2.2 g/kg` (muscle gain / active fat loss), with persistent manual user override.
- **Exercise Calories Burned:** $\text{MET} \times \text{weight (kg)} \times \text{duration (hours)}$ (adjusted by intensity multiplier).
- **Goal Progress %:** $((\text{current} - \text{start}) / (\text{target} - \text{start})) \times 100$ with zero-division and reversed weight-loss target guards.

---

## Repository Structure

```text
dayly/
├── client/                         # React (Vite + Tailwind CSS v4 + PWA)
│   ├── public/                     # manifest.json & SVG PWA icon
│   ├── src/
│   │   ├── components/             # Layout.jsx (sidebar + mobile tabs), UI.jsx (rings, cards, disclaimers)
│   │   ├── context/                # AuthContext.jsx (JWT, profile, targets, theme)
│   │   ├── pages/                  # Auth, Dashboard, Today, TasksRoutine, Habits, Workouts, Settings, ComingSoon
│   │   └── utils/                  # api.js client & units.js formatters
│   ├── Dockerfile                  # Multi-stage production Nginx image
│   └── Dockerfile.dev              # Vite dev hot-reload image
├── server/                         # Node.js 22 + Express REST API
│   ├── controllers/                # authController, taskController, routineController, habitController, workoutController
│   ├── middleware/                 # auth.js (JWT), validate.js (Zod), errorHandler.js
│   ├── models/                     # User, Goal, Task, Routine, Habit, Exercise, Workout, Nutrition, Wellness
│   ├── routes/                     # /api/v1 route definitions
│   ├── services/                   # calculations.js, seedLibrary.js
│   ├── tests/                      # calculations.test.js & api.test.js
│   ├── utils/                      # dateUtils.js (timezone & recurrence helpers)
│   ├── app.js                      # Express app factory
│   └── server.js                   # MongoDB connection & startup
├── nginx/
│   └── nginx.conf                  # Static React serving + /api reverse proxy
├── docs/                           # Technical documentation suite
├── docker-compose.yml              # Production stack
├── docker-compose.dev.yml          # Development stack + mongo-express (8081)
└── .env.example                    # Environment variable template
```

---

## Getting Started

### Prerequisites

- **Node.js** v22 LTS (tested with `v24.20.0`) & **npm**
- **MongoDB 8** (local, MongoDB Atlas, or via Docker Compose)
- **Docker & Docker Compose** (for containerized setup)

### 1. Local Development (Node.js + MongoDB)

```bash
# 1. Copy environment template
cp .env.example .env
# Edit .env with your MONGO_URI (e.g. mongodb://127.0.0.1:27017/dayly) and a strong JWT_SECRET

# 2. Install dependencies
npm --prefix server install
npm --prefix client install

# 3. Start backend API (port 5000) & frontend Vite server (port 5173)
npm --prefix server run dev
npm --prefix client run dev
```

Open `http://localhost:5173`. Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

### 2. Docker Compose (Development with Hot Reload)

```bash
docker compose -f docker-compose.dev.yml up --build
```

- **Frontend (Vite):** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api/v1/health`
- **Mongo Express UI:** `http://localhost:8081` (default credentials: `admin` / `daylydev`)

### 3. Docker Compose (Production with Nginx)

```bash
cp .env.example .env
# Set production JWT_SECRET and CLIENT_URL in .env
docker compose up --build -d
```

- **App & Reverse Proxy:** `http://localhost` (Nginx serves the static React build and proxies `/api/*` to `backend:5000`).

---

## Environment Variables

| Variable | Required | Default / Example | Description |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | Yes | `development` / `production` | Controls logging & error verbosity |
| `PORT` | Yes | `5000` | Express server port |
| `MONGO_URI` | Yes | `mongodb://mongo:27017/dayly` | MongoDB connection string |
| `JWT_SECRET` | Yes | *(set strong random string)* | Secret for signing Bearer JWT tokens |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin |
| `SMTP_*` / `VAPID_*` | No | *(empty)* | Reserved for Phase 9 email & Web Push reminders |

---

## Testing & Verification

Run the automated server unit + API integration suite (uses `mongodb-memory-server` for clean, isolated runs):

```bash
npm --prefix server test
```

Build the React client for production:

```bash
npm --prefix client run build
```

---

## Documentation Index

- **[docs/scope-and-architecture.md](docs/scope-and-architecture.md)** — Phase 0 v1 scope, roles, out-of-scope boundaries, 13-screen map, and Phase 0–5 acceptance checklist.
- **[docs/architecture.md](docs/architecture.md)** — Deep-dive system architecture, 16+ Mongoose schema reference, calculation flows, and frontend design tokens.
- **[docs/api-spec.md](docs/api-spec.md)** — Complete `/api/v1` REST endpoint documentation with request/response payloads and validation rules.
- **[docs/privacy-and-security.md](docs/privacy-and-security.md)** — Per-user isolation guarantees, security middleware, wellness disclaimers, and backup guidelines.
- **[docs/test-plan.md](docs/test-plan.md)** — 4-layer testing strategy, unit/API test coverage, and manual verification checklist.

---

## Wellness & Non-Medical Disclaimer

Dayly provides **general wellness guidance and personal organization**, not medical advice, clinical diagnosis, or treatment plans. Always consult a qualified doctor or registered dietitian before making significant changes to your diet, exercise intensity, or weight targets—especially if you have underlying medical conditions.

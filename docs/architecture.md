# Dayly — System Architecture & Data Model

## 1. High-Level System Architecture

Dayly follows a strict separation of concerns across four layers:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  1. Mobile-First PWA Client (React 19 + Vite + Tailwind v4 + Recharts) │
│     • Desktop Sidebar & Mobile Bottom Tab Bar (13-Screen Route Map)     │
│     • TanStack React Query Cache + AuthContext + Baby Pink/Blush Theme  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTPS / REST JSON (/api/v1/*)
┌───────────────────────────────────▼─────────────────────────────────────┐
│  2. Reverse Proxy (Nginx in Prod / Vite Proxy in Dev)                   │
│     • Serves static React bundle (/)                                   │
│     • Routes /api/* to Express backend on internal port 5000            │
│     • Attaches security headers (X-Frame-Options, nosniff, Referrer)    │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Internal Docker Network (Port 5000)
┌───────────────────────────────────▼─────────────────────────────────────┐
│  3. Express REST API Server (Node.js 22 ESM)                            │
│     • Security & Rate Limiting: helmet, cors, express-rate-limit        │
│     • Auth Gateway: JWT verification + bcryptjs password hashing        │
│     • Validation Layer: Zod request body & query parameter schemas      │
│     • Services: Deterministic Calculations (BMI/BMR/TDEE/MET), Seeders  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Internal Docker Network (Port 27017)
┌───────────────────────────────────▼─────────────────────────────────────┐
│  4. Persistence Layer (MongoDB 8 + Mongoose 8)                          │
│     • 16+ collections indexed by user_id + date                         │
│     • Named Docker volume (mongo_data / mongo_dev_data)                 │
└─────────────────────────────────────────────────────────────────────────┘
```

### Architecture Rule
The React client is strictly the presentation layer. **All physiological target calculations (BMI, BMR, TDEE, safe-rate warnings, protein ranges, MET calories burned) and all `user_id` ownership checks are enforced in Express controllers and services.**

---

## 2. Backend Module Layout (`server/`)

| Directory / File | Responsibility |
| :--- | :--- |
| `server.js` | Connects to MongoDB, seeds default Exercise & Indian Food libraries, and starts HTTP server |
| `app.js` | Express app factory (security headers, CORS, rate limiter, `/api/v1` route mounting, error handlers) |
| `middleware/auth.js` | `signToken`, `requireAuth` (verifies Bearer JWT and injects `req.user`) |
| `middleware/validate.js` | `validateBody(zodSchema)` and `validateQuery(zodSchema)` |
| `middleware/errorHandler.js` | Maps Mongoose `CastError`, `ValidationError`, duplicate keys (`11000`), and 404/500 errors |
| `services/calculations.js` | Pure, side-effect-free formulas for BMI, BMR, TDEE, calories, protein, MET burn, Goal %, and units |
| `services/seedLibrary.js` | Seeds 21 default exercises (with MET values) and 6 Indian food presets idempotently |
| `utils/dateUtils.js` | Timezone-aware `YYYY-MM-DD` formatting, date range enumeration, recurrence evaluation, and streak calculation |
| `controllers/*` | Business logic for `auth`, `tasks`, `routines`, `habits`, `exercises`, `workouts`, `workoutSplits` |
| `routes/*` | Route definitions + Zod schemas for `/auth`, `/me`, `/tasks`, `/routines`, `/habits`, `/exercises`, `/workouts`, `/workout-splits`, `/dashboard` |

---

## 3. Mongoose Data Model (16+ Collections)

Every user-owned document stores `user_id: ObjectId` (indexed) so queries always filter by `{ _id, user_id: req.user.id }`.

| Collection | Key Fields & Relationships | Indexes |
| :--- | :--- | :--- |
| `users` | `name`, `email` (unique), `password_hash` (`select: false`), `role`, `dob`, `gender`, `height_cm`, `current_weight_kg`, `target_weight_kg`, `goal_direction`, `weekly_rate_kg`, `activity_level`, `diet_type`, `allergies[]`, `protein_target_override`, `units { weight, height }`, `timezone`, `theme`, `reminder_times` | `email` (unique) |
| `goals` | `user_id`, `parent_goal_id` (self-ref), `title`, `category`, `goal_type`, `horizon` (`week`\|`month`\|`3month`\|`6month`\|`year`), `start_date`, `end_date`, `start_value`, `target_value`, `current_value`, `unit`, `status`, `notes` | `user_id`, `{ user_id, horizon, status }` |
| `goal_milestones` | `user_id`, `goal_id` (ref `Goal`), `title`, `due_date`, `status`, `order` | `user_id`, `goal_id` |
| `tasks` | `user_id`, `goal_id`, `routine_template_id`, `title`, `category`, `priority`, `date` (`YYYY-MM-DD`), `time`, `is_recurring`, `recurrence_rule { frequency, days_of_week, end_date }`, `status`, `completed_dates[]`, `skipped_dates[]`, `completed_at`, `notes` | `{ user_id, date }`, `{ user_id, is_recurring }` |
| `routine_templates` | `user_id`, `name`, `time_of_day` (`morning`\|`afternoon`\|`night`\|`anytime`), `category` | `user_id` |
| `routine_items` | `user_id`, `template_id` (ref `RoutineTemplate`), `title`, `order` | `user_id`, `template_id` |
| `habits` | `user_id`, `name`, `target_per_day`, `unit`, `color` | `user_id` |
| `habit_logs` | `user_id`, `habit_id` (ref `Habit`), `date`, `count`, `done` | `{ user_id, habit_id, date }` (unique) |
| `exercises` | `name`, `muscle_group`, `workout_type`, `met_value`, `is_custom`, `user_id` (nullable for shared library) | Text index on `name` + `muscle_group`, `user_id` |
| `workouts` | `user_id`, `date`, `title`, `type`, `duration_min`, `intensity`, `calories_burned`, `split_id`, `notes` | `{ user_id, date: -1 }` |
| `workout_sets` | `user_id`, `workout_id` (ref `Workout`), `exercise_id` (ref `Exercise`), `set_no`, `reps`, `weight_kg`, `distance_km`, `duration_min` | `user_id`, `workout_id`, `exercise_id` |
| `workout_splits` | `user_id`, `name`, `days [{ day_label, weekday, workout_type, exercises[] }]` | `user_id` |
| `foods` | `name`, `serving_size`, `serving_unit`, `calories`, `protein_g`, `carbs_g`, `fat_g`, `fiber_g`, `is_indian_preset`, `is_custom`, `user_id` | `user_id` |
| `meal_logs` | `user_id`, `date`, `meal_type`, `food_id`, `food_name` (snapshot), `quantity`, `calories`, `protein_g`, `carbs_g`, `fat_g` | `{ user_id, date }` |
| `diet_plans` / `diet_plan_items` | `DietPlan`: `user_id`, `week_start`, `name` · `DietPlanItem`: `user_id`, `plan_id`, `day`, `meal_type`, `food_id`, `quantity` | `user_id`, `plan_id` |
| `water_logs` | `user_id`, `date`, `amount_ml` | `{ user_id, date }` |
| `weight_logs` | `user_id`, `date`, `weight_kg`, `body_fat_pct`, `notes` | `{ user_id, date: -1 }` |
| `body_measurements` | `user_id`, `date`, `waist`, `chest`, `hips`, `arms`, `thighs` | `user_id` |
| `health_logs` | `user_id`, `date`, `sleep_hours`, `sleep_quality`, `mood`, `energy`, `steps`, `bp_systolic`, `bp_diastolic`, `blood_sugar`, `resting_hr` | `{ user_id, date: -1 }` |
| `reviews` | `user_id`, `period_type` (`weekly`\|`monthly`), `period_start`, `went_well`, `to_improve`, `rating` | `user_id` |
| `reminders` | `user_id`, `type`, `title`, `time`, `days_of_week[]`, `enabled` | `user_id` |

---

## 4. Key Application Flows

### Recurring Task Evaluation (Phase 4)
Instead of duplicating database rows endlessly, recurring tasks store a single parent `Task` with `recurrence_rule` (`daily`, `weekly`, or `custom` `days_of_week`) plus `completed_dates[]` and `skipped_dates[]` arrays. When querying `GET /api/v1/tasks?date=` or `?from=&to=`, `taskAppliesToDate()` evaluates whether each recurring task applies to every queried date and resolves its per-date effective status (`pending`, `completed`, `skipped`) alongside the day's completion percentage.

### MET Workout Calorie & PR Engine (Phase 5)
When logging a workout via `POST /api/v1/workouts`, the backend looks up the user's `current_weight_kg` and averages the `met_value` across exercises in `sets` (or uses a modality default MET if no sets were attached), scales by intensity (`low: 0.85`, `moderate: 1.0`, `high: 1.15`), and computes:
$$\text{calories\_burned} = \text{round}(\text{effectiveMET} \times \text{weight\_kg} \times (\text{duration\_min} / 60))$$
`GET /api/v1/workouts/prs` aggregates `WorkoutSet` documents by `exercise_id` to compute `max_weight_kg`, `max_reps`, `max_volume_kg` (`reps * weight_kg`), `max_distance_km`, and recent set history.

---

## 5. Frontend Architecture (`client/`)

- **Routing (`App.jsx`):** `ProtectedRoute` and `PublicOnlyRoute` wrap all 13 screen paths (`/auth`, `/dashboard`, `/today`, `/tasks`, `/habits`, `/workouts`, `/settings`, plus `/nutrition`, `/diet-plan`, `/weight`, `/health`, `/goals`, `/reports`).
- **State & Caching (`AuthContext.jsx` + React Query):** `AuthContext` manages the JWT token (`localStorage` key `dayly_token`), user profile, recalculated targets, and theme (`light` / `dark` persisted on `document.documentElement` and user profile). React Query invalidates `tasks`, `routines`, `habits`, `workouts`, and `dashboard` keys on mutations so the UI stays synchronized.
- **Responsive Navigation (`Layout.jsx`):** Uses a fixed left sidebar on `lg+` viewports and a sticky bottom tab bar on mobile screens (`< lg`).

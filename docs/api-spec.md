# Dayly REST API Reference (`/api/v1`)

**Base URL:** `/api/v1`  
**Content-Type:** `application/json`  
**Authentication:** Protected routes require `Authorization: Bearer <jwt_token>`.  
**Isolation:** Every protected resource query filters by `user_id: req.user.id`. Accessing another user's resource returns `404`.

---

## Standard Error Format

```json
{
  "error": "Validation failed",
  "details": [
    { "path": "email", "message": "Valid email is required" }
  ]
}
```

| Status | Meaning |
| :---: | :--- |
| `400` | Zod validation error or Mongoose `ValidationError` |
| `401` | Missing, invalid, or expired JWT |
| `404` | Resource not found (or owned by a different user) |
| `409` | Duplicate record (e.g., email already registered) |
| `429` | Rate limit exceeded |

---

## Health Check

### `GET /api/v1/health`
Public endpoint used by Docker Compose healthchecks.

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "db": "connected",
  "version": "1.0.0"
}
```

---

## Phase 3 — Authentication, Profile & Targets

### `POST /api/v1/auth/register`
Registers a new user, hashes the password via `bcryptjs`, seeds two starter routine templates (`Morning Glow Routine` & `Night Wind-Down`), and returns a JWT + calculated targets.

**Body:**
```json
{
  "name": "Ananya",
  "email": "ananya@example.com",
  "password": "Password123!",
  "gender": "female",
  "height_cm": 165,
  "current_weight_kg": 65,
  "target_weight_kg": 60,
  "goal_direction": "loss",
  "weekly_rate_kg": 0.5,
  "activity_level": "moderate"
}
```
**Response (`201 Created`):** `{ "token": "...", "user": { ... }, "targets": { ... } }`

### `POST /api/v1/auth/login`
**Body:** `{ "email": "ananya@example.com", "password": "Password123!" }`  
**Response (`200 OK`):** `{ "token": "...", "user": { ... }, "targets": { ... } }`

### `POST /api/v1/auth/logout` *(Auth required)*
**Response (`200 OK`):** `{ "message": "Logged out successfully" }`

### `GET /api/v1/me` *(Auth required)*
Returns the authenticated user's profile and preferences (password hash excluded).

### `PUT /api/v1/me` *(Auth required)*
Updates profile fields (`name`, `dob`, `gender`, `height_cm`, `current_weight_kg`, `target_weight_kg`, `goal_direction`, `weekly_rate_kg`, `activity_level`, `diet_type`, `allergies`, `protein_target_override`, `units`, `timezone`, `theme`, `reminder_times`) and returns updated `user` and recalculated `targets`.

### `GET /api/v1/me/targets` *(Auth required)*
Returns deterministic BMI, BMR, TDEE, daily calorie target, `safe_rate_warning` (`true` when weight-loss target exceeds `1 kg/week`), `protein` (`minGrams`, `maxGrams`, `suggestedGrams`, `effectiveGrams`, `isOverride`), `macros`, and `disclaimer`.

---

## Dashboard Summary

### `GET /api/v1/dashboard/today?date=YYYY-MM-DD` *(Auth required)*
Returns aggregated today metrics for Dashboard: `targets`, `tasks` (`total`, `completed`, `completion_pct`), `habits` (`total`, `completed_today`, `best_current_streak`), `workouts` (`today_count`, `today_duration_min`, `today_calories_burned`, `weekly_count`, `weekly_calories_burned`), `routines_count`, and daily wellness `tip`.

---

## Phase 4 — Tasks, Routine Templates & Habits

### Tasks
- **`GET /api/v1/tasks?date=YYYY-MM-DD`** (or `?from=YYYY-MM-DD&to=YYYY-MM-DD`)  
  Expands recurring tasks for the requested date(s) and returns `{ date, from, to, tasks, summary: { total, completed, pending, skipped, completion_pct } }`.
- **`POST /api/v1/tasks`**  
  Body: `{ title, category ("health"|"work"|"study"|"personal"), priority ("low"|"medium"|"high"), date, time, is_recurring, recurrence_rule: { frequency ("daily"|"weekly"|"custom"), days_of_week: [0..6], end_date }, notes, goal_id }`
- **`PUT /api/v1/tasks/:id`**  
  Updates fields, reschedules `date`, or sets `status` (`pending` | `completed` | `skipped` | `rescheduled`).
- **`PATCH /api/v1/tasks/:id/complete`**  
  Body: `{ date?: "YYYY-MM-DD", completed?: boolean }`. Updates per-date `completed_dates` for recurring tasks or `status` for single tasks.
- **`DELETE /api/v1/tasks/:id`**  
  Deletes task if owned by `req.user.id`.

### Routine Templates
- **`GET /api/v1/routines`** — Lists user's routine templates with ordered `items`.
- **`POST /api/v1/routines`** — Body: `{ name, time_of_day ("morning"|"afternoon"|"night"|"anytime"), category, items: [{ title, order }] }`.
- **`PUT /api/v1/routines/:id`** — Updates template metadata and replaces ordered checklist items.
- **`DELETE /api/v1/routines/:id`** — Deletes template and associated items.
- **`POST /api/v1/routines/:id/apply`** — Body: `{ date?: "YYYY-MM-DD" }`. Creates tasks from routine checklist items for that date (skipping duplicates already applied).

### Habits & Streaks
- **`GET /api/v1/habits?date=YYYY-MM-DD`** — Returns each habit with `today_count`, `today_done`, `current_streak`, `best_streak`, `total_completions`, and an 84-day (12-week) `heatmap` array.
- **`POST /api/v1/habits`** — Body: `{ name, target_per_day, unit, color }`.
- **`PUT /api/v1/habits/:id`** & **`DELETE /api/v1/habits/:id`**
- **`POST /api/v1/habits/:id/check`** — Body: `{ date?: "YYYY-MM-DD", count?: number, increment?: number }`. Toggles or increments the day's log and recalculates streaks.

---

## Phase 5 — Exercise Library, Workouts & Splits

### Exercises
- **`GET /api/v1/exercises?search=&muscle_group=&workout_type=`** — Lists seeded reference exercises plus user's custom exercises.
- **`POST /api/v1/exercises`** — Body: `{ name, muscle_group, workout_type, met_value }`. Creates a custom exercise (`is_custom: true`) scoped to the user.

### Workouts & Personal Records
- **`GET /api/v1/workouts?date=&from=&to=`** — Lists workouts with hydrated `sets` and `summary: { count, total_duration_min, total_calories_burned }`.
- **`POST /api/v1/workouts`** — Body: `{ date, title, type ("gym"|"running"|"yoga"|"walking"|"cycling"|"sports"), duration_min, intensity ("low"|"moderate"|"high"), split_id, notes, sets: [{ exercise_id, set_no, reps, weight_kg, distance_km, duration_min }] }`. Automatically computes `calories_burned` via MET formula.
- **`PUT /api/v1/workouts/:id`** — Updates workout/sets and recalculates `calories_burned`.
- **`DELETE /api/v1/workouts/:id`** — Deletes workout and its sets.
- **`GET /api/v1/workouts/prs`** — Returns per-exercise Personal Records (`max_weight_kg`, `max_reps`, `max_volume_kg`, `max_distance_km`, `last_logged_date`, `history`).

### Workout Splits
- **`GET /api/v1/workout-splits`** — Lists user's repeatable weekly splits.
- **`POST /api/v1/workout-splits`** — Body: `{ name, days: [{ day_label, weekday, workout_type, exercises: [{ exercise_id, exercise_name, target_sets, target_reps, target_weight_kg }] }] }`.
- **`POST /api/v1/workout-splits/seed-ppl`** — Creates a 3-day Push / Pull / Legs starter split mapped to the seeded exercise library.
- **`DELETE /api/v1/workout-splits/:id`** — Deletes split.

# Dayly — 4-Layer Test & Verification Plan

## Overview

Dayly verifies correctness across four complementary layers:
1. **Unit Tests** — Pure physiological, MET, goal-progress, and unit conversion logic.
2. **API Integration Tests** — Full Express + Mongoose request/response lifecycle with `supertest` and `mongodb-memory-server`.
3. **Build & E2E UI Flows** — Production bundling (`vite build`) and interactive browser flow verification.
4. **Manual & Operational Checks** — Responsive mobile tabs, light/dark themes, timezone behavior, and Docker health checks.

---

## Layer 1 — Unit Tests (`server/tests/calculations.test.js`)

Run via `npm --prefix server test`.

| Test Case | Verified Behavior |
| :--- | :--- |
| BMI calculation | Computes `weight / (height_m^2)` rounded to 1 decimal, categorizes Underweight/Normal/Overweight/Obesity, returns `0 / Unknown` on zero/invalid inputs |
| Mifflin-St Jeor BMR | Verifies exact male (`+5`) and female (`-161`) equations and invalid-input guards |
| TDEE multipliers | Confirms `1.2` (sedentary), `1.375` (light), `1.55` (moderate), and `1.725` (very active) |
| Safe-rate guardrail | Confirms `safeRateWarning: false` at `0.5 kg/week` and `safeRateWarning: true` with `1 kg/week` warning at `1.5 kg/week` |
| Protein bounds & override | Verifies `1.2–1.6` vs `1.6–2.2 g/kg` ranges and confirms manual `overrideGrams` persists as `effectiveGrams` |
| MET calories burned | Verifies `MET * weight_kg * (duration_min / 60)` and zero-input guards |
| Goal Progress % | Covers standard `0 -> 100`, reversed weight-loss targets (`80 -> 70` at `75` = `50%`), and zero-division when `target === start` |
| Unit conversions | Verifies round-trip `kg <-> lb` and `cm <-> ft/in` |

---

## Layer 2 — API Integration Tests (`server/tests/api.test.js`)

Runs against an isolated in-memory MongoDB instance (`mongodb-memory-server`) with seeded reference libraries before each test.

| Phase | Test Suite Coverage |
| :--- | :--- |
| **Phase 3** | Rejects unauthenticated `/api/v1/me` with `401`; registers user with bcrypt + JWT; updates weight/activity & verifies TDEE recalculation; persists manual `protein_target_override` across `/me/targets` |
| **Phase 4** | Creates daily recurring & single tasks; toggles recurring task completion for a specific date; checks `completion_pct` summary (`1/2 = 50%`); verifies starter routine seeding & `/routines/:id/apply`; tracks consecutive-day habit check-ins and `current_streak` / `best_streak` |
| **Phase 5** | Searches seeded exercise library; creates 3-day Push/Pull/Legs split (`/workout-splits/seed-ppl`); logs gym workout with sets and verifies automatic MET `calories_burned`; queries `/workouts/prs` for `max_weight_kg`; verifies **User B receives `404` when attempting to delete User A's workout** |

---

## Layer 3 — Frontend Build & UI Verification

```bash
npm --prefix client run build
```

Key UI flows to verify in browser (`http://localhost:5173`):
1. **Onboarding & Auth (`/auth`):** Register new account -> redirected to `/dashboard` with calculated BMI/BMR/TDEE/macros and wellness disclaimer.
2. **Fast Today Logging (`/today`):** Quick-add a task, tap a Morning/Night routine loader, check a habit, confirm progress ring updates immediately.
3. **Tasks & Routine Templates (`/tasks`):** Create a custom weekday recurring task, switch between Daily List / Weekly View / Routine Templates, reschedule a single task.
4. **Habits Heatmap (`/habits`):** Create a multi-tap habit (e.g., `3` glasses), increment check-in, confirm streak badge & 12-week baby pink heatmap cell updates.
5. **Workouts & Splits (`/workouts`):** Seed Push/Pull/Legs split, click "Log This Split Day →", adjust sets/reps/weight, save, confirm MET calories burned & new PR card under Personal Records.
6. **Profile & Safe-Rate Guardrail (`/settings`):** Set goal to Fat Loss at `1.4 kg/week`, save, confirm amber Safe-Rate Guardrail warning appears; set a manual protein override and confirm `(Custom override)` badge persists.

---

## Layer 4 — Manual & Operational Checks

- **Responsive Navigation:** Verify desktop left sidebar at `>= 1024px` and bottom tab bar at `< 1024px` (375px mobile viewport).
- **Theme Toggle:** Switch between **Baby Pink, Blush & Cream** (Light) and **Velvet Plum & Dusty Rose** (Dark) in header/sidebar and verify persistence across reload.
- **Docker Health Checks:** Confirm `docker compose ps` reports `healthy` for `mongo` and `backend`, and `GET /api/v1/health` returns `{ "status": "ok", "db": "connected" }`.

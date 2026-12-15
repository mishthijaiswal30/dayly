# Dayly — Phase 0 Scope, Navigation & Acceptance Criteria

## 1. Roles
- **User**: Manages their own profile, tasks, routine templates, habits, workouts, exercise PRs, meals, diet plans, weight, health metrics, goals, and exports.
- **Admin (optional)**: Manages shared reference databases (exercises and foods) and views aggregate usage statistics.

## 2. Out of Scope (v1)
- Medical diagnosis, clinical prescriptions, or treatment plans.
- Live wearable device or Google Fit sync.
- Social feeds, leaderboards, coach sharing, or family collaboration.
- Payments, subscriptions, or billing workflows.
- OTP, email verification, or 2FA for basic login.
- Barcode scanning, photo calorie estimation, or AI meal/workout generation.

## 3. 13-Screen Navigation Map
1. `/auth` — Landing / Login / Register (simple email & password)
2. `/dashboard` — Daily overview (summary, active goals, streaks, wellness tip)
3. `/today` — Fast-tap tasks, routine checklist, habits, quick-log controls
4. `/tasks` — Tasks & Routine (list, weekly/calendar views, Morning/Night templates)
5. `/workouts` — Workout log, Push/Pull/Legs splits, exercise library, PRs
6. `/nutrition` — Meal log, food search + Indian presets, water quick-add *(Phase 6)*
7. `/diet-plan` — Weekly meal planner & grocery list *(Phase 6)*
8. `/weight` — Weight logs, 7-day moving average, measurements, private photos *(Phase 7)*
9. `/health` — Sleep, mood/energy (1–5), steps, optional vitals *(Phase 7)*
10. `/goals` — Multi-horizon goal tree (weekly → 1-year) & reviews *(Phase 8)*
11. `/habits` — Daily habit check-ins, streaks, consistency heatmap
12. `/reports` — Weekly/monthly/yearly analytics & PDF/CSV export *(Phase 9)*
13. `/settings` — Profile & Settings (body stats, units, timezone, theme, targets)

Navigation: Left sidebar on desktop; bottom tab bar on mobile.

## 4. Visual Identity (Baby Pink, Blush & Cream)
- **Cream Canvas**: `#FDF8F5` / `#FAF2EE`
- **Blush Surfaces**: `#FCECE9` / `#F9DFDC` / `#FFFFFF` with `#F3D5D0` borders
- **Baby Pink Accents**: `#F4A5B8` / `#E87A96` / `#D45B7A`
- **Semantic Status**: Green (`#2F9E66`) on track, Amber (`#D9822B`) close, Red (`#D94B64`) off track
- **Dark Mode**: Velvet Plum (`#1C1216`) & Dusty Rose (`#F5A3B8`)

## 5. Acceptance Checklist (Phases 0–5)
- [x] Phase 0: Frozen v1 scope, 13-screen map, acceptance criteria.
- [x] Phase 1: Repository structure, Docker Compose (`dev` & `prod`), Nginx reverse proxy, `.env.example`.
- [x] Phase 2: All 16+ Mongoose models, indexes, and unit-tested `calculations.js` (BMI, Mifflin-St Jeor BMR, TDEE, calorie targets + >1 kg/week safe-rate warning, protein bounds, MET burn, Goal Progress %).
- [x] Phase 3: Email/password JWT auth (`/auth/register`, `/auth/login`, `/auth/logout`), `/me` profile & preferences, `/me/targets` with manual protein override, per-user isolation.
- [x] Phase 4: Tasks (categories, recurring rules, reschedule/skip, daily completion %), Routine templates (Morning/Night checklists), Habits (check-ins, streaks, heatmap).
- [x] Phase 5: Seeded exercise library, MET workout logging (`calories_burned`), repeatable splits (Push/Pull/Legs), and per-exercise Personal Records (PRs).

# Dayly — Privacy, Security & Wellness Policy

## 1. Strict Per-User Data Isolation

Personal health, routine, and fitness data must never leak across accounts:
- Every user-owned collection includes an indexed `user_id` (`ObjectId` referencing `User`).
- Every protected route passes through [`requireAuth`](../server/middleware/auth.js), which verifies the JWT signature and resolves `req.user.id` from the database.
- Every read, update, and delete operation explicitly scopes queries by `{ _id: id, user_id: req.user.id }` (never by `_id` alone). Requests targeting another user's resource IDs return `HTTP 404` without revealing whether the document exists.

---

## 2. Authentication & Application Security

| Control | Implementation |
| :--- | :--- |
| **Password Storage** | Hashed with `bcryptjs` (salt rounds = 10). `password_hash` is marked `select: false` in `User` schema and stripped from all API responses. |
| **Session Auth** | Signed Bearer JWT (`HS256`, default 7-day expiry) via `jsonwebtoken`. No OTP/2FA friction in v1. |
| **Input Validation** | All request bodies and query strings are validated with `zod` schemas before reaching controllers (`server/middleware/validate.js`), preventing unexpected fields and type confusion. |
| **HTTP Hardening** | `helmet` security headers on Express, `X-Frame-Options`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy` on Nginx. |
| **Rate Limiting** | `express-rate-limit` caps `/api` traffic at 300 requests per 15-minute window in non-test environments. |
| **Regex / Query Safety** | Search queries (e.g., `/exercises?search=`) escape RegExp metacharacters prior to building case-insensitive filters. |
| **Secrets Hygiene** | `.gitignore` excludes `.env`, `backups/`, `*.dump`, `server/uploads/`, and `node_modules/`. Only `.env.example` placeholders are committed. |

---

## 3. Data Minimization & Privacy Commitments (v1)

- **Minimal Collection:** Only fields explicitly needed for routine planning, workout logging, and energy/macro target calculation are collected.
- **Zero Third-Party Sharing:** No analytics trackers, ad networks, or external health data brokers are integrated.
- **Future Phases (6–10):** Private progress photos will remain outside public static web roots and be served exclusively behind authenticated `req.user.id` ownership checks; full JSON/CSV/PDF data export and permanent account deletion are scheduled in Phases 9–10.

---

## 4. Wellness & Non-Medical Disclaimer

Dayly is a personal organization and general wellness tracker—**not a medical device or clinical service**:
1. Every target calculation response (`GET /api/v1/me/targets` and `GET /api/v1/dashboard/today`) includes the standard wellness disclaimer encouraging consultation with a qualified doctor or registered dietitian.
2. The UI displays [`WellnessDisclaimer`](../client/src/components/UI.jsx) on both the **Dashboard** and **Profile & Settings** screens.
3. **Safe-Rate Guardrail:** If a user's weight-loss target rate exceeds `1 kg/week` (or implies a deficit over `1,100 kcal/day`), the calculation engine sets `safe_rate_warning: true` and surfaces an amber caution banner advising a gentler `0.25–0.5 kg/week` pace.

---

## 5. Database Backup & Recovery Operations

For production Docker deployments using the `mongo_data` volume:

```bash
# Create compressed snapshot
docker exec dayly-mongo mongodump --db dayly --archive=/tmp/dayly-$(date +%F).gz --gzip
docker cp dayly-mongo:/tmp/dayly-$(date +%F).gz ./backups/

# Restore snapshot into a clean container
docker cp ./backups/dayly-YYYY-MM-DD.gz dayly-mongo:/tmp/restore.gz
docker exec dayly-mongo mongorestore --gzip --archive=/tmp/restore.gz --drop
```

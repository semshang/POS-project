# SEM-POS — Deployment Checklist

This is the **infrastructure + configuration** checklist for taking SEM-POS to
production. The application code has already been hardened (tenant isolation,
money correctness, security middleware); the items below are the steps that can
only be done by whoever owns the servers and the app-store builds.

SEM-POS is a **multi-tenant** system: one shared backend (`apps/backend`) serves
many per-client mobile builds (`apps/mobile`). Do the **Backend** section once
per backend deployment; do the **Mobile build** section once per client app.

---

## 1. Backend server

### 1.1 Environment variables (`apps/backend/.env`)
Copy `.env.example` → `.env` and set:

- [ ] `MONGODB_URI` — production Mongo connection string (see replica-set note below).
- [ ] `JWT_SECRET` — strong random value, **≥ 32 chars**. Generate with
      `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
      Rotating this logs every user out; keep it stable and secret.
- [ ] `NODE_ENV=production`.
- [ ] `ALLOWED_ORIGINS` — comma-separated list of the web-admin origin(s), e.g.
      `https://admin.example.com`. Native mobile needs no entry (it sends no Origin).
- [ ] `GOOGLE_CLIENT_ID` — only if "Sign in with Google" is used; otherwise leave blank.
- [ ] `PORT` — optional; defaults to 8000. Match it to your reverse-proxy upstream.
- Payment-gateway keys (`RAZORPAY_*`, `KHALTI_*`, `FONEPAY_*`) are **not read by
  any code yet** — leave blank until that integration exists.

Never commit `.env`. It is git-ignored; keep it that way.

### 1.2 MongoDB
- [ ] Run Mongo as a **replica set** — even a single-node one. On a standalone
      `mongod` the server logs a warning and falls back to non-transactional
      writes, which leaves a small race-condition window on money/inventory/
      reservation updates. A replica set enables the transactional path
      (`app.js` transaction-support probe).
      Guide: https://www.mongodb.com/docs/manual/tutorial/convert-standalone-to-replica-set/
- [ ] Enable **authentication** on the database and use a least-privilege user in
      `MONGODB_URI`.
- [ ] Configure **automated backups** (e.g. `mongodump` on a schedule or a managed
      Atlas backup policy) and test a restore at least once. This is a money +
      reservations system — backups are non-negotiable.

### 1.3 HTTPS / reverse proxy
- [ ] Put a TLS-terminating reverse proxy (nginx / Caddy / a managed load
      balancer) in front of the Node process. All client traffic must be HTTPS —
      tokens travel in the `Authorization` header and must never cross plaintext.
- [ ] The app already sets `app.set("trust proxy", 1)` for a **single** proxy hop,
      so rate-limiting keys on the real client IP and `secure` cookies work. If
      you chain more than one proxy, raise that number in `app.js` to match.
- [ ] Forward `X-Forwarded-For` and `X-Forwarded-Proto` from the proxy.

### 1.4 Process & logs
- [ ] Run under a supervisor (pm2 / systemd / container orchestrator) with restart
      on crash. Do **not** run `nodemon` in production.
- [ ] Logs are written to `apps/backend/logs/` with rotation already configured
      (5 MB × 5 files per log). Ensure that directory is writable and on a volume
      with enough space; ship logs off-box if you need retention beyond rotation.
- [ ] Health check endpoint: `GET /api/health` (returns status + uptime) — wire it
      into your load balancer / uptime monitor.

### 1.5 First admin user — do NOT seed on prod
- [ ] **Never run `seed.js` or `scripts/reset_admin.js` against the production
      database.** They create/reset a well-known `admin@test.com` /
      `password123` account (they are guarded by `NODE_ENV`/`ALLOW_*` flags, but
      do not rely on that on prod).
- [ ] Create the first real admin with a strong, unique password through the
      proper flow, then verify the default test account does not exist.

---

## 2. Mobile build (`apps/mobile`, per client)

### 2.1 Point the build at the real backend
- [ ] `apps/mobile/eas.json` — replace the `EXPO_PUBLIC_API_URL` placeholder
      `"https://REPLACE_WITH_YOUR_SERVER_URL"` in **both** the `preview` and
      `production` build profiles with the real HTTPS backend URL. This value is
      **baked in at build time** — a build made with the placeholder cannot reach
      any server.

### 2.2 Disable cleartext HTTP for production
- [ ] `apps/mobile/app.json` — the `expo-build-properties` plugin currently sets
      Android `"usesCleartextTraffic": true` (needed for `http://` LAN testing in
      dev). For a production build pointed at an HTTPS backend, set this to
      `false` so the app refuses plaintext HTTP and tokens can't leak over the air.

### 2.3 Build & release
- [ ] Bump `app.json` `version` / Android `versionCode` (production profile already
      has `autoIncrement`) as appropriate.
- [ ] Build with EAS (`eas build --profile production --platform android`) and
      distribute the resulting APK/AAB to the client.
- [ ] Smoke-test the released build against the production backend: login, place
      an order (incl. a discount), take a payment, go offline→online sync.

---

## 3. Pre-flight verification (before each release)
- [ ] Run the backend test suite against a local `mongod`
      (tests use isolated `sem_pos_*_test` databases — they never touch `pos-db`).
- [ ] `cd apps/mobile && npx tsc --noEmit` is clean.
- [ ] Confirm tenant isolation on a staging DB with ≥ 2 outlets: one outlet's
      Owner cannot read or mutate another outlet's orders, logs, or settings.
- [ ] Confirm a manual discount is charged correctly (no overcharge) and shows on
      the receipt after refetch.

---

## 4. Multi-tenant reminder
The backend is generic and outlet-scoped — do not bake any single client's
values into server code. Per-client differences (branding, the API URL, the
app name/package id) live in that client's `apps/mobile` build config, not in
`apps/backend`. One backend can serve many outlets; one mobile build serves one.

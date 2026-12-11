# Genshin-Style Character Gacha System (Patched & Production-Ready)

Full-stack character-banner gacha system with server-side `crypto.randomInt` RNG, soft/hard pity, 50/50 guarantee tracking, Redis rate limiting, idempotent pulls, and a React + Vite frontend.

## Security & Logic Patches Applied
1. **Off-by-one pity fix:** `pullNumber = pulls_since_5star + 1` ensures soft pity starts on pull **74** (`+6%` per pull) and hard pity triggers on pull **90** (`100%`).
2. **50/50 pool isolation:** `pickItem` filters strictly with `featured = $3` so losing a 50/50 never drops the featured 5-star.
3. **Cryptographic RNG:** Uses `crypto.randomInt(0, 1_000_000)` instead of `Math.random()`.
4. **Auth & atomic currency deduction:** `userId` comes from a verified JWT; `users` and `pity_counters` rows are locked with `SELECT ... FOR UPDATE` inside a single PostgreSQL transaction.
5. **Idempotency & rate limiting:** Enforces `Idempotency-Key` headers (DB unique index + replay return) and Redis sliding-window rate limiting (`100` pulls/min/user).
6. **Complete schema & shop:** Adds `items`, `banner_items`, `shop_packages`, and `user_first_purchases` for 2x first-time top-up bonuses.
7. **Frontend fixes:** Triggers the 3D card-flip animation via state, distinguishes `Featured!` vs `Standard` 5-star badges, sends `Idempotency-Key`, and handles HTTP error responses safely.

## Quick Start (Docker Compose)
```bash
docker compose up --build
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

## Cloud Deployment (Render)
The Render Blueprint in `render.yaml` deploys the frontend and API together with managed PostgreSQL and Redis. The web service and managed data services use paid Render plans; review Render's current pricing before applying the Blueprint. Render generates the JWT secret automatically, and the app initializes its schema and seed data on startup.

To deploy, commit and push this configuration, then create a Blueprint in the Render dashboard and connect this repository. After Render completes the deployment, use the `gacha-app` service URL for the web app. Keep production credentials in Render's environment settings; do not put them in the repository.

## Local Development (Without Docker)
1. Start PostgreSQL and Redis, then run `db/schema.sql` and `db/seed.sql`.
2. Backend:
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm test
   npm run dev
   ```
3. Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

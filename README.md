# Bootcamp Tracker

A competitive programming bootcamp tracker built with Next.js (App Router), MongoDB Atlas + Mongoose, Tailwind CSS, and shadcn/ui. Automatically syncs solved problems from Codeforces and LeetCode, displays a live leaderboard, progress matrix, assignments, and attendance, and supports two independent deployments (e.g. males and females) from the same codebase via environment variables.

## Features

- **Public read-only views**: Leaderboard (All time / This week / By assignment), Progress Grid (students × problems with on-time vs. late indicators), Problems grouped by assignment, and Attendance grid.
- **Admin dashboard**: Password-protected with HTTP-only JWT cookies (`jose`), rate-limited login, and Next.js 16 `proxy.js` route protection.
  - **Students**: Add/edit/archive students with automatic Codeforces & LeetCode handle validation and history re-sync on handle change.
  - **Problems & Assignments**: Bulk URL parser with preview, deduplication, per-line error reporting, and assignment deadlines.
  - **Progress Grid Overrides**: Click any cell while logged in as admin to mark solved, mark unsolved (blocks auto-sync from re-adding), or clear override.
  - **Attendance**: Date-based sessions, reopen & edit past dates, mark all present, automatic attendance % (`(Present + Late) / (Present + Late + Absent)`, Excused excluded).
  - **Sync**: Sequential Codeforces queue (2s delay) + resilient LeetCode GraphQL sync, `SyncState` lock to prevent overlap, background stale-data trigger (>10 min), and cron endpoint.
  - **CSV Exports**: UTF-8 with BOM (Excel-ready) exports for Leaderboard, Progress Grid, and Attendance.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` from `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
   Fill in all required variables:
   - `MONGO_URI`: MongoDB connection string
   - `ADMIN_PASSWORD`: Admin login password
   - `JWT_SECRET`: Random string, **at least 32 characters**
   - `SYNC_TOKEN`: Secret header token for `POST /api/sync/run`
   - `BOOTCAMP_NAME` & `NEXT_PUBLIC_BOOTCAMP_NAME`: Display name (e.g. `CP Bootcamp — Cohort A`)
   - `BOOTCAMP_TIMEZONE`: IANA timezone for weekly leaderboard (default `UTC`)
   - `NEXT_PUBLIC_ACCENT`: 6-digit hex accent color (e.g. `#1D4ED8` or `#0F766E`)

3. Seed sample data (optional):
   ```bash
   node --env-file=.env.local scripts/seed.mjs
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Next.js dev server
- `npm run build` — Create production build
- `npm start` — Start production server
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit tests (`urlParser` and `syncMatching`)
- `node scripts/test-codeforces.mjs <handle>` — Test Codeforces API against a real handle
- `node scripts/test-leetcode.mjs <username>` — Test LeetCode GraphQL API against a real username

## Production Deployment Guide

### 1. MongoDB Atlas (M0 Free Cluster)
1. Create an **M0 Free** cluster in MongoDB Atlas (create two separate databases or two clusters for the two bootcamps).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, add `0.0.0.0/0` (required for Render's dynamic outbound IPs).
4. Copy the connection string into `MONGO_URI` (including the database name, e.g. `.../bootcamp_males?retryWrites=true&w=majority`).

### 2. Render Web Services (Two Deployments from One Repo)
1. Create **Web Service #1** (e.g. Males Bootcamp) connected to this GitHub repository:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment Variables**: set `MONGO_URI`, `ADMIN_PASSWORD`, `JWT_SECRET`, `SYNC_TOKEN`, `BOOTCAMP_NAME`, `BOOTCAMP_TIMEZONE`, `NEXT_PUBLIC_BOOTCAMP_NAME`, `NEXT_PUBLIC_ACCENT=#1D4ED8`.
2. Create **Web Service #2** (e.g. Females Bootcamp) from the **same repository**:
   - Same Build and Start commands.
   - Use its own `MONGO_URI` (separate DB), `ADMIN_PASSWORD`, `JWT_SECRET`, `SYNC_TOKEN`, `BOOTCAMP_NAME`, `NEXT_PUBLIC_BOOTCAMP_NAME`, and `NEXT_PUBLIC_ACCENT=#0F766E`.

### 3. Automated Keep-Alive & Sync (`cron-job.org`)
For each Render service, configure two jobs on [cron-job.org](https://cron-job.org):
1. **Keep-Alive Job**:
   - **Method**: `GET`
   - **URL**: `https://<your-service>.onrender.com/api/health`
   - **Schedule**: Every **10 minutes**
2. **Background Sync Job**:
   - **Method**: `POST`
   - **URL**: `https://<your-service>.onrender.com/api/sync/run`
   - **Header**: `x-sync-token: <your SYNC_TOKEN>`
   - **Schedule**: Every **15 minutes**

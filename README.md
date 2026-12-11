# Bootcamp Tracker

A competitive programming bootcamp scoreboard and tracker built with Next.js (App Router), MongoDB Atlas + Mongoose, Tailwind CSS, and shadcn/ui. Automatically syncs solved problems from Codeforces and LeetCode, displays standings, a per-problem progress matrix, assignments, and attendance, and supports multiple independent cohort deployments from the same codebase via environment variables.

## Features

- **Public read-only views**: Standings (All time / This week), Progress Matrix (students × problems with on-time vs. late indicators), Problems as a flat newest-first list with rating/difficulty and tag chips, and Attendance grid.
- **Admin mode**: Password-protected with HTTP-only JWT cookies (`jose`), rate-limited login, and Next.js 16 `proxy.js` route protection.
  - **Students**: Add/edit/archive students with automatic Codeforces & LeetCode handle validation (toggleable on the add form) and history re-sync on handle change. Bulk import via pasted lines (`Name, cfHandle, lcUsername`) with preview, duplicate/invalid per-row reporting, optional online handle verification (default on, CF checks batched), and a background sync kick after import.
  - **Problems**: Bulk URL parser with preview, deduplication, per-line error reporting, an “All problems” list with filter, and automatic real titles/metadata fetched on import (Refresh titles button backfills older problems).
  - **Progress Matrix Overrides**: Click any cell while logged in as admin to mark solved, mark unsolved (blocks auto-sync from re-adding), or clear override.
  - **Attendance**: Date-based sessions, reopen & edit past dates with confirmation, mark all present, automatic attendance % (`(Present + Late) / (Total sessions - Excused)`).
  - **Help Requests**: Students request help from Problems (per-problem button) or Progress (big "Need help" strip above the matrix) through a two-step wizard — search and pick your name (no default), then search and pick the unsolved question and confirm (cancel/withdraw anytime). Open requests show as a public amber LifeBuoy coloring on the Progress matrix cell; anyone can click the colored cell and remove it after confirming. Admins work the queue at `/admin/help` (mark resolved/reopen, open-count badge in the admin bar).
  - **Sync**: Sequential Codeforces queue (2s delay) + resilient LeetCode GraphQL sync, `SyncState` lock to prevent overlap, background stale-data trigger (>10 min), and cron endpoint.
  - **CSV Exports**: Admin-only UTF-8 with BOM (Excel-ready) exports for Standings, Progress Grid, and Attendance.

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
   - `BOOTCAMP_NAME` & `NEXT_PUBLIC_BOOTCAMP_NAME`: Display name (e.g. `Bootcamp Tracker`)
   - `BOOTCAMP_TZ`: IANA timezone for weekly standings (default `UTC`)
   - `NEXT_PUBLIC_BRAND_COLOR`: 6-digit hex brand color (e.g. `"#0F766E"`)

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
- `npm test` — Run Vitest unit tests (`urlParser`, `syncMatching`, `standings`)
- `node scripts/test-codeforces.mjs <handle>` — Test Codeforces API against a real handle
- `node scripts/test-leetcode.mjs <username>` — Test LeetCode GraphQL API against a real username

## Production Deployment Guide

### 1. MongoDB Atlas (M0 Free Cluster)
1. Create an **M0 Free** cluster in MongoDB Atlas (use a separate database or cluster per cohort deployment).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, add `0.0.0.0/0` (required for Render's dynamic outbound IPs).
4. Copy the connection string into `MONGO_URI` (including the database name, e.g. `.../bootcamp_tracker?retryWrites=true&w=majority`).

### 2. Render Web Services (Multiple Deployments from One Repo)
1. Create a **Web Service** connected to this GitHub repository:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment Variables**: set `MONGO_URI`, `ADMIN_PASSWORD`, `JWT_SECRET`, `SYNC_TOKEN`, `BOOTCAMP_NAME`, `BOOTCAMP_TZ`, `NEXT_PUBLIC_BOOTCAMP_NAME`, `NEXT_PUBLIC_BRAND_COLOR`.
2. To run additional independent cohorts from the **same repository**, create another Render Web Service with its own `MONGO_URI`, `ADMIN_PASSWORD`, `JWT_SECRET`, `SYNC_TOKEN`, `BOOTCAMP_NAME`, `NEXT_PUBLIC_BOOTCAMP_NAME`, and `NEXT_PUBLIC_BRAND_COLOR`.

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

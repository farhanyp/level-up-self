<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# QuestLog — Agent Instructions & Project Guide

## 1. Project Overview
**QuestLog** is a **Discipline & Habit Tracker** (MVP v3.1) built with a Dark Game HUD aesthetic.
- **Core features:** Multi-frequency quests (`DAILY`, `EVERY_N_DAYS`, `WEEKLY`, `MONTHLY`, `YEARLY`), live daily progress & `DAILY CLEAR` status, periodic summary & 365-day heatmap, daily streak & Rest Day protection, real-time server-authoritative Focus Timer via WebSocket, and installable PWA + VAPID Web Push notifications.
- **Explicit MVP boundaries:**
  - **No Coins/Points/Reward Shop or Money Tracking** (deferred to Phase 2).
  - **Single-Owner (Superadmin) Mode:** No `role` or `permission` tables/checks. Public registration is locked once the first user exists (`ALLOW_PUBLIC_SIGNUP="false"`).
- **Design docs:** See [doc/PRD.md](doc/PRD.md) and [doc/FEATURE-ANALYSIS-AND-SCHEMA.md](doc/FEATURE-ANALYSIS-AND-SCHEMA.md).

## 2. Tech Stack & Installed Versions
- **Runtime & Framework:** Node.js 24, Next.js `16.4.6` (App Router, `cacheComponents: true`), React `19.3.0` (`<Activity />`), TypeScript `5.x`
- **Custom Server & Realtime:** `server.ts` running Next.js + `ws` `8.23.1` on a single port (`3000`)
- **Database & ORM:** PostgreSQL 16 (`postgres:16-alpine` via Docker) + Prisma `7.10.1` (`@prisma/adapter-pg`, `pg`, `prisma.config.ts`)
- **Auth:** Better Auth `1.7.29` (email/password, database sessions in PostgreSQL via Prisma)
- **Styling & Icons:** Tailwind CSS `4.3.3` (`@tailwindcss/postcss`), `lucide-react`
- **Date & Timezone:** `date-fns` `4.x` + `@date-fns/tz`
- **PWA & Push:** Native `src/app/manifest.ts`, custom `public/sw.js`, `web-push` `3.6.7` (VAPID)
- **Testing & Validation:** `vitest` `2.1.9`, `zod` `3.24.x`

## 3. Repository Structure
```text
.
├── server.ts                       # Custom HTTP + Next.js + WebSocket (/ws) server
├── next.config.ts                  # Enables cacheComponents: true
├── prisma.config.ts                # Prisma v7 config (loads .env via process.loadEnvFile)
├── docker-compose.yml              # PostgreSQL 16 (questlog-db) & App (questlog-app)
├── Dockerfile                      # Multi-stage build running `npx tsx server.ts`
├── doc/
│   ├── PRD.md                      # Product Requirements Document v3.1
│   └── FEATURE-ANALYSIS-AND-SCHEMA.md
├── prisma/
│   ├── schema.prisma               # 6 core tables + Better Auth session/account tables
│   └── seed.ts                     # Seeds single superadmin account from .env
├── public/
│   ├── sw.js                       # App shell cache + Web Push + notificationclick
│   └── icons/                      # Maskable PWA SVG icons (192x192, 512x512)
└── src/
    ├── proxy.ts                    # Next.js 16 server-boundary auth guard
    ├── actions/
    │   └── quest-actions.ts        # Server Actions + updateTag() + WS broadcast
    ├── app/
    │   ├── manifest.ts             # Web App Manifest
    │   ├── layout.tsx              # Root dark layout + PwaRegister
    │   ├── login/ & register/      # Auth pages
    │   ├── api/auth/[...all]/      # Better Auth HTTP handler
    │   ├── api/push/subscribe/     # VAPID Push subscription endpoint
    │   └── (protected)/            # Authenticated pages (/, /summary, /settings)
    ├── components/
    │   ├── hud-shell.tsx           # Top HUD, <Activity /> Focus Timer, mobile nav
    │   ├── quest-board.tsx         # Daily banner, tabs, checklist, create modal
    │   ├── summary-dashboard.tsx   # Weekly/Monthly/Yearly stats & heatmap
    │   ├── focus-timer-bar.tsx     # Live WebSocket countdown timer
    │   ├── settings-panel.tsx      # Timezone, reset hour, Web Push opt-in
    │   ├── ws-provider.tsx         # WS client with visibilitychange/online sync
    │   └── pwa-register.tsx        # SW registration + offline banner
    └── lib/
        ├── auth.ts                 # Better Auth config + single-owner signup hook
        ├── auth-client.ts          # Better Auth React client
        ├── prisma.ts               # PrismaClient singleton with @prisma/adapter-pg
        ├── quest-dates.ts          # Pure activeDate, periodKey & schedule evaluator
        ├── quest-dates.test.ts     # Vitest unit tests for quest-dates
        ├── quest-service.ts        # ACID transactions for toggle, Rest Day & streak
        ├── cached-queries.ts       # "use cache" + cacheTag data loaders
        ├── ws-hub.ts               # Server-authoritative timer, sync & day-change loop
        └── push.ts                 # web-push VAPID sender
```

## 4. Architecture & Coding Rules
1. **Always run through `server.ts`:** Use `npm run dev` (`tsx watch server.ts`) and `npm start` (`tsx server.ts`). Running `next dev` or `next start` directly bypasses `/ws` WebSocket upgrades and the Focus Timer / day-reset background loop.
2. **Next.js 16 conventions:**
   - Route protection lives in `src/proxy.ts` (`export async function proxy(...)`), **not** `middleware.ts`.
   - Functions marked `"use cache"` in `src/lib/cached-queries.ts` must never call `headers()` or `cookies()`; pass `userId` and `activeDate` as arguments and tag with `cacheTag(...)`.
   - Server Actions in `src/actions/quest-actions.ts` must call `updateTag(...)` for immediate read-your-writes and notify connected devices via `getWsHub().broadcastToUser(...)`.
3. **Prisma v7 conventions:**
   - Generated client lives in `src/generated/prisma` (gitignored). Run `npx prisma generate` after modifying `prisma/schema.prisma`.
   - Import DB client only from `@/lib/prisma`.
4. **Domain & Date Logic:**
   - Keep `src/lib/quest-dates.ts` pure and unit-tested. `activeDate` shifts backward 1 day when local hour `< dailyResetHour`.
   - Daily Clear & Streak count only due quests on `activeDate` (`DAILY`, `EVERY_N_DAYS`, `WEEKLY` specific days, `MONTHLY` specific date, `YEARLY` specific date). Flexible quests (`WEEKLY`/`MONTHLY`/`YEARLY` `FLEXIBLE`) use period keys `YYYY-Www`, `YYYY-MM`, `YYYY` and do not block Daily Clear.
5. **WebSocket & Auth Security:**
   - `/ws` handshake in `server.ts` validates the Better Auth session cookie via `fromNodeHeaders(req.headers)`. Never accept client-supplied `userId` over WebSocket.
   - Ignore `/_next/*` upgrades in `server.ts` so Next.js HMR continues working.

## 5. Clean Architecture, Modularity & Best Practices
For all new features and refactors, follow a strict layered architecture and modular design:

1. **Service & Repository Pattern:**
   - **Repositories (`src/repositories/`):** Encapsulate all Prisma data-access queries and mutations per domain (e.g., `quest.repository.ts`, `summary.repository.ts`, `focus.repository.ts`, `push.repository.ts`). Repository functions should accept an optional `tx?: Prisma.TransactionClient` (defaulting to `prisma`) so they compose cleanly inside transactions. Avoid scattering raw `prisma.*` calls across Server Actions, API routes, or UI files.
   - **Services (`src/services/`):** Own business logic, domain invariants, streak/summary calculations, and `prisma.$transaction(...)` boundaries (e.g., `quest.service.ts`, `focus.service.ts`, `summary.service.ts`). Services must stay framework-agnostic (never import `next/headers`, `cookies()`, or `updateTag()`).
   - **Thin Boundary Handlers (`src/actions/`, `src/app/api/`, `src/lib/ws-hub.ts`):** Only handle session authentication, `zod` input validation, calling the service layer, triggering `updateTag(...)`, and broadcasting WebSocket/Push notifications.
2. **Modular & Reusable UI Components:**
   - Extract shared UI primitives (e.g., `Button`, `StatusPill`, `UnderlineTabs`, `DividedKpiStrip`, `EmptyState`, `Modal`) into `src/components/ui/` instead of duplicating markup or class strings across screens.
   - Keep feature components small, single-purpose, and aligned with [doc/DESIGN-SYSTEM.md](doc/DESIGN-SYSTEM.md) (`true-black-flat` CSS tokens, `Inter`, `tabular-nums`).
3. **Reusable Pure Helpers (`src/lib/`):**
   - Place date/timezone calculations, formatters, and shared `zod` schemas in pure, side-effect-free helper modules with corresponding Vitest unit tests (`*.test.ts`).
   - Never duplicate logic—extract a shared helper or parameterize variants cleanly.
4. **Code Quality & Verification:**
   - Enforce strict TypeScript (avoid `any`, define explicit DTOs), shallow nesting with early returns, and concise docstrings on new helpers/services/repositories.
   - Always run `npm test`, `npx tsc --noEmit`, and `npm run build` after making changes.

## 6. Known Workspace Notes / Pitfalls
- **Root `app/` vs `src/app/` conflict:** A leftover starter `app/` directory (`app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `app/favicon.ico`) currently exists at the repository root alongside `src/app/`. Next.js gives precedence to root `app/` over `src/app/`, which causes `next build` to only compile the starter `/` page instead of `src/app/`. Remove the root `app/` folder (after preserving `favicon.ico` in `src/app/`) before running the full application.
- **ESLint config:** `eslint.config.mjs` references `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`, which are not installed in `package.json` yet; verify or install ESLint packages before relying on `npm run lint`.

## 7. Common Commands
```powershell
# Start PostgreSQL container
docker compose up -d db

# Prisma & database setup
npx prisma generate
npx prisma db push
npm run db:seed

# Verification
npm test
npx tsc --noEmit
npm run build

# Development (custom server + Next.js + WebSocket)
npm run dev
```

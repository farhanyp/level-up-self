<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# QuestLog — Agent Instructions & Project Guide

## 1. Project Overview
**QuestLog** is a **Discipline, Routine, Growth & Personal Finance Tracker** (MVP v3.1 + Phase 2 Finance) built with the `true-black-flat` dark design system ([doc/DESIGN-SYSTEM.md](doc/DESIGN-SYSTEM.md)).
- **Core features:**
  - Multi-frequency quests (`DAILY`, `EVERY_N_DAYS`, `WEEKLY`, `MONTHLY`, `YEARLY`) categorized into `BASELINE` vs `DISCIPLINE` (`QuestCategory`).
  - Live daily progress, `DAILY CLEAR` status, daily streak calculation, and Rest Day protection.
  - Growth Metrics & Quick Logging (`GrowthMetric`, `GrowthLog`, `GrowthDirection`: `UP` | `DOWN`) with optional `startValue`/`targetValue`, trend stats (`IMPROVING`, `PLATEAU`, `REGRESSING`, `INSUFFICIENT`), optional routine quest linking (`linkedQuestId`), and `autoLogFocus` (auto-incrementing today's growth log when a linked Focus Timer session completes).
  - Analytics Dashboard (`/dashboard`) with weekly/monthly completion rates (`avgDailyRate` & `aggregateRate`), Discipline-only vs All-quests view, 30-day routine completion chart, 7d/30d per-quest consistency breakdown, 365-day heatmap, growth trend charts, flexible period status, and recent focus sessions.
  - **Personal Finance Module (`/finance/*`):**
    - Dedicated routes in collapsible sidebar dropdown `Finance`: `/finance` (Overview), `/finance/wallets` (Wallets), `/finance/transactions` (Transactions), `/finance/categories` (Categories), and `/finance/reports` (Reports).
    - Dynamic Wallets / Envelopes (`Wallet`) with `WalletType` (`CASH`, `BANK`, `E_WALLET`, `BUDGET_ENVELOPE`, `SAVINGS`), `initialBalance` (may be `0`), **Minimum Balance hold (`minBalance`)**, **Lock Wallet (`isLocked`, blocks outflows while allowing deposits/incoming transfers)**, optional `monthlyTarget`, and `includeInTotal`.
    - Transactions (`FinanceTransaction`: `EXPENSE`, `INCOME`, `TRANSFER`) with dynamic `FinanceCategory` (`EXPENSE` | `INCOME`), item/description (`title`), optional `note`, and optional transfer admin fee (`feeAmount`). Starts completely empty (no auto-seeding).
    - **Non-destructive delete:** Deleting a `Wallet`, `FinanceCategory`, or `FinanceTransaction` never deletes related entities (`onDelete: SetNull` + `walletNameSnapshot`, `targetWalletNameSnapshot`, `categoryNameSnapshot` preserve full transaction history and historical labels in ledgers and reports).
    - Strict balance validation inside `prisma.$transaction`: `createWallet` and `INCOME` deposits may start/stay below `minBalance`, while outflows (`EXPENSE`, outgoing `TRANSFER`) and balance-reducing edits/deletes reject `currentBalance < 0` or dropping below `minBalance`.
    - Multi-period Reports (`/finance/reports`: Monthly, 7d, 30d, Yearly, Custom Range) with cashflow KPIs, SVG `CashflowChart`, category breakdown with drill-down links, and per-wallet period flow summary.
  - Real-time server-authoritative Focus Timer via WebSocket (`/ws`) with cross-device sync, optional quest link & custom label, Web Audio API tick/chime (`src/lib/focus-audio.ts`), and persistent state across routes via React 19 `<Activity />`.
  - Installable PWA (`src/app/manifest.ts`, custom `public/sw.js` with cache `questlog-shell-v3`) + VAPID Web Push notifications (focus session completion & 2-hours-before-reset reminder).
- **Explicit boundaries:**
  - **No Coins/Points/Reward Shop** (gamification tokens remain out of scope).
  - **Single-Owner (Superadmin) Mode:** No `role` or `permission` tables/checks. Public registration is locked once the first user exists (`ALLOW_PUBLIC_SIGNUP="false"`).
- **Design docs:** See [doc/PRD.md](doc/PRD.md), [doc/FEATURE-ANALYSIS-AND-SCHEMA.md](doc/FEATURE-ANALYSIS-AND-SCHEMA.md), and [doc/DESIGN-SYSTEM.md](doc/DESIGN-SYSTEM.md).

## 2. Tech Stack & Installed Versions
- **Runtime & Framework:** Node.js `24.21.0`, Next.js `16.4.6` (App Router, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.0` (`<Activity />`), TypeScript `5.7.x`
- **Custom Server & Realtime:** `server.ts` running Next.js + `ws` `8.23.1` on a single port (`3000`)
- **Database & ORM:** PostgreSQL + Prisma `7.10.1` (`@prisma/adapter-pg`, `pg`, `prisma.config.ts`)
- **Auth:** Better Auth `1.7.29` (email/password, database sessions in PostgreSQL via Prisma)
- **Styling & Icons:** Tailwind CSS `4.3.3` (`@tailwindcss/postcss`), `lucide-react` `0.468.0`, `clsx`, `tailwind-merge`
- **Date & Timezone:** `date-fns` `4.4.0` + `@date-fns/tz` `1.5.0`
- **PWA & Push:** Native `src/app/manifest.ts`, custom `public/sw.js`, `web-push` `3.6.7` (VAPID)
- **Testing & Validation:** `vitest` `2.1.9`, `zod` `3.25.x`

## 3. Repository Structure
```text
.
├── server.ts                         # Custom HTTP + Next.js + WebSocket (/ws) server
├── next.config.ts                    # cacheComponents: true, partialPrefetching: true
├── prisma.config.ts                  # Prisma v7 config (loads .env via process.loadEnvFile)
├── docker-compose.yml                # Production app service (Dokploy/VPS external networks)
├── Dockerfile                        # Multi-stage node:24-alpine running `prisma db push && tsx server.ts`
├── doc/
│   ├── PRD.md                        # Product Requirements Document v3.1
│   ├── FEATURE-ANALYSIS-AND-SCHEMA.md
│   └── DESIGN-SYSTEM.md              # true-black-flat tokens, typography & UI rules
├── prisma/
│   ├── schema.prisma                 # 10 domain models + 4 Better Auth models (14 total)
│   └── seed.ts                       # Seeds single superadmin account from .env
├── public/
│   ├── sw.js                         # App shell cache (questlog-shell-v3) + Web Push + notificationclick
│   └── icons/                        # Maskable PWA SVG icons (192x192, 512x512)
└── src/
    ├── proxy.ts                      # Next.js 16 server-boundary auth guard
    ├── actions/
    │   ├── quest-actions.ts          # Quest, Rest Day & preference Server Actions + updateTag() + WS broadcast
    │   ├── growth-actions.ts         # Growth metric & log Server Actions + updateTag()
    │   └── finance-actions.ts        # Wallet, category & transaction Server Actions + updateTag()
    ├── app/
    │   ├── manifest.ts               # Web App Manifest
    │   ├── layout.tsx                # Root dark layout (Inter font) + PwaRegister
    │   ├── globals.css               # true-black-flat CSS tokens & mobile <dialog> drawer styles
    │   ├── favicon.ico               # App icon
    │   ├── login/ & register/        # Public auth pages
    │   ├── api/auth/[...all]/        # Better Auth HTTP handler
    │   ├── api/push/subscribe/       # VAPID Push subscription endpoint (POST/DELETE)
    │   └── (protected)/              # Authenticated routes
    │       ├── layout.tsx            # <Suspense> WsProvider + HudShell
    │       ├── page.tsx              # Daily Quest Board (/)
    │       ├── quests/page.tsx       # Manage Quests & Growth Metrics (/quests)
    │       ├── dashboard/page.tsx    # Analytics, Heatmap & Growth Dashboard (/dashboard)
    │       ├── finance/
    │       │   ├── page.tsx          # Finance Overview (/finance)
    │       │   ├── wallets/page.tsx  # Dynamic Wallets Management (/finance/wallets)
    │       │   ├── transactions/page.tsx # Transaction Ledger (/finance/transactions)
    │       │   ├── categories/page.tsx   # Dynamic Categories (/finance/categories)
    │       │   └── reports/page.tsx      # Multi-period Cashflow & Category Reports (/finance/reports)
    │       └── settings/page.tsx     # Timezone, dailyResetHour & Web Push (/settings)
    ├── components/
    │   ├── ui/                       # Reusable primitives
    │   │   ├── button.tsx
    │   │   ├── divided-kpi-strip.tsx
    │   │   ├── empty-state.tsx
    │   │   ├── modal.tsx
    │   │   ├── status-pill.tsx
    │   │   └── underline-tabs.tsx
    │   ├── charts/                   # Data visualization components
    │   │   ├── cashflow-chart.tsx
    │   │   ├── growth-trend-chart.tsx
    │   │   └── routine-completion-chart.tsx
    │   ├── finance/                  # Finance feature components & modals
    │   │   ├── category-form-modal.tsx
    │   │   ├── finance-categories.tsx
    │   │   ├── finance-overview.tsx
    │   │   ├── finance-reports.tsx
    │   │   ├── finance-transactions.tsx
    │   │   ├── finance-wallets.tsx
    │   │   ├── transaction-form-modal.tsx
    │   │   └── wallet-form-modal.tsx
    │   ├── hud-shell.tsx             # Sidebar nav (flat & collapsible dropdowns), mobile drawer, <Activity /> Focus Timer
    │   ├── quest-board.tsx           # Daily banner, tabs, checklist & quick growth log
    │   ├── quest-manager.tsx         # Quest & growth metric management view
    │   ├── quest-form-modal.tsx      # Create/edit quest modal
    │   ├── growth-quick-log.tsx      # Inline daily growth metric logger
    │   ├── growth-manager.tsx        # Growth metric CRUD & archive list
    │   ├── growth-form-modal.tsx     # Create/edit growth metric modal
    │   ├── summary-dashboard.tsx     # Weekly/Monthly/30d stats, consistency & 365-day heatmap
    │   ├── focus-timer-bar.tsx       # Live WebSocket countdown timer + audio ticks
    │   ├── settings-panel.tsx        # Timezone, reset hour, Web Push opt-in
    │   ├── ws-provider.tsx           # WS client with visibilitychange/online sync
    │   └── pwa-register.tsx          # SW registration + offline banner
    ├── repositories/                 # Prisma data-access layer (optional tx?: TransactionClient)
    │   ├── finance.repository.ts
    │   ├── focus.repository.ts
    │   ├── growth.repository.ts
    │   ├── push.repository.ts
    │   ├── quest.repository.ts
    │   ├── summary.repository.ts
    │   └── user.repository.ts
    ├── services/                     # Framework-agnostic business logic & $transaction boundaries
    │   ├── finance.service.ts
    │   ├── focus.service.ts
    │   ├── growth.service.ts
    │   ├── quest.service.ts
    │   └── summary.service.ts
    └── lib/
        ├── auth.ts                   # Better Auth config + single-owner signup hook
        ├── auth-client.ts            # Better Auth React client
        ├── prisma.ts                 # PrismaClient singleton with @prisma/adapter-pg
        ├── cached-queries.ts         # "use cache" + cacheTag data loaders
        ├── ws-hub.ts                 # Server-authoritative timer, sync & day-change/reminder loop
        ├── push.ts                   # web-push VAPID sender (auto-prunes 404/410)
        ├── focus-audio.ts            # Web Audio API tick/tock & completion chime
        ├── quest-dates.ts            # Pure activeDate, periodKey & schedule evaluator
        ├── quest-dates.test.ts       # Vitest tests for quest-dates
        ├── analytics.ts              # Pure rate, streak, consistency & growth trend math
        ├── analytics.test.ts         # Vitest tests for analytics
        ├── finance-analytics.ts      # Pure wallet balance, cashflow & category breakdown math
        ├── finance-analytics.test.ts # Vitest tests for finance-analytics & finance-schemas
        ├── formatters.ts             # Pure countdown, metric, string-to-number & IDR Rupiah helpers
        ├── formatters.test.ts        # Vitest tests for formatters & Rupiah helpers
        ├── schema-helpers.ts         # Shared Zod string-to-number & Rupiah coercers
        ├── quest-schemas.ts          # Zod schemas for quests & preferences
        ├── growth-schemas.ts         # Zod schemas for growth metrics & logs
        └── finance-schemas.ts        # Zod schemas for wallets, categories & transactions
```

## 4. Architecture & Coding Rules
1. **Always run through `server.ts`:** Use `npm run dev` (`tsx watch server.ts`) and `tsx server.ts` in production. Running `next dev` or `next start` directly bypasses `/ws` WebSocket upgrades and the Focus Timer / day-reset background loop.
2. **Next.js 16 conventions:**
   - Route protection lives in `src/proxy.ts` (`export async function proxy(...)`), **not** `middleware.ts`.
   - With `cacheComponents: true`, wrap Server Components that read `headers()` / session in `<Suspense>`.
   - Functions marked `"use cache"` in `src/lib/cached-queries.ts` must never call `headers()` or `cookies()`; pass `userId` and `activeDate` as arguments and tag with `cacheTag("quests-${userId}")`, `cacheTag("summary-${userId}")`, `cacheTag("growth-${userId}")`, and/or `cacheTag("finance-${userId}")`.
   - Server Actions in `src/actions/quest-actions.ts`, `src/actions/growth-actions.ts`, and `src/actions/finance-actions.ts` must call `updateTag(...)` for immediate read-your-writes. Quest toggle also broadcasts `quest:synced` via `getWsHub().broadcastToUser(...)`.
3. **Prisma v7 conventions:**
   - Generated client lives in `src/generated/prisma` (gitignored). Run `npm run db:generate` after cloning or modifying `prisma/schema.prisma`.
   - Import DB client only from `@/lib/prisma`.
4. **Domain, Date & Analytics Logic:**
   - Keep `src/lib/quest-dates.ts`, `src/lib/analytics.ts`, `src/lib/finance-analytics.ts`, and `src/lib/formatters.ts` pure and unit-tested.
   - `activeDate` shifts backward 1 day when local hour `< dailyResetHour`.
   - Daily Clear & Streak count only due quests on `activeDate` (`DAILY`, `EVERY_N_DAYS`, `WEEKLY` specific days, `MONTHLY` specific date, `YEARLY` specific date). Flexible quests (`WEEKLY`/`MONTHLY`/`YEARLY` `FLEXIBLE`) use period keys `YYYY-Www`, `YYYY-MM`, `YYYY` and do not block Daily Clear.
   - `QuestCategory` distinguishes `BASELINE` vs `DISCIPLINE` (the dashboard tracks Discipline-only rates alongside overall rates).
   - When a Focus Timer session linked to a `questId` completes, `completeFocusSession` auto-increments today's `GrowthLog` for every `GrowthMetric` with that `linkedQuestId` and `autoLogFocus: true`.
   - **Finance domain invariants:** IDR amounts are stored as `BigInt` in PostgreSQL and mapped to `number` in service DTOs. Wallet balances are derived via `GROUP BY` aggregates (`initialBalance + income - expense - transferOut - feeAmount + transferIn`), never cached on `Wallet`. `TRANSFER` principal is excluded from Income/Expense totals while `feeAmount` counts toward Expense (`"Biaya Admin Transfer"`). Locked wallets (`isLocked`) reject outflows (`EXPENSE`, outgoing `TRANSFER`) while permitting inflows. Deleting a `Wallet` or `FinanceCategory` snapshots its name onto related `FinanceTransaction` rows before `ON DELETE SET NULL` so transaction history and reports remain intact. Optional **auto-cover transfers** link a cover `TRANSFER` to its parent `EXPENSE` via self-relation `linkedExpenseId` (`onDelete: Cascade`), executing both atomically inside `prisma.$transaction`; they are hidden by default on `/finance` and `/finance/transactions` (summarized on the parent expense row) with a toggle to audit. **Debt tracking (`/finance/debts`):** `DebtParty` & `DebtEntry` (`ADD` | `REPAY`) track **your own debts (payable — money you owe them)**. Derived `netBalance = totalAdded - totalRepaid` (positive = you owe them, negative = overpaid / owed to you) without affecting wallet balances or cashflow totals. Linking a person on a transaction accepts optional `debtKind` (`ADD` by default so using their funds adds to your debt, or `REPAY` to pay off) via `transactionId @unique` (`onDelete: Cascade` so deleting a transaction reverts debt cleanly, while deleting a `DebtParty` or `DebtEntry` keeps wallet transactions intact). When `debtKind === "ADD"` on `EXPENSE`/`TRANSFER`, `walletId` may be `null` (funded by that person's money, so no personal wallet balance is deducted); when `debtKind === "REPAY"` on `TRANSFER`, `targetWalletId` may be `null` (sent from your wallet to pay off that person). **Life-Time module (`/finance/lifetime`, isolated from Discipline/Quests):** `LifetimeProfile`, `LifetimeWalletRole` (`ESSENTIAL` | `OPERATIONAL` | `SAVINGS`), `SurvivalItem`, and `FinanceCategory.isEssential` compute a 2-stage survival runway (`essentialCovered = essentialWalletBalance + essentialPaidThisMonth`, then `operational + savings` overflow), using `effectiveDailyBurn = Math.max(estimatedDailyBurn, actualEssential30d / 30)`. Debt impact is cash-first (projected as `debtDaysCost` without deducting current runway until paid). `TransactionFormModal` shows live time-cost (+ optional work hours) and asks for an extra inline confirmation on non-essential expenses `>= bigPurchaseDays`.
5. **WebSocket & Auth Security:**
   - `/ws` handshake in `server.ts` validates the Better Auth session cookie via `fromNodeHeaders(req.headers)`. Never accept client-supplied `userId` over WebSocket.
   - Ignore non-`/ws` upgrades (such as `/_next/*`) in `server.ts` so Next.js HMR continues working.
6. **Design System ([doc/DESIGN-SYSTEM.md](doc/DESIGN-SYSTEM.md)):**
   - Use `true-black-flat` CSS tokens from `src/app/globals.css` (`--ground: #000000`, `--surface: #111111`, `--raised: #2a2a2a`), `Inter` font, and `.num` (`tabular-nums`) for all numeric values.
   - Primary actions use inverted white pills (`--primary-bg: #ffffff`, `--primary-ink: #000000`).
   - Reserve Discipline Lime (`--accent: #c6f24e`) strictly for data & status (<= 3% screen area). Avoid navy/slate backgrounds, `backdrop-blur`, glows, gradients, violet/indigo, and emojis in UI chrome.

## 5. Clean Architecture, Modularity & Best Practices
The codebase follows a strict layered architecture — maintain these boundaries for all new features and refactors:

1. **Service & Repository Pattern:**
   - **Repositories (`src/repositories/`):** Encapsulate all Prisma queries and mutations per domain (`quest`, `summary`, `growth`, `focus`, `push`, `user`). Repository functions accept an optional `tx?: Prisma.TransactionClient` (defaulting to `prisma`) so they compose inside transactions. Do not scatter raw `prisma.*` calls across Server Actions, API routes, or UI components.
   - **Services (`src/services/`):** Own business logic, domain invariants, streak/summary/growth calculations, DTO definitions, and `prisma.$transaction(...)` boundaries. Keep services framework-agnostic (never import `next/headers`, `cookies()`, or `updateTag()`).
   - **Thin Boundary Handlers (`src/actions/`, `src/app/api/`, `src/lib/ws-hub.ts`):** Only handle session authentication, `zod` input validation, calling services (or push repository in `/api/push/subscribe`), triggering `updateTag(...)`, and broadcasting WebSocket/Push notifications.
2. **Modular & Reusable UI Components:**
   - Reuse shared primitives in `src/components/ui/` and chart components in `src/components/charts/` instead of duplicating markup or token classes.
   - Keep feature components focused and aligned with [doc/DESIGN-SYSTEM.md](doc/DESIGN-SYSTEM.md).
3. **Reusable Pure Helpers (`src/lib/`):**
   - Place date/timezone math, analytics, formatters, and shared `zod` schemas in pure, side-effect-free modules with corresponding Vitest unit tests (`*.test.ts`).
4. **Code Quality & Verification:**
   - Enforce strict TypeScript (avoid `any`, define explicit DTOs), shallow nesting with early returns, and concise docstrings on helpers/services/repositories.
   - Run `npm test`, `npx tsc --noEmit`, and `npm run build` after making changes (ensure `npm run db:generate` has been run first).

## 6. Known Workspace Notes / Pitfalls
- **ESLint config:** `eslint.config.mjs` references `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`, which are not installed in `package.json` yet; verify or install ESLint packages before relying on `npm run lint`.
- **Docker Compose & Database:** `docker-compose.yml` only defines the production `app` service attached to external Dokploy/VPS networks (`global-vps-network`, `dokploy-network`). It does **not** start a local PostgreSQL container — for local development, point `DATABASE_URL` in `.env` at an existing PostgreSQL instance.
- **`DATABASE_URL` during build:** `src/lib/prisma.ts` throws at module load if `DATABASE_URL` is unset (the `Dockerfile` sets a placeholder `DATABASE_URL` during `npm run build`).
- **Windows `npm start` script:** `package.json`'s `"start"` uses POSIX syntax (`NODE_ENV=production tsx server.ts`). On Windows PowerShell, run `$env:NODE_ENV="production"; npx tsx server.ts` instead.
- **Prisma client generation:** `src/generated/prisma` is gitignored, so `npx tsc --noEmit` will fail with `TS2307` until `npm run db:generate` is executed.

## 7. Common Commands
```powershell
# Prisma & database setup
npm run db:generate
npm run db:push
npm run db:seed

# Verification
npm test
npx tsc --noEmit
npm run build

# Development (custom server + Next.js + WebSocket)
npm run dev

# Production (Windows PowerShell)
$env:NODE_ENV="production"; npx tsx server.ts
```

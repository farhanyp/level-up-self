<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# QuestLog — Agent Instructions & Project Guide

## 1. Project Overview
**QuestLog** is a **Discipline, Routine, Growth, Personal Finance & Life-Time Tracker** built with the `true-black-flat` dark design system ([doc/DESIGN-SYSTEM.md](doc/DESIGN-SYSTEM.md)).
- **Core features:**
  - **Discipline & Routine (`/`, `/quests`):** Multi-frequency quests (`DAILY`, `EVERY_N_DAYS`, `WEEKLY`, `MONTHLY`, `YEARLY`) categorized into `BASELINE` vs `DISCIPLINE` (`QuestCategory`), live daily progress, `DAILY CLEAR`, streak calculation, and Rest Day protection.
  - **Growth Metrics:** Numeric metrics (`GrowthMetric`, `GrowthLog`, `GrowthDirection`: `UP` | `DOWN`) with optional `startValue`/`targetValue`, trend stats (`IMPROVING`, `PLATEAU`, `REGRESSING`, `INSUFFICIENT`), optional routine quest linking (`linkedQuestId`), and `autoLogFocus` (auto-increments today's log when a linked Focus Timer session completes).
  - **Analytics Dashboard (`/dashboard`):** Weekly/monthly completion rates (`avgDailyRate` & `aggregateRate`), Discipline-only vs All-routines toggle, 7d/30d routine completion chart (`LINE` / `NORMALIZED` / `VOLUME`), per-routine consistency breakdown, 365-day heatmap, growth trend cards, flexible period status, and recent focus sessions.
  - **Personal Finance Module (`/finance/*`):**
    - `/finance` (Overview), `/finance/wallets` (Wallets), `/finance/transactions` (Transactions), `/finance/debts` (Debts), `/finance/categories` (Categories), `/finance/reports` (Reports), and `/finance/lifetime` (Life-Time).
    - Dynamic `Wallet` (`CASH`, `BANK`, `E_WALLET`, `BUDGET_ENVELOPE`, `SAVINGS`) with `initialBalance` (may be `0`), Minimum Balance hold (`minBalance`), Lock Wallet (`isLocked`, blocks outflows while allowing inflows), optional `monthlyTarget`, and `includeInTotal`.
    - Transactions (`FinanceTransaction`: `INCOME` | `EXPENSE` | `TRANSFER`) with dynamic `FinanceCategory` (`INCOME` | `EXPENSE`, optional `isEssential`), optional `feeAmount`, optional atomic **auto-cover transfers** (`linkedExpenseId`, `onDelete: Cascade`), and **non-destructive delete** (`onDelete: SetNull` + `*NameSnapshot` columns preserve history).
    - **Debts (`/finance/debts`):** `DebtParty` & `DebtEntry` (`ADD` | `REPAY`) track **your own debts (payable)** independently of wallet/cashflow totals, optionally linked 1-to-1 to transactions (`transactionId @unique`, `onDelete: Cascade`).
    - **Life-Time (`/finance/lifetime`, isolated from Discipline/Quests):** `LifetimeProfile`, `LifetimeWalletRole` (`ESSENTIAL` | `OPERATIONAL` | `SAVINGS`), `SurvivalItem`, and `FinanceCategory.isEssential` compute a 2-stage survival runway, cash-first debt impact (`debtDaysCost`), purchase/credit simulator, non-essential reflection, and live time-cost awareness inside `TransactionFormModal`.
  - **Focus Timer & Realtime (`/ws`):** Server-authoritative timer via WebSocket (`server.ts` + `src/lib/ws-hub.ts`), cross-device sync, Web Audio ticks/chimes (`src/lib/focus-audio.ts`), and persistent state across routes via React 19 `<Activity />`.
  - **PWA & Web Push:** Native `src/app/manifest.ts`, custom `public/sw.js` (cache `questlog-shell-v5`, registered in production only), and VAPID Web Push (`web-push` — focus completion & 2-hours-before-reset reminder).
- **Explicit boundaries:**
  - **No Coins/Points/Reward Shop.**
  - **Single-Owner (Superadmin) Mode:** No `role`/`permission` tables. Public signup closes automatically once the first user exists unless `ALLOW_PUBLIC_SIGNUP="true"`.
- **Design docs:** [doc/PRD.md](doc/PRD.md), [doc/FEATURE-ANALYSIS-AND-SCHEMA.md](doc/FEATURE-ANALYSIS-AND-SCHEMA.md), [doc/DESIGN-SYSTEM.md](doc/DESIGN-SYSTEM.md).

## 2. Tech Stack & Installed Versions
- **Runtime & Framework:** Node.js 24, Next.js `^16.0.0` (App Router, `cacheComponents: true`, `partialPrefetching: true`), React `^19.0.0` (`<Activity />`), TypeScript `^5.7.2`
- **Custom Server & Realtime:** `server.ts` running Next.js + `ws` `^8.18.0` on a single port (`3000`)
- **Database & ORM:** PostgreSQL + Prisma `^7.0.0` (`@prisma/adapter-pg`, `pg`, `prisma.config.ts`)
- **Auth:** Better Auth `^1.2.0` (email/password, database sessions in PostgreSQL via Prisma)
- **Styling & Icons:** Tailwind CSS `^4.0.0` (`@tailwindcss/postcss`), `lucide-react` `^0.468.0`, `clsx`, `tailwind-merge`
- **Date & Timezone:** `date-fns` `^4.1.0` + `@date-fns/tz` `^1.2.0`
- **PWA & Push:** Native `src/app/manifest.ts`, custom `public/sw.js`, `web-push` `^3.6.7` (VAPID)
- **Testing & Validation:** `vitest` `^2.1.8`, `zod` `^3.24.1`

## 3. Repository Structure
```text
.
├── server.ts                         # Custom HTTP + Next.js + WebSocket (/ws) server
├── next.config.ts                    # cacheComponents: true, partialPrefetching: true
├── prisma.config.ts                  # Prisma v7 config (loads .env via process.loadEnvFile)
├── docker-compose.yml                # Production app service (external Dokploy/VPS networks)
├── Dockerfile                        # Multi-stage node:24-alpine running `prisma db push && tsx server.ts`
├── doc/                              # PRD, schema analysis, and design-system docs
├── prisma/
│   ├── schema.prisma                 # 19 models (4 Better Auth + 7 Discipline/Focus/Push + 8 Finance/Debt/Life-Time)
│   └── seed.ts                       # Seeds single superadmin account from .env
├── public/
│   ├── sw.js                         # App shell cache (questlog-shell-v5) + Web Push + notificationclick
│   └── icons/                        # Maskable PWA SVG icons (192x192, 512x512)
└── src/
    ├── proxy.ts                      # Next.js 16 server-boundary auth guard
    ├── actions/                      # Thin Server Actions (auth via requireUser, Zod, service, updateTag)
    │   ├── finance-actions.ts
    │   ├── growth-actions.ts
    │   ├── lifetime-actions.ts
    │   └── quest-actions.ts
    ├── app/
    │   ├── manifest.ts               # Web App Manifest
    │   ├── layout.tsx                # Root dark layout (Inter font) + PwaRegister
    │   ├── globals.css               # true-black-flat CSS tokens, mobile <dialog> drawer & .ql-progress styles
    │   ├── favicon.ico
    │   ├── login/ & register/        # Public auth pages
    │   ├── api/auth/[...all]/        # Better Auth HTTP handler
    │   ├── api/push/subscribe/       # VAPID Push subscription endpoint (POST/DELETE)
    │   └── (protected)/              # Authenticated routes (<Suspense> WsProvider + HudShell)
    │       ├── page.tsx              # Daily Quest Board (/)
    │       ├── quests/page.tsx       # Manage Quests & Growth Metrics (/quests)
    │       ├── dashboard/page.tsx    # Analytics, Heatmap & Growth Dashboard (/dashboard)
    │       ├── settings/page.tsx     # Timezone, dailyResetHour & Web Push (/settings)
    │       └── finance/
    │           ├── page.tsx          # Finance Overview (/finance)
    │           ├── wallets/page.tsx  # Dynamic Wallets Management (/finance/wallets)
    │           ├── transactions/page.tsx # Transaction Ledger (/finance/transactions)
    │           ├── debts/page.tsx    # Debt Tracking (/finance/debts)
    │           ├── categories/page.tsx   # Dynamic Categories (/finance/categories)
    │           ├── reports/page.tsx      # Multi-period Cashflow & Category Reports (/finance/reports)
    │           └── lifetime/page.tsx     # Survival Runway & Simulator (/finance/lifetime)
    ├── components/
    │   ├── ui/                       # Reusable UI primitives & form/action helpers
    │   │   ├── alert-banner.tsx      # Error/success alert banner
    │   │   ├── button.tsx
    │   │   ├── divided-kpi-strip.tsx
    │   │   ├── empty-state.tsx
    │   │   ├── form-controls.tsx     # INPUT_CLASS, INPUT_SM_CLASS, OPTION_CLASS, RupiahInput
    │   │   ├── modal.tsx
    │   │   ├── period-stepper.tsx    # Previous/next month or year pill stepper
    │   │   ├── row-actions.tsx       # RowEditButton, RowArchiveButton, RowRestoreButton, ConfirmDeleteButton
    │   │   ├── status-pill.tsx
    │   │   ├── underline-tabs.tsx
    │   │   └── use-async-action.ts   # Shared transition, error, and inline delete-confirm state hook
    │   ├── charts/                   # SVG data visualizations
    │   │   ├── cashflow-chart.tsx
    │   │   ├── growth-trend-chart.tsx
    │   │   └── routine-completion-chart.tsx
    │   ├── dashboard/                # Modular dashboard sections
    │   │   ├── growth-metric-card.tsx
    │   │   └── routine-widgets.tsx   # PeriodRateHeader, PeriodDelta, QuestConsistencyList, FlexibleList, heatmap helpers
    │   ├── finance/                  # Finance feature components & modals
    │   │   ├── category-form-modal.tsx
    │   │   ├── debt-entry-form-modal.tsx
    │   │   ├── debt-party-form-modal.tsx
    │   │   ├── finance-categories.tsx
    │   │   ├── finance-debts.tsx
    │   │   ├── finance-lifetime.tsx
    │   │   ├── finance-overview.tsx
    │   │   ├── finance-reports.tsx
    │   │   ├── finance-transactions.tsx
    │   │   ├── finance-wallets.tsx
    │   │   ├── lifetime-simulator.tsx
    │   │   ├── survival-item-form-modal.tsx
    │   │   ├── transaction-form-modal.tsx
    │   │   ├── transaction-row.tsx   # Shared transaction row for Overview & Ledger
    │   │   ├── wallet-form-modal.tsx
    │   │   ├── lifetime/
    │   │   │   ├── needs-and-wallets-tab.tsx
    │   │   │   └── reflection-settings-tab.tsx
    │   │   └── transaction-form/
    │   │       ├── auto-cover-section.tsx
    │   │       ├── debt-link-section.tsx
    │   │       └── wallet-fields.tsx
    │   ├── hud-shell.tsx             # Collapsible sidebar shell, mobile <dialog> drawer, <Activity /> Focus Timer
    │   ├── sidebar-nav.tsx           # NAV_GROUPS, BrandMark & SidebarNavContent
    │   ├── quest-board.tsx           # Daily banner, tabs, checklist & quick growth log
    │   ├── quest-manager.tsx & quest-form-modal.tsx
    │   ├── growth-quick-log.tsx, growth-manager.tsx & growth-form-modal.tsx
    │   ├── summary-dashboard.tsx
    │   ├── focus-timer-bar.tsx
    │   ├── settings-panel.tsx
    │   ├── ws-provider.tsx
    │   └── pwa-register.tsx
    ├── repositories/                 # Prisma data-access layer (optional tx?: DbClient)
    │   ├── finance.repository.ts
    │   ├── focus.repository.ts
    │   ├── growth.repository.ts
    │   ├── lifetime.repository.ts
    │   ├── push.repository.ts
    │   ├── quest.repository.ts
    │   ├── summary.repository.ts
    │   └── user.repository.ts
    ├── services/                     # Framework-agnostic business logic & $transaction boundaries
    │   ├── finance.service.ts        # Public barrel re-exporting src/services/finance/*
    │   ├── finance/
    │   │   ├── shared.ts             # DTOs, deriveWalletBalancesFromRows, assertions & transaction mapper
    │   │   ├── wallet.service.ts     # Wallet CRUD, lock, archive/restore, non-destructive delete
    │   │   ├── category.service.ts   # Category CRUD, unique error guard, non-destructive delete
    │   │   ├── debt.service.ts       # DebtParty/DebtEntry CRUD & syncTransactionDebtTx
    │   │   └── transaction.service.ts # Transaction CRUD, auto-cover helper, Overview & Reports DTOs
    │   ├── focus.service.ts
    │   ├── growth.service.ts
    │   ├── lifetime.service.ts
    │   ├── quest.service.ts
    │   └── summary.service.ts
    └── lib/
        ├── action-auth.ts            # Shared requireUser() helper for Server Actions
        ├── auth.ts & auth-client.ts  # Better Auth config + single-owner signup hook
        ├── prisma.ts                 # PrismaClient singleton with @prisma/adapter-pg
        ├── cached-queries.ts         # "use cache" + cacheTag data loaders
        ├── ws-hub.ts                 # Server-authoritative timer, sync & reset-reminder loop
        ├── push.ts                   # web-push VAPID sender (auto-prunes 404/410)
        ├── focus-audio.ts            # Web Audio API tick/tock & completion chime
        ├── schema-helpers.ts         # Shared Zod string-to-number & Rupiah coercers
        ├── quest-dates.ts (+ .test.ts)
        ├── analytics.ts (+ .test.ts)
        ├── finance-analytics.ts (+ .test.ts)
        ├── lifetime-analytics.ts (+ .test.ts)
        ├── formatters.ts (+ .test.ts)
        ├── quest-schemas.ts
        ├── growth-schemas.ts
        ├── finance-schemas.ts        # Includes WALLET_TYPE_LABELS
        └── lifetime-schemas.ts
```

## 4. Architecture & Coding Rules
1. **Always run through `server.ts`:** Use `npm run dev` (`tsx watch server.ts`) and `tsx server.ts` in production. Running `next dev` or `next start` directly bypasses `/ws` upgrades and the Focus Timer / day-reset background loop.
2. **Next.js 16 conventions:**
   - Route protection lives in `src/proxy.ts` (`export async function proxy(...)`), **not** `middleware.ts`.
   - With `cacheComponents: true`, wrap Server Components reading `headers()` / session in `<Suspense>`.
   - Functions marked `"use cache"` in `src/lib/cached-queries.ts` must never call `headers()` or `cookies()`; pass `userId` and `activeDate` as arguments and tag with `cacheTag("quests-${userId}")`, `cacheTag("summary-${userId}")`, `cacheTag("growth-${userId}")`, and/or `cacheTag("finance-${userId}")`.
   - Server Actions must call `requireUser()` from `@/lib/action-auth` and `updateTag(...)` for immediate read-your-writes. Quest toggle also broadcasts `quest:synced` via `getWsHub().broadcastToUser(...)`.
3. **Prisma v7 conventions:**
   - Generated client lives in `src/generated/prisma` (gitignored). Run `npm run db:generate` after cloning or editing `prisma/schema.prisma`.
   - Import DB client only from `@/lib/prisma`.
4. **Domain, Date & Analytics Invariants:**
   - Keep `src/lib/quest-dates.ts`, `src/lib/analytics.ts`, `src/lib/finance-analytics.ts`, `src/lib/lifetime-analytics.ts`, and `src/lib/formatters.ts` pure and unit-tested.
   - `activeDate` shifts back 1 day when local hour `< dailyResetHour`.
   - Daily Clear & Streak count only due quests on `activeDate`; flexible `WEEKLY`/`MONTHLY`/`YEARLY` quests use `YYYY-Www`, `YYYY-MM`, `YYYY` and never block Daily Clear.
   - Completing a Focus Timer session linked to a `questId` auto-increments today's `GrowthLog` for every `GrowthMetric` with that `linkedQuestId` and `autoLogFocus: true`.
   - **Finance:** IDR amounts are stored as `BigInt` and mapped to `number` in DTOs. Wallet balances are derived via `GROUP BY` aggregates (reuse `deriveWalletBalancesFromRows` in `src/services/finance/shared.ts`), never cached on `Wallet`. `TRANSFER` principal is excluded from Income/Expense totals while `feeAmount` counts toward Expense (`"Biaya Admin Transfer"`). Locked wallets (`isLocked`) reject outflows while permitting inflows. Deleting a `Wallet` or `FinanceCategory` snapshots its name onto `FinanceTransaction` before `ON DELETE SET NULL`. Optional **auto-cover transfers** link to their parent `EXPENSE` via `linkedExpenseId` (`onDelete: Cascade`).
   - **Debts:** `DebtParty` & `DebtEntry` (`ADD` | `REPAY`) track **your own payable debts** (`netBalance = totalAdded - totalRepaid`). Linked transactions use `transactionId @unique` (`onDelete: Cascade`), keeping wallet transactions intact when a `DebtParty`/`DebtEntry` is deleted. When `debtKind === "ADD"` on `EXPENSE`/`TRANSFER`, `walletId` may be `null`; when `debtKind === "REPAY"` on `TRANSFER`, `targetWalletId` may be `null`.
   - **Life-Time:** Isolated from Discipline/Quests. Uses 2-stage survival runway (`essentialCovered = essentialWalletBalance + essentialPaidThisMonth`, then `operational + savings` overflow), `effectiveDailyBurn = Math.max(estimatedDailyBurn, actualEssential30d / 30)`, cash-first debt projection (`debtDaysCost`), live time-cost in `TransactionFormModal`, and extra inline confirmation on non-essential expenses `>= bigPurchaseDays`.
5. **WebSocket & Auth Security:**
   - `/ws` handshake in `server.ts` validates the Better Auth session cookie via `fromNodeHeaders(req.headers)`. Never accept client-supplied `userId` over WebSocket.
   - Ignore non-`/ws` upgrades (such as `/_next/*`) in `server.ts` so Next.js HMR continues working.
6. **Design System ([doc/DESIGN-SYSTEM.md](doc/DESIGN-SYSTEM.md)):**
   - Use `true-black-flat` CSS tokens from `src/app/globals.css` (`--ground: #000000`, `--surface: #111111`, `--raised: #2a2a2a`), `Inter` font, and `.num` (`tabular-nums`) for numeric values.
   - Primary actions use inverted white pills (`--primary-bg: #ffffff`, `--primary-ink: #000000`).
   - Reserve Discipline Lime (`--accent: #c6f24e`) strictly for data & status (`<= 3%` screen area). Avoid navy/slate backgrounds, `backdrop-blur`, glows, gradients, violet/indigo, and emojis in UI chrome.

## 5. Clean Architecture, Modularity & Reuse Guidelines
Maintain these boundaries for all new features and refactors:

1. **Service & Repository Pattern:**
   - **Repositories (`src/repositories/`):** Encapsulate all Prisma queries/mutations with optional `db: DbClient = prisma` so operations compose inside transactions. Never scatter raw `prisma.*` calls across Server Actions, API routes, or UI components.
   - **Services (`src/services/`):** Own business logic, invariants, DTOs, and `prisma.$transaction(...)` boundaries. Keep services framework-agnostic (no `next/headers`, `cookies()`, or `updateTag()`). Keep large domain services split by subdomain (e.g., `src/services/finance/*`) with a thin barrel when helpful.
   - **Thin Boundary Handlers (`src/actions/`, `src/app/api/`, `src/lib/ws-hub.ts`):** Authenticate (`requireUser()`), validate with `zod`, call services, trigger `updateTag(...)`, and broadcast WS/Push events.
2. **Reuse Before Writing New Code:**
   - Form controls & inputs: reuse `INPUT_CLASS`, `INPUT_SM_CLASS`, `OPTION_CLASS`, and `RupiahInput` from `src/components/ui/form-controls.tsx`.
   - Alerts, row actions & steppers: reuse `AlertBanner`, `RowEditButton`, `RowArchiveButton`, `RowRestoreButton`, `ConfirmDeleteButton`, `PeriodStepper`, and `useAsyncAction` from `src/components/ui/`.
   - Domain labels & helpers: keep shared constants alongside their Zod schema (e.g., `WALLET_TYPE_LABELS` in `src/lib/finance-schemas.ts`) and reuse `TransactionRow`, `deriveWalletBalancesFromRows`, `addWholeDays`, and `formatters.ts` instead of duplicating logic across views/services.
   - Keep feature components focused — extract tab panels, modal sections, and stateful cards into subfolders (`dashboard/`, `finance/transaction-form/`, `finance/lifetime/`) when files grow past ~350–400 lines.
3. **Pure Unit-Tested Helpers (`src/lib/`):**
   - Place date/timezone math, analytics, formatters, and Zod coercers in pure modules with Vitest tests (`*.test.ts`).
4. **Code Quality & Verification:**
   - Enforce strict TypeScript (no `any`, explicit DTOs), shallow nesting with early returns, and concise docstrings on helpers/services/repositories.
   - Always run `npm test`, `npx tsc --noEmit`, and `npm run build` after changes (with `npm run db:generate` run first).

## 6. Known Workspace Notes / Pitfalls
- **ESLint config:** `eslint.config.mjs` references `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`, which are not installed in `package.json`; install ESLint packages before relying on `npm run lint`.
- **Docker Compose & Database:** `docker-compose.yml` only defines the production `app` service attached to external Dokploy/VPS networks (`global-vps-network`, `dokploy-network`). It does **not** start a local PostgreSQL container — point `DATABASE_URL` in `.env` at an existing PostgreSQL instance.
- **`DATABASE_URL` during build:** `src/lib/prisma.ts` throws at module load if `DATABASE_URL` is unset (the `Dockerfile` sets a placeholder `DATABASE_URL` during `npm run build`).
- **Windows `npm start` script:** `package.json`'s `"start"` uses POSIX syntax (`NODE_ENV=production tsx server.ts`). On Windows PowerShell, run `$env:NODE_ENV="production"; npx tsx server.ts` instead.
- **Prisma client generation:** `src/generated/prisma` is gitignored, so `npx tsc --noEmit` fails with `TS2307` until `npm run db:generate` is executed.
- **Service Worker:** `public/sw.js` (`questlog-shell-v5`) precaches all app routes (including `/finance/debts` and `/finance/lifetime`). `PwaRegister` registers it only in production and unregisters/clears `questlog-shell-*` caches in development to prevent stale Turbopack chunk errors.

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

"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import {
  CheckSquare,
  ChevronDown,
  Pencil,
  Plus,
  Square,
  Trash2,
} from "lucide-react";
import type {
  FinanceLifetimePageDTO,
  SurvivalItemDTO,
} from "@/lib/cached-queries";
import {
  formatRupiah,
  formatRupiahInput,
  sanitizeIntInput,
} from "@/lib/formatters";
import { formatLifeDuration } from "@/lib/lifetime-analytics";
import type { LifetimeWalletRoleValue } from "@/lib/lifetime-schemas";
import {
  deleteSurvivalItemAction,
  setWalletLifetimeRoleAction,
  toggleSurvivalItemPaidAction,
  updateLifetimeProfileAction,
} from "@/actions/lifetime-actions";
import { Button } from "@/components/ui/button";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { LifetimeSimulator } from "./lifetime-simulator";
import { SurvivalItemFormModal } from "./survival-item-form-modal";
import { WALLET_TYPE_LABELS } from "./wallet-form-modal";

type LifetimeTab = "SETUP" | "SIMULATOR" | "REFLECTION";

const TABS: TabOption<LifetimeTab>[] = [
  { key: "SETUP", label: "Needs & Wallets" },
  { key: "SIMULATOR", label: "Simulator" },
  { key: "REFLECTION", label: "Reflection & Settings" },
];

const ROLE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Ignored" },
  { value: "ESSENTIAL", label: "Essential (Month 1)" },
  { value: "OPERATIONAL", label: "Operational" },
  { value: "SAVINGS", label: "Savings / Reserve" },
];

export function FinanceLifetime({ data }: { data: FinanceLifetimePageDTO }) {
  const formId = useId();
  const [tab, setTab] = useState<LifetimeTab>("SETUP");
  const [itemModal, setItemModal] = useState<
    SurvivalItemDTO | null | undefined
  >(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [incomeRaw, setIncomeRaw] = useState(
    data.profile.monthlyIncome != null
      ? formatRupiahInput(data.profile.monthlyIncome)
      : ""
  );
  const [workHoursRaw, setWorkHoursRaw] = useState(
    data.profile.monthlyWorkHours != null
      ? String(data.profile.monthlyWorkHours)
      : ""
  );
  const [bigPurchaseRaw, setBigPurchaseRaw] = useState(
    String(data.profile.bigPurchaseDays)
  );

  const { runway } = data;
  const levelTone =
    runway.levelInfo.level >= 3
      ? "positive"
      : runway.levelInfo.level >= 1
        ? "warning"
        : "negative";

  const runAction = (fn: () => Promise<void>) => {
    setError(null);
    setSavedMsg(null);
    startTransition(async () => {
      try {
        await fn();
        setConfirmDeleteId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Action failed.");
        setConfirmDeleteId(null);
      }
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    startTransition(async () => {
      try {
        await updateLifetimeProfileAction({
          monthlyIncome: incomeRaw.trim() || null,
          monthlyWorkHours: workHoursRaw.trim() || null,
          bigPurchaseDays: bigPurchaseRaw.trim() || "3",
        });
        setSavedMsg("Life-Time settings saved.");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to save settings."
        );
      }
    });
  };

  const inputClass =
    "h-9 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-2.5 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]";
  const optionClass = "bg-[var(--surface)] text-[var(--text)]";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-[var(--text)]">
              Life-Time
            </h1>
            <StatusPill tone={levelTone}>
              Level {runway.levelInfo.level} · {runway.levelInfo.label}
            </StatusPill>
          </div>
          <p className="num mt-1 text-sm text-[var(--muted)]">
            {runway.effectiveDailyBurn > 0 && runway.surviveUntilDate
              ? `Survive until ${runway.surviveUntilDate}`
              : "Set monthly needs and wallet roles to calculate your survival runway."}
            {runway.levelInfo.nextLevelLabel &&
            runway.levelInfo.amountToNextLevel > 0
              ? ` · Need ${formatRupiah(runway.levelInfo.amountToNextLevel)} for Level ${runway.levelInfo.level + 1} (${runway.levelInfo.nextLevelLabel})`
              : ""}
          </p>
        </div>

        <Button type="button" onClick={() => setItemModal(null)}>
          <Plus className="h-4 w-4" />
          Add need
        </Button>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "Survival runway",
            value:
              runway.effectiveDailyBurn > 0
                ? formatLifeDuration(runway.totalDays)
                : "0d",
            subline: runway.surviveUntilDate
              ? `Until ${runway.surviveUntilDate}`
              : "No daily burn set",
          },
          {
            label: "Daily burn rate",
            value: formatRupiah(Math.round(runway.effectiveDailyBurn)),
            subline: runway.usingActualBurn
              ? `Actual 30d (est. ${formatRupiah(Math.round(runway.estimatedDailyBurn))})`
              : `From ${formatRupiah(runway.estimatedMonthlyCost)}/mo`,
          },
          {
            label: "Month 1 status",
            value: runway.month1Secured
              ? "Secured"
              : runway.month1Target > 0
                ? `${runway.month1ProgressPct}%`
                : "Unset",
            subline:
              runway.month1Target > 0
                ? runway.month1Secured
                  ? `${formatRupiah(runway.essentialCovered)} / ${formatRupiah(runway.month1Target)}`
                  : `Short ${formatRupiah(runway.month1Shortfall)}`
                : "Add monthly needs",
          },
          {
            label: "Debt impact (if paid)",
            value:
              data.totalYouOwe > 0
                ? formatLifeDuration(-runway.debtDaysCost, { signed: true })
                : "0d",
            subline:
              data.totalYouOwe > 0
                ? `${formatLifeDuration(runway.totalDays, { compact: true })} → ${formatLifeDuration(runway.daysAfterDebt, { compact: true })} (${formatRupiah(data.totalYouOwe)})`
                : "No unpaid debt",
          },
        ]}
      />

      {runway.month1Target > 0 && (
        <div className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="num flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
            <span>
              Month 1 essential coverage ({data.monthKey}) ·{" "}
              {formatRupiah(runway.essentialCovered)} of{" "}
              {formatRupiah(runway.month1Target)}
            </span>
            <span className="text-[var(--text)]">
              {runway.month1ProgressPct}%
            </span>
          </div>
          <progress
            aria-label="Month 1 essential coverage progress"
            max={runway.month1Target}
            value={Math.min(runway.month1Target, runway.essentialCovered)}
            className={`ql-progress ${
              runway.month1Secured
                ? "ql-progress-accent"
                : "ql-progress-warning"
            }`}
          />
          <div className="num grid grid-cols-1 gap-2 pt-1 text-xs text-[var(--muted)] sm:grid-cols-3">
            <span>
              Essential: {formatRupiah(runway.essentialCovered)} (
              {formatLifeDuration(runway.essentialDays, { compact: true })})
            </span>
            <span>
              Operational: {formatRupiah(runway.operationalWalletBalance)} (
              {formatLifeDuration(runway.operationalDays, {
                signed: runway.operationalDays > 0,
                compact: true,
              })}
              )
            </span>
            <span>
              Savings: {formatRupiah(runway.savingsWalletBalance)} (
              {formatLifeDuration(runway.savingsDays, {
                signed: runway.savingsDays > 0,
                compact: true,
              })}
              )
            </span>
          </div>
        </div>
      )}

      {data.debtBreakdowns.length > 0 && (
        <details className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]">
            <span className="inline-flex items-center gap-1.5">
              <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
              Estimated debt cost breakdown ({data.debtBreakdowns.length} open)
            </span>
            <Link
              href="/finance/debts"
              onClick={(e) => e.stopPropagation()}
              className="text-[var(--muted)] underline hover:text-[var(--text)]"
            >
              Manage debts
            </Link>
          </summary>
          <ul className="mt-2 divide-y divide-[var(--rule)] text-xs">
            {data.debtBreakdowns.map((d) => (
              <li
                key={d.partyId}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="text-[var(--text)]">{d.partyName}</span>
                <span className="num text-[var(--warning)]">
                  {formatRupiah(d.amount)} (
                  {formatLifeDuration(-d.daysCost, { signed: true })})
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {error && (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-xl bg-[var(--pill-negative-bg)] px-4 py-3 text-sm text-[var(--pill-negative-ink)]"
        >
          {error}
        </p>
      )}

      {savedMsg && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl bg-[var(--pill-positive-bg)] px-4 py-3 text-sm text-[var(--pill-positive-ink)]"
        >
          {savedMsg}
        </p>
      )}

      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Life-Time sections"
      />

      {tab === "SETUP" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text)]">
                Monthly needs ({data.monthKey})
              </h2>
              <span className="num text-xs text-[var(--muted)]">
                {formatRupiah(runway.estimatedMonthlyCost)}/mo
              </span>
            </div>

            {data.survivalItems.length === 0 ? (
              <EmptyState message="No monthly needs yet. Add items like Listrik, Kos, and Makan pokok to define your survival cost." />
            ) : (
              <ul className="divide-y divide-[var(--rule)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4">
                {data.survivalItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          runAction(() =>
                            toggleSurvivalItemPaidAction(item.id, data.monthKey)
                          )
                        }
                        aria-label={
                          item.isPaidThisMonth
                            ? `Mark ${item.name} unpaid`
                            : `Mark ${item.name} paid for ${data.monthKey}`
                        }
                        aria-pressed={item.isPaidThisMonth}
                        className="mt-0.5 shrink-0 text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        {item.isPaidThisMonth ? (
                          <CheckSquare className="h-4 w-4 text-[var(--accent)]" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`truncate font-medium ${
                              item.isPaidThisMonth
                                ? "text-[var(--muted)] line-through"
                                : "text-[var(--text)]"
                            }`}
                          >
                            {item.name}
                          </span>
                          {item.categoryName && (
                            <StatusPill tone="neutral">
                              {item.categoryName}
                            </StatusPill>
                          )}
                        </div>
                        <p className="num mt-0.5 text-xs text-[var(--muted)]">
                          {formatRupiah(item.monthlyAmount)}/mo
                          {item.paidAmountThisMonth > 0 &&
                          !item.isPaidThisMonth
                            ? ` · Paid ${formatRupiah(item.paidAmountThisMonth)}`
                            : ""}
                          {item.note ? ` · ${item.note}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setItemModal(item)}
                        aria-label={`Edit ${item.name}`}
                        className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      {confirmDeleteId === item.id ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => deleteSurvivalItemAction(item.id))
                          }
                          className="h-7 rounded-full bg-[var(--pill-negative-bg)] px-2.5 text-xs font-medium text-[var(--pill-negative-ink)]"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text)]">
                Wallet roles
              </h2>
              <Link
                href="/finance/wallets"
                className="text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]"
              >
                Manage wallets
              </Link>
            </div>

            {data.wallets.length === 0 ? (
              <EmptyState message="No active wallets yet. Create wallets first to link them to Life-Time." />
            ) : (
              <ul className="divide-y divide-[var(--rule)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4">
                {data.wallets.map((w) => (
                  <li
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-medium text-[var(--text)]">
                          {w.name}
                        </span>
                        <StatusPill tone="neutral">
                          {WALLET_TYPE_LABELS[w.type]}
                        </StatusPill>
                        {w.isLocked && (
                          <StatusPill tone="warning">Locked</StatusPill>
                        )}
                      </div>
                      <p className="num mt-0.5 text-xs text-[var(--muted)]">
                        {formatRupiah(w.currentBalance)}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <label htmlFor={`${formId}-role-${w.id}`} className="sr-only">
                        Life-Time role for {w.name}
                      </label>
                      <select
                        id={`${formId}-role-${w.id}`}
                        disabled={isPending}
                        value={w.role ?? ""}
                        onChange={(e) => {
                          const next = (e.target.value ||
                            null) as LifetimeWalletRoleValue | null;
                          runAction(() =>
                            setWalletLifetimeRoleAction({
                              walletId: w.id,
                              role: next,
                            })
                          );
                        }}
                        className={inputClass}
                      >
                        {ROLE_OPTIONS.map((opt) => (
                          <option
                            key={opt.value}
                            value={opt.value}
                            className={optionClass}
                          >
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {tab === "SIMULATOR" && (
        <LifetimeSimulator
          activeDate={data.activeDate}
          totalFuel={runway.totalFuel}
          effectiveDailyBurn={runway.effectiveDailyBurn}
          hourlyWage={runway.hourlyWage}
        />
      )}

      {tab === "REFLECTION" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div>
              <h2 className="text-base font-semibold text-[var(--text)]">
                Non-essential spending reflection
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Expenses outside categories marked{" "}
                <Link
                  href="/finance/categories"
                  className="text-[var(--text)] underline"
                >
                  Essential
                </Link>
                .
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3.5">
                <div className="text-xs text-[var(--muted)]">Last 7 days</div>
                <div className="num mt-1 text-lg font-medium text-[var(--warning)]">
                  {formatLifeDuration(data.reflection.last7DaysCost)}
                </div>
                <div className="num mt-0.5 text-xs text-[var(--faint)]">
                  {formatRupiah(data.reflection.last7Amount)} ·{" "}
                  {data.reflection.last7Count} tx
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3.5">
                <div className="text-xs text-[var(--muted)]">Last 30 days</div>
                <div className="num mt-1 text-lg font-medium text-[var(--warning)]">
                  {formatLifeDuration(data.reflection.last30DaysCost)}
                </div>
                <div className="num mt-0.5 text-xs text-[var(--faint)]">
                  {formatRupiah(data.reflection.last30Amount)} ·{" "}
                  {data.reflection.last30Count} tx
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[var(--muted)]">
                Top non-essential categories (30d)
              </h3>
              {data.reflection.topCategories30d.length === 0 ? (
                <p className="text-xs text-[var(--faint)]">
                  No non-essential expenses in the last 30 days.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--rule)] text-sm">
                  {data.reflection.topCategories30d.map((cat) => (
                    <li
                      key={cat.categoryKey}
                      className="flex items-center justify-between gap-2 py-2"
                    >
                      <span className="truncate text-[var(--text)]">
                        {cat.categoryName}
                      </span>
                      <span className="num shrink-0 text-xs text-[var(--muted)]">
                        {formatRupiah(cat.totalAmount)} ·{" "}
                        <span className="text-[var(--warning)]">
                          {formatLifeDuration(cat.daysCost)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div>
              <h2 className="text-base font-semibold text-[var(--text)]">
                Work time &amp; purchase brake
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Optional income and work hours let the transaction form show
                cost in work hours.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${formId}-income`}
                  className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                >
                  Monthly income (optional)
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
                  >
                    Rp
                  </span>
                  <input
                    id={`${formId}-income`}
                    type="text"
                    inputMode="numeric"
                    value={incomeRaw}
                    onChange={(e) =>
                      setIncomeRaw(formatRupiahInput(e.target.value))
                    }
                    placeholder="2.000.000"
                    className={`num h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] pl-9 pr-3 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={`${formId}-hours`}
                  className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                >
                  Work hours / month (optional)
                </label>
                <input
                  id={`${formId}-hours`}
                  type="text"
                  inputMode="numeric"
                  value={workHoursRaw}
                  onChange={(e) =>
                    setWorkHoursRaw(sanitizeIntInput(e.target.value))
                  }
                  placeholder="160"
                  className={`num h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${formId}-threshold`}
                className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
              >
                Confirm non-essential purchase threshold (days)
              </label>
              <input
                id={`${formId}-threshold`}
                type="text"
                inputMode="numeric"
                required
                value={bigPurchaseRaw}
                onChange={(e) =>
                  setBigPurchaseRaw(sanitizeIntInput(e.target.value))
                }
                placeholder="3"
                aria-describedby={`${formId}-threshold-help`}
                className={`num h-10 w-full max-w-36 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]`}
              />
              <span
                id={`${formId}-threshold-help`}
                className="mt-1 block text-xs text-[var(--muted)]"
              >
                Ask for an extra confirmation in the transaction form when a
                non-essential expense costs at least this many survival days.
              </span>
            </div>

            {runway.hourlyWage !== null && (
              <p className="num text-xs text-[var(--muted)]">
                Current work rate: {formatRupiah(Math.round(runway.hourlyWage))}
                /hour
              </p>
            )}

            <div className="pt-1">
              <Button type="submit" disabled={isPending}>
                Save settings
              </Button>
            </div>
          </form>
        </div>
      )}

      {itemModal !== undefined && (
        <SurvivalItemFormModal
          initialItem={itemModal}
          expenseCategories={data.expenseCategories}
          onClose={() => setItemModal(undefined)}
        />
      )}
    </div>
  );
}

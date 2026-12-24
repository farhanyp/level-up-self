"use client";

import Link from "next/link";
import { useId, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  Flame,
  HeartPulse,
  Plus,
  ShieldCheck,
} from "lucide-react";
import type {
  FinanceLifetimePageDTO,
  SurvivalItemDTO,
} from "@/lib/cached-queries";
import { formatRupiah, formatRupiahInput } from "@/lib/formatters";
import { formatLifeDuration } from "@/lib/lifetime-analytics";
import { updateLifetimeProfileAction } from "@/actions/lifetime-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { useAsyncAction } from "@/components/ui/use-async-action";
import { NeedsAndWalletsTab } from "./lifetime/needs-and-wallets-tab";
import { ReflectionSettingsTab } from "./lifetime/reflection-settings-tab";
import { LifetimeSimulator } from "./lifetime-simulator";
import { SurvivalItemFormModal } from "./survival-item-form-modal";

type LifetimeTab = "SETUP" | "SIMULATOR" | "REFLECTION";

const TABS: TabOption<LifetimeTab>[] = [
  { key: "SETUP", label: "Needs & Wallets" },
  { key: "SIMULATOR", label: "Simulator" },
  { key: "REFLECTION", label: "Reflection & Settings" },
];

export function FinanceLifetime({ data }: { data: FinanceLifetimePageDTO }) {
  const formId = useId();
  const [tab, setTab] = useState<LifetimeTab>("SETUP");
  const [itemModal, setItemModal] = useState<
    SurvivalItemDTO | null | undefined
  >(undefined);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const { error, confirmDeleteId, setConfirmDeleteId, isPending, runAction } =
    useAsyncAction("Action failed.");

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

  const handleAction = (fn: () => Promise<void>) => {
    setSavedMsg(null);
    runAction(fn);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    runAction(
      async () => {
        await updateLifetimeProfileAction({
          monthlyIncome: incomeRaw.trim() || null,
          monthlyWorkHours: workHoursRaw.trim() || null,
          bigPurchaseDays: bigPurchaseRaw.trim() || "3",
        });
        setSavedMsg("Life-Time settings saved.");
      },
      { errorMessage: "Failed to save settings." }
    );
  };

  const fuelTotal =
    runway.essentialCovered +
    runway.operationalWalletBalance +
    runway.savingsWalletBalance;
  const essentialPct =
    fuelTotal > 0 ? Math.round((runway.essentialCovered / fuelTotal) * 100) : 0;
  const operationalPct =
    fuelTotal > 0
      ? Math.round((runway.operationalWalletBalance / fuelTotal) * 100)
      : 0;
  const savingsPct = Math.max(0, 100 - essentialPct - operationalPct);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
              Life-Time
            </h1>
            <StatusPill tone={levelTone}>
              L{runway.levelInfo.level} · {runway.levelInfo.label}
            </StatusPill>
          </div>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            {runway.effectiveDailyBurn > 0 && runway.surviveUntilDate
              ? `Until ${runway.surviveUntilDate}`
              : "Set needs & wallet roles"}
            {runway.levelInfo.nextLevelLabel &&
            runway.levelInfo.amountToNextLevel > 0
              ? ` · +${formatRupiah(runway.levelInfo.amountToNextLevel)} → L${runway.levelInfo.level + 1}`
              : ""}
          </p>
        </div>

        <Button type="button" onClick={() => setItemModal(null)}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>Need</span>
        </Button>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "Runway",
            value:
              runway.effectiveDailyBurn > 0
                ? formatLifeDuration(runway.totalDays)
                : "0d",
            subline: runway.surviveUntilDate ?? undefined,
            icon: HeartPulse,
            tone:
              runway.levelInfo.level >= 3
                ? "positive"
                : runway.levelInfo.level >= 1
                  ? "default"
                  : "warning",
          },
          {
            label: "Daily burn",
            value: formatRupiah(Math.round(runway.effectiveDailyBurn)),
            subline: runway.usingActualBurn
              ? "Actual 30d"
              : `${formatRupiah(runway.estimatedMonthlyCost)}/mo`,
            icon: Flame,
          },
          {
            label: "Month 1",
            value: runway.month1Secured
              ? "Secured"
              : runway.month1Target > 0
                ? `${runway.month1ProgressPct}%`
                : "—",
            subline:
              runway.month1Target > 0 && !runway.month1Secured
                ? `Short ${formatRupiah(runway.month1Shortfall)}`
                : undefined,
            icon: ShieldCheck,
            tone: runway.month1Secured ? "positive" : "default",
          },
          {
            label: "Debt cost",
            value:
              data.totalYouOwe > 0
                ? formatLifeDuration(-runway.debtDaysCost, { signed: true })
                : "0d",
            subline:
              data.totalYouOwe > 0
                ? `→ ${formatLifeDuration(runway.daysAfterDebt, { compact: true })}`
                : undefined,
            icon: AlertTriangle,
            tone: data.totalYouOwe > 0 ? "warning" : "default",
          },
        ]}
      />

      {runway.month1Target > 0 && (
        <div className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="num flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
            <span>
              Month 1 ({data.monthKey}) · {formatRupiah(runway.essentialCovered)}{" "}
              / {formatRupiah(runway.month1Target)}
            </span>
            <span className="font-medium text-[var(--text)]">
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

          {fuelTotal > 0 && (
            <div className="space-y-1.5 pt-1">
              <div
                className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--raised)]"
                aria-label="Runway fuel split"
              >
                {essentialPct > 0 && (
                  <div
                    className="h-full bg-[var(--accent)]"
                    style={{ width: `${essentialPct}%` }}
                  />
                )}
                {operationalPct > 0 && (
                  <div
                    className="h-full bg-[var(--text)]"
                    style={{ width: `${operationalPct}%` }}
                  />
                )}
                {savingsPct > 0 && (
                  <div
                    className="h-full bg-[var(--muted)]"
                    style={{ width: `${savingsPct}%` }}
                  />
                )}
              </div>
              <div className="num flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[var(--accent)]" />
                  Ess {formatLifeDuration(runway.essentialDays, { compact: true })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[var(--text)]" />
                  Ops{" "}
                  {formatLifeDuration(runway.operationalDays, {
                    signed: runway.operationalDays > 0,
                    compact: true,
                  })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[var(--muted)]" />
                  Sav{" "}
                  {formatLifeDuration(runway.savingsDays, {
                    signed: runway.savingsDays > 0,
                    compact: true,
                  })}
                </span>
              </div>
            </div>
          )}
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

      {error && <AlertBanner>{error}</AlertBanner>}
      {savedMsg && <AlertBanner tone="success">{savedMsg}</AlertBanner>}

      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Life-Time sections"
      />

      {tab === "SETUP" && (
        <NeedsAndWalletsTab
          formId={formId}
          data={data}
          isPending={isPending}
          confirmDeleteId={confirmDeleteId}
          onRequestDelete={setConfirmDeleteId}
          onEditItem={setItemModal}
          runAction={handleAction}
        />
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
        <ReflectionSettingsTab
          formId={formId}
          data={data}
          incomeRaw={incomeRaw}
          onIncomeRawChange={setIncomeRaw}
          workHoursRaw={workHoursRaw}
          onWorkHoursRawChange={setWorkHoursRaw}
          bigPurchaseRaw={bigPurchaseRaw}
          onBigPurchaseRawChange={setBigPurchaseRaw}
          isPending={isPending}
          onSaveProfile={handleSaveProfile}
        />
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

"use client";

import { useId, useMemo, useState } from "react";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahToNumber,
  sanitizeIntInput,
} from "@/lib/formatters";
import {
  formatLifeDuration,
  simulatePurchaseOrCredit,
} from "@/lib/lifetime-analytics";

export function LifetimeSimulator({
  activeDate,
  totalFuel,
  effectiveDailyBurn,
  hourlyWage,
}: {
  activeDate: string;
  totalFuel: number;
  effectiveDailyBurn: number;
  hourlyWage: number | null;
}) {
  const formId = useId();
  const [mode, setMode] = useState<"CASH" | "CREDIT">("CASH");
  const [cashPriceRaw, setCashPriceRaw] = useState("");
  const [dpRaw, setDpRaw] = useState("");
  const [installmentRaw, setInstallmentRaw] = useState("");
  const [tenorRaw, setTenorRaw] = useState("12");

  const result = useMemo(
    () =>
      simulatePurchaseOrCredit({
        mode,
        activeDate,
        totalFuel,
        effectiveDailyBurn,
        hourlyWage,
        cashPrice: parseRupiahToNumber(cashPriceRaw),
        downPayment: parseRupiahToNumber(dpRaw),
        monthlyInstallment: parseRupiahToNumber(installmentRaw),
        tenorMonths: Number(tenorRaw) || 0,
      }),
    [
      mode,
      activeDate,
      totalFuel,
      effectiveDailyBurn,
      hourlyWage,
      cashPriceRaw,
      dpRaw,
      installmentRaw,
      tenorRaw,
    ]
  );

  const inputClass =
    "h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]";

  if (effectiveDailyBurn <= 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--control)] p-5 text-sm text-[var(--muted)]">
        Add at least one monthly need in &quot;Needs &amp; Wallets&quot; (or mark
        an expense category as Essential) to run the cash &amp; credit simulator.
      </div>
    );
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--text)]">
            Purchase &amp; credit simulator
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Test before spending. Simulations do not modify your wallets or
            debts.
          </p>
        </div>

        <div
          role="group"
          aria-label="Simulation mode"
          className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-1"
        >
          {(["CASH", "CREDIT"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`h-8 rounded-md border px-3 text-xs font-medium transition-colors ${
                mode === m
                  ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {m === "CASH" ? "Cash" : "Credit"}
            </button>
          ))}
        </div>
      </div>

      {mode === "CASH" ? (
        <div className="max-w-sm">
          <label
            htmlFor={`${formId}-cash-price`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Cash price (Rp)
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
            >
              Rp
            </span>
            <input
              id={`${formId}-cash-price`}
              type="text"
              inputMode="numeric"
              value={cashPriceRaw}
              onChange={(e) => setCashPriceRaw(formatRupiahInput(e.target.value))}
              placeholder="500.000"
              className={`num ${inputClass} pl-9`}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${formId}-installment`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Monthly installment (Rp)
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
              >
                Rp
              </span>
              <input
                id={`${formId}-installment`}
                type="text"
                inputMode="numeric"
                value={installmentRaw}
                onChange={(e) =>
                  setInstallmentRaw(formatRupiahInput(e.target.value))
                }
                placeholder="300.000"
                className={`num ${inputClass} pl-9`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`${formId}-tenor`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Tenor (months)
            </label>
            <input
              id={`${formId}-tenor`}
              type="text"
              inputMode="numeric"
              value={tenorRaw}
              onChange={(e) => setTenorRaw(sanitizeIntInput(e.target.value))}
              placeholder="12"
              className={`num ${inputClass}`}
            />
          </div>

          <div>
            <label
              htmlFor={`${formId}-dp`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Down payment (optional)
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
              >
                Rp
              </span>
              <input
                id={`${formId}-dp`}
                type="text"
                inputMode="numeric"
                value={dpRaw}
                onChange={(e) => setDpRaw(formatRupiahInput(e.target.value))}
                placeholder="0"
                className={`num ${inputClass} pl-9`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`${formId}-ref-cash`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Cash price reference (optional)
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
              >
                Rp
              </span>
              <input
                id={`${formId}-ref-cash`}
                type="text"
                inputMode="numeric"
                value={cashPriceRaw}
                onChange={(e) =>
                  setCashPriceRaw(formatRupiahInput(e.target.value))
                }
                placeholder="3.000.000"
                className={`num ${inputClass} pl-9`}
              />
            </div>
          </div>
        </div>
      )}

      {result.totalCost > 0 && (
        <div className="grid grid-cols-1 gap-3 border-t border-[var(--rule)] pt-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3.5">
            <div className="text-xs text-[var(--muted)]">
              {mode === "CREDIT" ? "Total obligation" : "Time cost"}
            </div>
            <div className="num mt-1 text-lg font-medium text-[var(--warning)]">
              {formatLifeDuration(-result.totalDaysCost, { signed: true })}
            </div>
            <div className="num mt-0.5 text-xs text-[var(--faint)]">
              {formatRupiah(result.totalCost)}
              {result.workHoursCost !== null
                ? ` · ${result.workHoursCost.toFixed(1)}h work`
                : ""}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3.5">
            <div className="text-xs text-[var(--muted)]">
              Runway projection
            </div>
            <div className="num mt-1 text-lg font-medium text-[var(--text)]">
              {formatLifeDuration(result.beforeDays, { compact: true })} →{" "}
              {formatLifeDuration(result.afterDays, { compact: true })}
            </div>
            <div className="num mt-0.5 text-xs text-[var(--faint)]">
              {result.beforeUntilDate ?? "?"} → {result.afterUntilDate ?? "?"}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3.5">
            <div className="text-xs text-[var(--muted)]">
              {mode === "CREDIT" ? "Daily burn impact" : "Position after purchase"}
            </div>
            {mode === "CREDIT" ? (
              <>
                <div className="num mt-1 text-lg font-medium text-[var(--negative)]">
                  +{result.burnIncreasePct}%
                </div>
                <div className="num mt-0.5 text-xs text-[var(--faint)]">
                  {formatRupiah(Math.round(result.newDailyBurn))}/day
                  {result.interestAmount !== null && result.interestAmount > 0
                    ? ` · Interest ${formatLifeDuration(result.interestDaysCost ?? 0)}`
                    : ""}
                </div>
              </>
            ) : (
              <>
                <div
                  className={`num mt-1 text-lg font-medium ${
                    result.netAfterFullPayoffDays < 0
                      ? "text-[var(--negative)]"
                      : "text-[var(--text)]"
                  }`}
                >
                  {formatLifeDuration(result.netAfterFullPayoffDays, {
                    signed: result.netAfterFullPayoffDays < 0,
                  })}
                </div>
                <div className="mt-0.5 text-xs text-[var(--faint)]">
                  {result.netAfterFullPayoffDays < 0
                    ? "Exceeds current survival fuel"
                    : "Remaining survival buffer"}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {mode === "CREDIT" &&
        result.totalCost > 0 &&
        result.netAfterFullPayoffDays < 0 && (
          <p className="num rounded-lg bg-[var(--pill-negative-bg)] px-3 py-2 text-xs text-[var(--pill-negative-ink)]">
            If forced to pay off today, this credit leaves a deficit of{" "}
            {formatLifeDuration(Math.abs(result.netAfterFullPayoffDays))} of
            survival time.
          </p>
        )}
    </div>
  );
}

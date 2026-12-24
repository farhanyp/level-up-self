"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Percent,
  Scale,
  Wallet,
} from "lucide-react";
import { addMonths, format, parseISO, subMonths } from "date-fns";
import type { FinanceReportsDTO } from "@/lib/cached-queries";
import type {
  CategoryBreakdownItem,
  ReportPeriodMode,
} from "@/lib/finance-analytics";
import { formatRupiah, formatSignedRupiah } from "@/lib/formatters";
import { CashflowChart } from "@/components/charts/cashflow-chart";
import { Button } from "@/components/ui/button";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { INPUT_SM_CLASS } from "@/components/ui/form-controls";
import { PeriodStepper } from "@/components/ui/period-stepper";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { WALLET_TYPE_ICONS } from "./finance-icons";

const PERIOD_TABS: TabOption<ReportPeriodMode>[] = [
  { key: "MONTH", label: "Monthly" },
  { key: "7D", label: "7 days" },
  { key: "30D", label: "30 days" },
  { key: "YEAR", label: "Yearly" },
  { key: "CUSTOM", label: "Custom range" },
];

function BreakdownList({
  title,
  categoryType,
  items,
  barColor,
  startDate,
  endDate,
}: {
  title: string;
  categoryType: "EXPENSE" | "INCOME";
  items: CategoryBreakdownItem[];
  barColor: string;
  startDate: string;
  endDate: string;
}) {
  return (
    <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <h2 className="text-base font-semibold text-[var(--text)]">{title}</h2>

      {items.length === 0 ? (
        <EmptyState message="No records in this period." />
      ) : (
        <ul className="divide-y divide-[var(--rule)]">
          {items.map((item) => {
            const href = item.isTransferFee
              ? `/finance/transactions?type=TRANSFER&from=${startDate}&to=${endDate}`
              : item.categoryId
                ? `/finance/transactions?categoryId=${encodeURIComponent(
                    item.categoryId
                  )}&from=${startDate}&to=${endDate}`
                : `/finance/transactions?type=${categoryType}&q=${encodeURIComponent(
                    item.categoryName
                  )}&from=${startDate}&to=${endDate}`;

            return (
              <li key={item.categoryName} className="py-2.5">
                <Link
                  href={href}
                  className="block space-y-1.5 transition-opacity hover:opacity-85"
                >
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-[var(--text)]">
                      {item.categoryName}
                    </span>
                    <span className="num shrink-0 font-medium text-[var(--text)]">
                      {formatRupiah(item.totalAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--raised)]">
                      <div
                        className="h-full"
                        style={{
                          width: `${item.sharePct}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                    <span className="num shrink-0 text-xs text-[var(--faint)]">
                      {item.count}x · {item.sharePct}%
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function FinanceReports({ data }: { data: FinanceReportsDTO }) {
  const router = useRouter();
  const rangeId = useId();
  const [fromDate, setFromDate] = useState(data.range.startDate);
  const [toDate, setToDate] = useState(data.range.endDate);

  const navigate = (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    router.push(`/finance/reports?${qs}`);
  };

  const handleTabChange = (mode: ReportPeriodMode) => {
    if (mode === "MONTH") {
      navigate({ mode: "MONTH", month: data.activeDate.slice(0, 7) });
    } else if (mode === "YEAR") {
      navigate({ mode: "YEAR", year: data.activeDate.slice(0, 4) });
    } else if (mode === "CUSTOM") {
      navigate({ mode: "CUSTOM", from: fromDate, to: toDate });
    } else {
      navigate({ mode });
    }
  };

  const shiftMonth = (delta: number) => {
    const base = parseISO(`${data.range.startDate.slice(0, 7)}-01`);
    const next = delta < 0 ? subMonths(base, 1) : addMonths(base, 1);
    navigate({ mode: "MONTH", month: format(next, "yyyy-MM") });
  };

  const shiftYear = (delta: number) => {
    const cur = Number(data.range.startDate.slice(0, 4)) || 2026;
    navigate({ mode: "YEAR", year: String(cur + delta) });
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromDate || !toDate) return;
    navigate({ mode: "CUSTOM", from: fromDate, to: toDate });
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            Reports
          </h1>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            {data.range.startDate} → {data.range.endDate}
          </p>
        </div>

        {data.range.mode === "MONTH" && (
          <PeriodStepper
            label={data.range.label}
            prevLabel="Previous month"
            nextLabel="Next month"
            onPrev={() => shiftMonth(-1)}
            onNext={() => shiftMonth(1)}
          />
        )}

        {data.range.mode === "YEAR" && (
          <PeriodStepper
            label={data.range.label}
            prevLabel="Previous year"
            nextLabel="Next year"
            onPrev={() => shiftYear(-1)}
            onNext={() => shiftYear(1)}
          />
        )}
      </div>

      <UnderlineTabs
        tabs={PERIOD_TABS}
        active={data.range.mode}
        onChange={handleTabChange}
        ariaLabel="Report period selector"
      />

      {data.range.mode === "CUSTOM" && (
        <form
          onSubmit={handleCustomSubmit}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <div>
            <label
              htmlFor={`${rangeId}-from`}
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              From
            </label>
            <input
              id={`${rangeId}-from`}
              type="date"
              required
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className={`num ${INPUT_SM_CLASS}`}
            />
          </div>
          <div>
            <label
              htmlFor={`${rangeId}-to`}
              className="mb-1 block text-xs font-medium text-[var(--muted)]"
            >
              To
            </label>
            <input
              id={`${rangeId}-to`}
              type="date"
              required
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className={`num ${INPUT_SM_CLASS}`}
            />
          </div>
          <Button type="submit">Apply range</Button>
        </form>
      )}

      <DividedKpiStrip
        items={[
          {
            label: "Income",
            value: formatRupiah(data.summary.totalIncome),
            icon: ArrowDownLeft,
            tone: data.summary.totalIncome > 0 ? "positive" : "default",
          },
          {
            label: "Expense",
            value: formatRupiah(data.summary.totalExpense),
            subline:
              data.summary.totalTransferFee > 0
                ? `Fee ${formatRupiah(data.summary.totalTransferFee)}`
                : undefined,
            icon: ArrowUpRight,
          },
          {
            label: "Net",
            value: formatSignedRupiah(data.summary.netCashflow),
            subline:
              data.summary.totalTransferVolume > 0
                ? `Xfer ${formatRupiah(data.summary.totalTransferVolume)}`
                : undefined,
            icon: Scale,
            tone:
              data.summary.netCashflow > 0
                ? "positive"
                : data.summary.netCashflow < 0
                  ? "negative"
                  : "default",
          },
          {
            label: "Savings",
            value:
              data.summary.savingsRate !== null
                ? `${data.summary.savingsRate}%`
                : "—",
            subline: `${data.summary.transactionCount} tx`,
            icon: Percent,
          },
        ]}
      />

      <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-base font-semibold text-[var(--text)]">
          Cashflow over time
        </h2>
        <CashflowChart
          points={data.series}
          title={`Cashflow chart for ${data.range.label}`}
        />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BreakdownList
          title="Expense by category"
          categoryType="EXPENSE"
          items={data.expenseBreakdown}
          barColor="var(--negative)"
          startDate={data.range.startDate}
          endDate={data.range.endDate}
        />
        <BreakdownList
          title="Income by category"
          categoryType="INCOME"
          items={data.incomeBreakdown}
          barColor="var(--accent)"
          startDate={data.range.startDate}
          endDate={data.range.endDate}
        />
      </div>

      <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-[var(--text)] sm:text-base">
          Wallet flows
        </h2>

        {data.walletFlows.length === 0 ? (
          <EmptyState icon={Wallet} message="No wallets yet." />
        ) : (
          <>
            {/* Mobile stacked two-line list (no horizontal scroll on 390px) */}
            <ul className="divide-y divide-[var(--rule)] sm:hidden">
              {data.walletFlows.map((w) => {
                const TypeIcon = WALLET_TYPE_ICONS[w.walletType];
                return (
                  <li key={w.walletId} className="space-y-1 py-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5 font-medium text-[var(--text)]">
                        <TypeIcon
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]"
                        />
                        <span className="truncate">{w.walletName}</span>
                        {w.isLocked && (
                          <StatusPill tone="warning">Locked</StatusPill>
                        )}
                      </span>
                      <span className="num shrink-0 font-semibold text-[var(--text)]">
                        {formatRupiah(w.currentBalance)}
                      </span>
                    </div>
                    <div className="num flex flex-wrap items-center justify-between gap-2 text-[var(--muted)]">
                      <span>
                        <span className="text-[var(--positive)]">
                          +{formatRupiah(w.inflow)}
                        </span>{" "}
                        ·{" "}
                        <span className="text-[var(--negative)]">
                          −{formatRupiah(w.outflow)}
                        </span>
                      </span>
                      <span className="text-[var(--faint)]">
                        Avail {formatRupiah(w.availableBalance)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Desktop aligned semantic table */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Wallet flows and current balances"
              className="hidden overflow-x-auto sm:block"
            >
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-xs font-medium text-[var(--faint)]">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Wallet
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Inflow
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Outflow
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Balance
                    </th>
                    <th scope="col" className="py-2 pl-3 text-right font-medium">
                      Available
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)]">
                  {data.walletFlows.map((w) => {
                    const TypeIcon = WALLET_TYPE_ICONS[w.walletType];
                    return (
                      <tr key={w.walletId}>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <TypeIcon
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]"
                            />
                            <span className="font-medium text-[var(--text)]">
                              {w.walletName}
                            </span>
                            {w.isLocked && (
                              <StatusPill tone="warning">Locked</StatusPill>
                            )}
                          </div>
                        </td>
                        <td className="num px-3 py-2.5 text-right text-[var(--positive)]">
                          {formatRupiah(w.inflow)}
                        </td>
                        <td className="num px-3 py-2.5 text-right text-[var(--negative)]">
                          {formatRupiah(w.outflow)}
                        </td>
                        <td className="num px-3 py-2.5 text-right font-medium text-[var(--text)]">
                          {formatRupiah(w.currentBalance)}
                        </td>
                        <td className="num py-2.5 pl-3 text-right text-[var(--muted)]">
                          {formatRupiah(w.availableBalance)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

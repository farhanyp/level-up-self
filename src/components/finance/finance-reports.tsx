"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">Reports</h1>
          <p className="num mt-1 text-sm text-[var(--muted)]">
            {data.range.label} ({data.range.startDate} to {data.range.endDate})
          </p>
        </div>

        {data.range.mode === "MONTH" && (
          <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-1 py-0.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="num px-2 text-xs font-medium text-[var(--text)]">
              {data.range.label}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {data.range.mode === "YEAR" && (
          <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-1 py-0.5">
            <button
              type="button"
              onClick={() => shiftYear(-1)}
              aria-label="Previous year"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="num px-2 text-xs font-medium text-[var(--text)]">
              {data.range.label}
            </span>
            <button
              type="button"
              onClick={() => shiftYear(1)}
              aria-label="Next year"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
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
              className="num h-9 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]"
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
              className="num h-9 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]"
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
          },
          {
            label: "Expense",
            value: formatRupiah(data.summary.totalExpense),
            subline:
              data.summary.totalTransferFee > 0
                ? `Includes ${formatRupiah(data.summary.totalTransferFee)} fees`
                : undefined,
          },
          {
            label: "Net cashflow",
            value: formatSignedRupiah(data.summary.netCashflow),
            subline:
              data.summary.totalTransferVolume > 0
                ? `${formatRupiah(data.summary.totalTransferVolume)} transferred`
                : undefined,
          },
          {
            label: "Savings rate",
            value:
              data.summary.savingsRate !== null
                ? `${data.summary.savingsRate}%`
                : "—",
            subline: `${data.summary.transactionCount} tx(s)`,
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

      <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-base font-semibold text-[var(--text)]">
          Wallet flows &amp; current balances
        </h2>

        {data.walletFlows.length === 0 ? (
          <EmptyState message="No wallets created yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-sm">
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
                {data.walletFlows.map((w) => (
                  <tr key={w.walletId}>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[var(--text)]">
                          {w.walletName}
                        </span>
                        {w.isLocked && (
                          <StatusPill tone="warning">Locked</StatusPill>
                        )}
                      </div>
                    </td>
                    <td className="num py-2.5 px-3 text-right text-[var(--positive)]">
                      {formatRupiah(w.inflow)}
                    </td>
                    <td className="num py-2.5 px-3 text-right text-[var(--negative)]">
                      {formatRupiah(w.outflow)}
                    </td>
                    <td className="num py-2.5 px-3 text-right font-medium text-[var(--text)]">
                      {formatRupiah(w.currentBalance)}
                    </td>
                    <td className="num py-2.5 pl-3 text-right text-[var(--muted)]">
                      {formatRupiah(w.availableBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

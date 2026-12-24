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
import { formatMonthYearId } from "@/lib/ui-labels";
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
  { key: "MONTH", label: "Bulanan" },
  { key: "7D", label: "7 hari" },
  { key: "30D", label: "30 hari" },
  { key: "YEAR", label: "Tahunan" },
  { key: "CUSTOM", label: "Rentang" },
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
        <EmptyState message="Belum ada catatan di periode ini." />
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
            Laporan
          </h1>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            {data.range.startDate} → {data.range.endDate}
          </p>
        </div>

        {data.range.mode === "MONTH" && (
          <PeriodStepper
            label={formatMonthYearId(data.range.startDate.slice(0, 7))}
            prevLabel="Bulan sebelumnya"
            nextLabel="Bulan berikutnya"
            onPrev={() => shiftMonth(-1)}
            onNext={() => shiftMonth(1)}
          />
        )}

        {data.range.mode === "YEAR" && (
          <PeriodStepper
            label={data.range.label}
            prevLabel="Tahun sebelumnya"
            nextLabel="Tahun berikutnya"
            onPrev={() => shiftYear(-1)}
            onNext={() => shiftYear(1)}
          />
        )}
      </div>

      <UnderlineTabs
        tabs={PERIOD_TABS}
        active={data.range.mode}
        onChange={handleTabChange}
        ariaLabel="Pilih periode laporan"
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
              Dari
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
              Sampai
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
          <Button type="submit">Terapkan</Button>
        </form>
      )}

      <DividedKpiStrip
        items={[
          {
            label: "Pemasukan",
            value: formatRupiah(data.summary.totalIncome),
            icon: ArrowDownLeft,
            tone: data.summary.totalIncome > 0 ? "positive" : "default",
          },
          {
            label: "Pengeluaran",
            value: formatRupiah(data.summary.totalExpense),
            subline:
              data.summary.totalTransferFee > 0
                ? `Biaya ${formatRupiah(data.summary.totalTransferFee)}`
                : undefined,
            icon: ArrowUpRight,
          },
          {
            label: "Selisih",
            value: formatSignedRupiah(data.summary.netCashflow),
            subline:
              data.summary.totalTransferVolume > 0
                ? `Transfer ${formatRupiah(data.summary.totalTransferVolume)}`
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
            label: "Rasio hemat",
            value:
              data.summary.savingsRate !== null
                ? `${data.summary.savingsRate}%`
                : "—",
            subline: `${data.summary.transactionCount} transaksi`,
            icon: Percent,
          },
        ]}
      />

      <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-base font-semibold text-[var(--text)]">
          Arus kas
        </h2>
        <CashflowChart
          points={data.series}
          title={
            data.range.mode === "MONTH"
              ? `Grafik arus kas ${formatMonthYearId(data.range.startDate.slice(0, 7))}`
              : data.range.mode === "7D"
                ? "Grafik arus kas 7 hari terakhir"
                : data.range.mode === "30D"
                  ? "Grafik arus kas 30 hari terakhir"
                  : `Grafik arus kas ${data.range.label}`
          }
        />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BreakdownList
          title="Pengeluaran per kategori"
          categoryType="EXPENSE"
          items={data.expenseBreakdown}
          barColor="var(--negative)"
          startDate={data.range.startDate}
          endDate={data.range.endDate}
        />
        <BreakdownList
          title="Pemasukan per kategori"
          categoryType="INCOME"
          items={data.incomeBreakdown}
          barColor="var(--accent)"
          startDate={data.range.startDate}
          endDate={data.range.endDate}
        />
      </div>

      <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-[var(--text)] sm:text-base">
          Arus per dompet
        </h2>

        {data.walletFlows.length === 0 ? (
          <EmptyState icon={Wallet} message="Belum ada dompet." />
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
                          <StatusPill tone="warning">Terkunci</StatusPill>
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
                        Tersedia {formatRupiah(w.availableBalance)}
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
              aria-label="Arus dan saldo dompet"
              className="hidden overflow-x-auto sm:block"
            >
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-xs font-medium text-[var(--faint)]">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Dompet
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Masuk
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Keluar
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">
                      Saldo
                    </th>
                    <th scope="col" className="py-2 pl-3 text-right font-medium">
                      Tersedia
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
                              <StatusPill tone="warning">Terkunci</StatusPill>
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

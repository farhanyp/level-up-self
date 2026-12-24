"use client";

import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Lock,
  Plus,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { FinanceOverviewDTO } from "@/lib/cached-queries";
import { formatRupiah } from "@/lib/formatters";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { WALLET_TYPE_ICONS } from "./finance-icons";
import { TransactionRow } from "./transaction-row";

export function FinanceOverview({ data }: { data: FinanceOverviewDTO }) {
  const topWallets = data.wallets.slice(0, 4);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            Keuangan
          </h1>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            {data.monthKey} · {data.activeDate}
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/finance/wallets"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)] sm:px-4 sm:text-sm"
          >
            <Wallet aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Dompet</span>
          </Link>
          <Link
            href="/finance/transactions"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[var(--primary-bg)] px-3 text-xs font-medium text-[var(--primary-ink)] transition-colors hover:bg-[#e6e6e6] sm:px-4 sm:text-sm"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Catat</span>
          </Link>
        </div>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "Total saldo",
            value: formatRupiah(data.totalBalance),
            icon: Wallet,
          },
          {
            label: "Tersedia",
            value: formatRupiah(data.totalAvailableBalance),
            icon: ShieldCheck,
          },
          {
            label: "Pemasukan",
            value: formatRupiah(data.monthSummary.totalIncome),
            icon: ArrowDownLeft,
            tone: data.monthSummary.totalIncome > 0 ? "positive" : "default",
          },
          {
            label: "Pengeluaran",
            value: formatRupiah(data.monthSummary.totalExpense),
            subline:
              data.monthSummary.totalTransferFee > 0
                ? `Biaya ${formatRupiah(data.monthSummary.totalTransferFee)}`
                : undefined,
            icon: ArrowUpRight,
          },
        ]}
      />

      {topWallets.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Dompet ({data.wallets.length})
            </h2>
            <Link
              href="/finance/wallets"
              className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--text)]"
            >
              <span>Semua</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {topWallets.map((w) => {
              const Icon = WALLET_TYPE_ICONS[w.type];
              return (
                <Link
                  key={w.id}
                  href={`/finance/transactions?walletId=${encodeURIComponent(w.id)}`}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 transition-colors hover:bg-[var(--raised)]"
                >
                  <div className="flex items-center justify-between gap-1.5 text-xs text-[var(--muted)]">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Icon
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]"
                      />
                      <span className="truncate">{w.name}</span>
                    </span>
                    {w.isLocked && (
                      <Lock
                        aria-hidden="true"
                        className="h-3 w-3 shrink-0 text-[var(--warning)]"
                      />
                    )}
                  </div>
                  <div className="num mt-1.5 truncate text-sm font-semibold text-[var(--text)]">
                    {formatRupiah(w.currentBalance)}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text)]">
            Transaksi terbaru
          </h2>
          <Link
            href="/finance/transactions"
            className="inline-flex items-center gap-1 text-xs text-[var(--muted)] transition-colors hover:text-[var(--text)]"
          >
            <span>Semua</span>
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>

        {data.recentTransactions.length === 0 ? (
          <EmptyState icon={Wallet} message="Belum ada transaksi." />
        ) : (
          <ul className="divide-y divide-[var(--rule)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4">
            {data.recentTransactions.map((tx) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                variant="overview"
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

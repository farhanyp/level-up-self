"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FinanceOverviewDTO } from "@/lib/cached-queries";
import { formatRupiah, formatSignedRupiah } from "@/lib/formatters";
import { computeTimeCost, formatLifeDuration } from "@/lib/lifetime-analytics";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { WALLET_TYPE_LABELS } from "./wallet-form-modal";

export function FinanceOverview({ data }: { data: FinanceOverviewDTO }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">Finance</h1>
          <p className="num mt-1 text-sm text-[var(--muted)]">
            Overview for {data.monthKey} · Active date {data.activeDate}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/finance/wallets"
            className="inline-flex h-9 items-center justify-center rounded-full border border-[var(--control)] px-4 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
          >
            Wallets
          </Link>
          <Link
            href="/finance/transactions"
            className="inline-flex h-9 items-center justify-center rounded-full bg-[var(--primary-bg)] px-4 text-sm font-medium text-[var(--primary-ink)] transition-colors hover:bg-[#e6e6e6]"
          >
            Record transaction
          </Link>
        </div>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "Total balance",
            value: formatRupiah(data.totalBalance),
            subline: "Included active wallets",
          },
          {
            label: "Available balance",
            value: formatRupiah(data.totalAvailableBalance),
            subline: "After minimum holds",
          },
          {
            label: "Income (this month)",
            value: formatRupiah(data.monthSummary.totalIncome),
          },
          {
            label: "Expense (this month)",
            value: formatRupiah(data.monthSummary.totalExpense),
            subline:
              data.monthSummary.totalTransferFee > 0
                ? `Includes ${formatRupiah(data.monthSummary.totalTransferFee)} transfer fees`
                : undefined,
          },
        ]}
      />

      {data.lifetime && data.lifetime.effectiveDailyBurn > 0 && (
        <Link
          href="/finance/lifetime"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 transition-colors hover:bg-[var(--raised)]"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-[var(--muted)]">
              Life-Time runway
            </span>
            <span className="num text-base font-medium text-[var(--text)]">
              {formatLifeDuration(data.lifetime.totalDays)}
            </span>
            {data.lifetime.surviveUntilDate && (
              <span className="num text-xs text-[var(--muted)]">
                Until {data.lifetime.surviveUntilDate}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)]">
            <span>Open Life-Time</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      )}

      <section className="space-y-3 border-t border-[var(--border)] pt-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--text)]">
            Recent transactions
          </h2>
          <Link
            href="/finance/transactions"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)]"
          >
            <span>View all</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {data.recentTransactions.length === 0 ? (
          <EmptyState message="No transactions recorded yet." />
        ) : (
          <ul className="divide-y divide-[var(--rule)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5">
            {data.recentTransactions.map((tx) => {
              const signed =
                tx.type === "INCOME"
                  ? formatSignedRupiah(tx.amount)
                  : tx.type === "EXPENSE"
                    ? formatSignedRupiah(-tx.amount)
                    : formatRupiah(tx.amount);
              const tone =
                tx.type === "INCOME"
                  ? "text-[var(--positive)]"
                  : tx.type === "EXPENSE"
                    ? "text-[var(--negative)]"
                    : "text-[var(--text)]";

              return (
                <li
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-[var(--text)]">
                      {tx.title}
                    </div>
                    <div className="num mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--muted)]">
                      <span>{tx.activeDate}</span>
                      <span>·</span>
                      <span>
                        {tx.type === "TRANSFER"
                          ? `${tx.walletName}${tx.walletDeleted ? " (deleted)" : ""} → ${tx.targetWalletName ?? "Deleted wallet"
                          }${tx.targetWalletDeleted ? " (deleted)" : ""}`
                          : `${tx.walletName}${tx.walletDeleted ? " (deleted)" : ""} · ${tx.categoryName ?? "Uncategorized"
                          }${tx.categoryDeleted ? " (deleted)" : ""}`}
                      </span>
                      {tx.coverTransfer && (
                        <>
                          <span>·</span>
                          <span>
                            covered {formatRupiah(tx.coverTransfer.amount)} from{" "}
                            {tx.coverTransfer.fromWalletName}
                            {tx.coverTransfer.fromWalletDeleted
                              ? " (deleted)"
                              : ""}
                          </span>
                        </>
                      )}
                      {tx.debtEntry && (
                        <>
                          <span>·</span>
                          <span
                            className={
                              tx.debtEntry.kind === "ADD"
                                ? "text-[var(--warning)]"
                                : "text-[var(--positive)]"
                            }
                          >
                            {tx.debtEntry.kind === "ADD"
                              ? "My debt"
                              : "Paid debt"}
                            : {tx.debtEntry.partyName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`num font-medium ${tone}`}>{signed}</div>
                    {tx.type !== "TRANSFER" &&
                      data.lifetime &&
                      data.lifetime.effectiveDailyBurn > 0 && (
                        <div className="num text-xs text-[var(--faint)]">
                          {formatLifeDuration(
                            tx.type === "INCOME"
                              ? computeTimeCost(
                                  tx.amount,
                                  data.lifetime.effectiveDailyBurn
                                ).days
                              : -computeTimeCost(
                                  tx.amount,
                                  data.lifetime.effectiveDailyBurn
                                ).days,
                            { signed: true, compact: true }
                          )}{" "}
                          life
                        </div>
                      )}
                    {tx.feeAmount > 0 && (
                      <div className="num text-xs text-[var(--faint)]">
                        Fee {formatRupiah(tx.feeAmount)}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

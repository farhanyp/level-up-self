"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState, useTransition } from "react";
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { addMonths, format, parseISO, subMonths } from "date-fns";
import type {
  FinanceTransactionDTO,
  FinanceTransactionsPageDTO,
} from "@/lib/cached-queries";
import type { TransactionTypeValue } from "@/lib/finance-schemas";
import { formatRupiah, formatSignedRupiah } from "@/lib/formatters";
import { computeTimeCost, formatLifeDuration } from "@/lib/lifetime-analytics";
import { deleteTransactionAction } from "@/actions/finance-actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { TransactionFormModal } from "./transaction-form-modal";

export function FinanceTransactions({
  data,
  currentMonth,
  isCustomRange,
  initialWalletFilter,
  initialCategoryFilter,
  initialTypeFilter,
  initialQuery = "",
}: {
  data: FinanceTransactionsPageDTO;
  currentMonth: string;
  isCustomRange: boolean;
  initialWalletFilter: string;
  initialCategoryFilter: string;
  initialTypeFilter: string;
  initialQuery?: string;
}) {
  const router = useRouter();
  const filterId = useId();
  const [typeFilter, setTypeFilter] = useState<string>(initialTypeFilter || "ALL");
  const [walletFilter, setWalletFilter] = useState<string>(initialWalletFilter);
  const [categoryFilter, setCategoryFilter] = useState<string>(
    initialCategoryFilter
  );
  const [query, setQuery] = useState(initialQuery);
  const [showAutoTransfers, setShowAutoTransfers] = useState(false);
  const [modalState, setModalState] = useState<
    | { open: false }
    | { open: true; tx: FinanceTransactionDTO | null; defaultType: TransactionTypeValue }
  >({ open: false });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const shiftMonth = (delta: number) => {
    const anchor = parseISO(`${currentMonth}-01`);
    const next = delta < 0 ? subMonths(anchor, 1) : addMonths(anchor, 1);
    router.push(`/finance/transactions?month=${format(next, "yyyy-MM")}`);
  };

  const autoTransferCount = useMemo(
    () => data.transactions.filter((tx) => tx.linkedExpenseId !== null).length,
    [data.transactions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.transactions.filter((tx) => {
      if (!showAutoTransfers && tx.linkedExpenseId !== null) return false;
      if (typeFilter !== "ALL" && tx.type !== typeFilter) return false;
      if (
        walletFilter &&
        tx.walletId !== walletFilter &&
        tx.targetWalletId !== walletFilter &&
        tx.coverTransfer?.fromWalletId !== walletFilter
      ) {
        return false;
      }
      if (categoryFilter && tx.categoryId !== categoryFilter) return false;
      if (q) {
        const hay = `${tx.title} ${tx.note ?? ""} ${tx.categoryName ?? ""} ${tx.walletName} ${tx.targetWalletName ?? ""} ${tx.coverTransfer?.fromWalletName ?? ""} ${tx.debtEntry?.partyName ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    data.transactions,
    showAutoTransfers,
    typeFilter,
    walletFilter,
    categoryFilter,
    query,
  ]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, FinanceTransactionDTO[]>();
    for (const tx of filtered) {
      const list = map.get(tx.activeDate) ?? [];
      list.push(tx);
      map.set(tx.activeDate, list);
    }
    return [...map.entries()];
  }, [filtered]);

  const handleDelete = (txId: string) => {
    setError(null);
    startTransition(async () => {
      try {
        await deleteTransactionAction(txId);
        setConfirmDeleteId(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to delete transaction."
        );
        setConfirmDeleteId(null);
      }
    });
  };

  const canTransfer = data.wallets.length >= 1;
  const controlClass =
    "h-9 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">
            Transactions
          </h1>
          <p className="num mt-1 text-sm text-[var(--muted)]">
            {isCustomRange
              ? `${data.startDate} to ${data.endDate}`
              : `Period ${currentMonth}`}{" "}
            · {filtered.length} record(s)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isCustomRange ? (
            <Link
              href={`/finance/transactions?month=${currentMonth}`}
              className="inline-flex h-9 items-center rounded-full border border-[var(--control)] px-3.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
            >
              Reset to month
            </Link>
          ) : (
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
                {format(parseISO(`${currentMonth}-01`), "MMM yyyy")}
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

          <Button
            type="button"
            variant="secondary"
            disabled={!canTransfer}
            title={
              !canTransfer
                ? "Need at least 2 active wallets to transfer"
                : undefined
            }
            onClick={() =>
              setModalState({ open: true, tx: null, defaultType: "TRANSFER" })
            }
          >
            <ArrowLeftRight className="h-4 w-4" />
            Transfer
          </Button>
          <Button
            type="button"
            onClick={() =>
              setModalState({ open: true, tx: null, defaultType: "EXPENSE" })
            }
          >
            <Plus className="h-4 w-4" />
            Record
          </Button>
        </div>
      </div>

      {data.wallets.length === 0 && (
        <div className="rounded-xl border border-dashed border-[var(--control)] px-4 py-3 text-sm text-[var(--muted)]">
          Create a wallet on{" "}
          <Link href="/finance/wallets" className="text-[var(--text)] underline">
            Wallets
          </Link>{" "}
          to track balances, or link a person on an expense to record a debt.
        </div>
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

      <search>
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
          <label htmlFor={`${filterId}-type`} className="sr-only">
            Filter by type
          </label>
          <select
            id={`${filterId}-type`}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={controlClass}
          >
            <option value="ALL">All types</option>
            <option value="EXPENSE">Expense</option>
            <option value="INCOME">Income</option>
            <option value="TRANSFER">Transfer</option>
          </select>

          <label htmlFor={`${filterId}-wallet`} className="sr-only">
            Filter by wallet
          </label>
          <select
            id={`${filterId}-wallet`}
            value={walletFilter}
            onChange={(e) => setWalletFilter(e.target.value)}
            className={controlClass}
          >
            <option value="">All wallets</option>
            {data.wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          <label htmlFor={`${filterId}-category`} className="sr-only">
            Filter by category
          </label>
          <select
            id={`${filterId}-category`}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={controlClass}
          >
            <option value="">All categories</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type === "EXPENSE" ? "Expense" : "Income"})
              </option>
            ))}
          </select>

          <label htmlFor={`${filterId}-search`} className="sr-only">
            Search transactions
          </label>
          <input
            id={`${filterId}-search`}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search item or note..."
            className={`min-w-44 flex-1 ${controlClass}`}
          />

          {(autoTransferCount > 0 || showAutoTransfers) && (
            <button
              type="button"
              aria-pressed={showAutoTransfers}
              onClick={() => setShowAutoTransfers((prev) => !prev)}
              className={`h-9 rounded-lg border px-3 text-xs font-medium transition-colors ${
                showAutoTransfers
                  ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-[var(--control)] bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              Show auto-transfers ({autoTransferCount})
            </button>
          )}
        </div>
      </search>

      {groupedByDate.length === 0 ? (
        <EmptyState message="No transactions match this period or filter." />
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([dateStr, items]) => (
            <section key={dateStr} className="space-y-2">
              <h2 className="num text-xs font-medium text-[var(--faint)]">
                {dateStr}
              </h2>
              <ul className="divide-y divide-[var(--rule)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5">
                {items.map((tx) => {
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
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-medium text-[var(--text)]">
                            {tx.title}
                          </span>
                          <StatusPill tone="neutral">
                            {tx.type === "TRANSFER"
                              ? tx.linkedExpenseId
                                ? "Auto-cover"
                                : "Transfer"
                              : `${tx.categoryName ?? "Uncategorized"}${
                                  tx.categoryDeleted ? " (deleted)" : ""
                                }`}
                          </StatusPill>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[var(--muted)]">
                          <span>
                            {tx.type === "TRANSFER"
                              ? `${tx.walletName}${tx.walletDeleted ? " (deleted)" : ""} → ${
                                  tx.targetWalletName ?? "Deleted wallet"
                                }${tx.targetWalletDeleted ? " (deleted)" : ""}`
                              : `${tx.walletName}${tx.walletDeleted ? " (deleted)" : ""}`}
                          </span>
                          {tx.coverTransfer && (
                            <>
                              <span>·</span>
                              <span className="num text-[var(--muted)]">
                                covered {formatRupiah(tx.coverTransfer.amount)}{" "}
                                from {tx.coverTransfer.fromWalletName}
                                {tx.coverTransfer.fromWalletDeleted
                                  ? " (deleted)"
                                  : ""}
                                {tx.coverTransfer.feeAmount > 0
                                  ? ` (fee ${formatRupiah(tx.coverTransfer.feeAmount)})`
                                  : ""}
                              </span>
                            </>
                          )}
                          {tx.debtEntry && (
                            <>
                              <span>·</span>
                              <span
                                className={`num ${
                                  tx.debtEntry.kind === "ADD"
                                    ? "text-[var(--warning)]"
                                    : "text-[var(--positive)]"
                                }`}
                              >
                                {tx.debtEntry.kind === "ADD"
                                  ? "My debt"
                                  : "Paid debt"}
                                : {tx.debtEntry.partyName} (
                                {formatSignedRupiah(
                                  tx.debtEntry.kind === "ADD"
                                    ? tx.debtEntry.amount
                                    : -tx.debtEntry.amount
                                )}
                                )
                              </span>
                            </>
                          )}
                          {tx.note && (
                            <>
                              <span>·</span>
                              <span className="text-[var(--faint)]">
                                {tx.note}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <div className="text-right">
                          <div className={`num font-medium ${tone}`}>
                            {signed}
                          </div>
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

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({
                                open: true,
                                tx,
                                defaultType: tx.type,
                              })
                            }
                            aria-label={`Edit ${tx.title}`}
                            className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>

                          {confirmDeleteId === tx.id ? (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDelete(tx.id)}
                              className="h-7 rounded-full bg-[var(--pill-negative-bg)] px-2.5 text-xs font-medium text-[var(--pill-negative-ink)]"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              aria-label={`Delete ${tx.title}`}
                              className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {modalState.open && (
        <TransactionFormModal
          initialTx={modalState.tx}
          defaultType={modalState.defaultType}
          activeDate={data.activeDate}
          wallets={data.wallets}
          categories={data.categories}
          debtParties={data.debtParties}
          lifetime={data.lifetime}
          onClose={() => setModalState({ open: false })}
        />
      )}
    </div>
  );
}

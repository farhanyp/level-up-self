"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { ArrowLeftRight, Plus, Receipt, Search } from "lucide-react";
import { addMonths, format, parseISO, subMonths } from "date-fns";
import type {
  FinanceTransactionDTO,
  FinanceTransactionsPageDTO,
} from "@/lib/cached-queries";
import type { TransactionTypeValue } from "@/lib/finance-schemas";
import { deleteTransactionAction } from "@/actions/finance-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { INPUT_SM_CLASS } from "@/components/ui/form-controls";
import { PeriodStepper } from "@/components/ui/period-stepper";
import {
  ConfirmDeleteButton,
  RowEditButton,
} from "@/components/ui/row-actions";
import { useAsyncAction } from "@/components/ui/use-async-action";
import { TransactionFormModal } from "./transaction-form-modal";
import { TransactionRow } from "./transaction-row";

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
    | {
        open: true;
        tx: FinanceTransactionDTO | null;
        defaultType: TransactionTypeValue;
      }
  >({ open: false });
  const { error, confirmDeleteId, setConfirmDeleteId, isPending, runAction } =
    useAsyncAction("Failed to delete transaction.");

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
        const hay =
          `${tx.title} ${tx.note ?? ""} ${tx.categoryName ?? ""} ${tx.walletName} ${tx.targetWalletName ?? ""} ${tx.coverTransfer?.fromWalletName ?? ""} ${tx.debtEntry?.partyName ?? ""}`.toLowerCase();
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

  const canTransfer = data.wallets.length >= 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            Transactions
          </h1>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            {isCustomRange
              ? `${data.startDate} → ${data.endDate}`
              : currentMonth}{" "}
            · {filtered.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {isCustomRange ? (
            <Link
              href={`/finance/transactions?month=${currentMonth}`}
              className="inline-flex h-9 items-center rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
            >
              Month
            </Link>
          ) : (
            <PeriodStepper
              label={format(parseISO(`${currentMonth}-01`), "MMM yyyy")}
              prevLabel="Previous month"
              nextLabel="Next month"
              onPrev={() => shiftMonth(-1)}
              onNext={() => shiftMonth(1)}
            />
          )}

          <Button
            type="button"
            variant="secondary"
            disabled={!canTransfer}
            aria-label="Transfer"
            title={
              !canTransfer
                ? "Need at least 1 active wallet"
                : "Transfer"
            }
            onClick={() =>
              setModalState({ open: true, tx: null, defaultType: "TRANSFER" })
            }
          >
            <ArrowLeftRight aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">Transfer</span>
          </Button>
          <Button
            type="button"
            onClick={() =>
              setModalState({ open: true, tx: null, defaultType: "EXPENSE" })
            }
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            <span>Record</span>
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

      {error && <AlertBanner>{error}</AlertBanner>}

      <search>
        <div className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:space-y-0 sm:p-3">
          <div className="relative min-w-0 sm:min-w-44 sm:flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--faint)]"
            />
            <label htmlFor={`${filterId}-search`} className="sr-only">
              Search transactions
            </label>
            <input
              id={`${filterId}-search`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className={`w-full pl-8 ${INPUT_SM_CLASS} text-xs sm:text-sm`}
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-2">
            <label htmlFor={`${filterId}-type`} className="sr-only">
              Filter by type
            </label>
            <select
              id={`${filterId}-type`}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className={`min-w-0 ${INPUT_SM_CLASS} text-xs sm:text-sm`}
            >
              <option value="ALL">Type</option>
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
              className={`min-w-0 ${INPUT_SM_CLASS} text-xs sm:text-sm`}
            >
              <option value="">Wallet</option>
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
              className={`min-w-0 ${INPUT_SM_CLASS} text-xs sm:text-sm`}
            >
              <option value="">Category</option>
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {(autoTransferCount > 0 || showAutoTransfers) && (
            <button
              type="button"
              aria-pressed={showAutoTransfers}
              onClick={() => setShowAutoTransfers((prev) => !prev)}
              className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors sm:h-9 ${
                showAutoTransfers
                  ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-[var(--control)] bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              Auto-cover ({autoTransferCount})
            </button>
          )}
        </div>
      </search>

      {groupedByDate.length === 0 ? (
        <EmptyState icon={Receipt} message="No matching transactions." />
      ) : (
        <div className="space-y-3.5">
          {groupedByDate.map(([dateStr, items]) => (
            <section key={dateStr} className="space-y-1.5">
              <h2 className="num px-1 text-xs font-medium text-[var(--faint)]">
                {dateStr}
              </h2>
              <ul className="divide-y divide-[var(--rule)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 sm:px-5">
                {items.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    tx={tx}
                    lifetime={data.lifetime}
                    variant="ledger"
                    actions={
                      <div className="flex items-center gap-1">
                        <RowEditButton
                          label={`Edit ${tx.title}`}
                          onClick={() =>
                            setModalState({
                              open: true,
                              tx,
                              defaultType: tx.type,
                            })
                          }
                        />
                        <ConfirmDeleteButton
                          confirming={confirmDeleteId === tx.id}
                          disabled={isPending}
                          onRequestConfirm={() => setConfirmDeleteId(tx.id)}
                          onConfirm={() =>
                            runAction(() => deleteTransactionAction(tx.id))
                          }
                          label={`Delete ${tx.title}`}
                        />
                      </div>
                    }
                  />
                ))}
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

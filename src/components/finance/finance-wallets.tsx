"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  Archive,
  ArrowRight,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { FinanceWalletsPageDTO, WalletDTO } from "@/lib/cached-queries";
import { formatRupiah } from "@/lib/formatters";
import {
  archiveWalletAction,
  deleteWalletAction,
  restoreWalletAction,
  toggleWalletLockAction,
} from "@/actions/finance-actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { WALLET_TYPE_LABELS, WalletFormModal } from "./wallet-form-modal";

type WalletTab = "ACTIVE" | "ARCHIVED";

const TABS: TabOption<WalletTab>[] = [
  { key: "ACTIVE", label: "Active" },
  { key: "ARCHIVED", label: "Archived" },
];

export function FinanceWallets({ data }: { data: FinanceWalletsPageDTO }) {
  const [tab, setTab] = useState<WalletTab>("ACTIVE");
  const [modalWallet, setModalWallet] = useState<WalletDTO | null | undefined>(
    undefined
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredWallets = data.wallets.filter((w) =>
    tab === "ARCHIVED" ? w.isArchived : !w.isArchived
  );

  const runAction = (fn: () => Promise<void>) => {
    setError(null);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">Wallets</h1>
          <p className="num mt-1 text-sm text-[var(--muted)]">
            Total {formatRupiah(data.totalBalance)} · Available{" "}
            {formatRupiah(data.totalAvailableBalance)} · Deleting a wallet keeps
            its transaction history
          </p>
        </div>

        <Button type="button" onClick={() => setModalWallet(null)}>
          <Plus className="h-4 w-4" />
          New wallet
        </Button>
      </div>

      {error && (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-xl bg-[var(--pill-negative-bg)] px-4 py-3 text-sm text-[var(--pill-negative-ink)]"
        >
          {error}
        </p>
      )}

      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Wallet status filter"
      />

      {filteredWallets.length === 0 ? (
        <EmptyState
          message={
            tab === "ARCHIVED"
              ? "No archived wallets."
              : "No wallets yet. Create your first wallet to start tracking balances."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {filteredWallets.map((w) => {
            const targetPct =
              w.monthlyTarget && w.monthlyTarget > 0
                ? Math.min(
                    100,
                    Math.round((w.monthlySpent / w.monthlyTarget) * 100)
                  )
                : null;
            const overTarget =
              w.monthlyTarget !== null && w.monthlySpent > w.monthlyTarget;

            return (
              <div
                key={w.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-medium text-[var(--text)]">
                          {w.name}
                        </h2>
                        <StatusPill tone="neutral">
                          {WALLET_TYPE_LABELS[w.type]}
                        </StatusPill>
                        {w.isLocked && (
                          <StatusPill tone="warning">Locked</StatusPill>
                        )}
                        {!w.includeInTotal && (
                          <StatusPill tone="neutral">Excluded</StatusPill>
                        )}
                      </div>
                      {w.description && (
                        <p className="mt-1 truncate text-xs text-[var(--muted)]">
                          {w.description}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {w.isArchived ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => restoreWalletAction(w.id))
                          }
                          aria-label={`Restore ${w.name}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              runAction(() => toggleWalletLockAction(w.id))
                            }
                            aria-label={
                              w.isLocked ? `Open ${w.name}` : `Lock ${w.name}`
                            }
                            title={w.isLocked ? "Open wallet" : "Lock wallet"}
                            className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                          >
                            {w.isLocked ? (
                              <LockOpen className="h-3.5 w-3.5" />
                            ) : (
                              <Lock className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalWallet(w)}
                            aria-label={`Edit ${w.name}`}
                            className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              runAction(() => archiveWalletAction(w.id))
                            }
                            aria-label={`Archive ${w.name}`}
                            title="Archive wallet"
                            className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}

                      {confirmDeleteId === w.id ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => deleteWalletAction(w.id))
                          }
                          className="h-7 rounded-full bg-[var(--pill-negative-bg)] px-2.5 text-xs font-medium text-[var(--pill-negative-ink)]"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(w.id)}
                          aria-label={`Delete ${w.name}`}
                          title="Delete wallet (transactions are kept)"
                          className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="num text-2xl font-medium text-[var(--text)]">
                      {formatRupiah(w.currentBalance)}
                    </div>
                    {w.minBalance > 0 && (
                      <div className="num mt-1 flex flex-wrap gap-x-3 text-xs text-[var(--muted)]">
                        <span>Available {formatRupiah(w.availableBalance)}</span>
                        <span className="text-[var(--faint)]">
                          Min {formatRupiah(w.minBalance)}
                        </span>
                        {w.currentBalance < w.minBalance && (
                          <span className="text-[var(--warning)]">
                            Need {formatRupiah(w.minBalance - w.currentBalance)}{" "}
                            to reach min
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {w.monthlyTarget !== null && targetPct !== null && (
                    <div className="space-y-1.5">
                      <div className="num flex items-center justify-between text-xs text-[var(--muted)]">
                        <span>
                          Spent {formatRupiah(w.monthlySpent)} of{" "}
                          {formatRupiah(w.monthlyTarget)}
                        </span>
                        <span
                          className={
                            overTarget
                              ? "text-[var(--negative)]"
                              : "text-[var(--faint)]"
                          }
                        >
                          {targetPct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--raised)]">
                        <div
                          className={`h-full ${
                            overTarget
                              ? "bg-[var(--negative)]"
                              : "bg-[var(--accent)]"
                          }`}
                          style={{ width: `${targetPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[var(--rule)] pt-3 text-xs">
                  <span className="num text-[var(--faint)]">
                    {w.transactionCount} transaction(s)
                  </span>
                  <Link
                    href={`/finance/transactions?walletId=${encodeURIComponent(w.id)}`}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)]"
                  >
                    <span>View transactions</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalWallet !== undefined && (
        <WalletFormModal
          initialWallet={modalWallet}
          onClose={() => setModalWallet(undefined)}
        />
      )}
    </div>
  );
}

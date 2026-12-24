"use client";

import Link from "next/link";
import type { FinanceTransactionDTO, WalletDTO } from "@/lib/cached-queries";
import type { TransactionTypeValue } from "@/lib/finance-schemas";
import { formatRupiah } from "@/lib/formatters";
import { INPUT_CLASS, OPTION_CLASS } from "@/components/ui/form-controls";

export function WalletFields({
  formId,
  type,
  wallets,
  initialTx,
  walletId,
  onWalletIdChange,
  targetWalletCandidates,
  resolvedTargetWalletId,
  onTargetWalletIdChange,
  hideSourceWallet,
  hideTargetWallet,
  sourceWallet,
  effectiveAvailable,
  exceedsBalance,
  sourceLockedForOutflow,
  selectedDebtPartyName,
  onCloseModal,
}: {
  formId: string;
  type: TransactionTypeValue;
  wallets: WalletDTO[];
  initialTx?: FinanceTransactionDTO | null;
  walletId: string;
  onWalletIdChange: (nextWalletId: string) => void;
  targetWalletCandidates: WalletDTO[];
  resolvedTargetWalletId: string;
  onTargetWalletIdChange: (nextTargetId: string) => void;
  hideSourceWallet: boolean;
  hideTargetWallet: boolean;
  sourceWallet: WalletDTO | undefined;
  effectiveAvailable: number;
  exceedsBalance: boolean;
  sourceLockedForOutflow: boolean;
  selectedDebtPartyName: string;
  onCloseModal: () => void;
}) {
  return (
    <div
      className={
        type === "TRANSFER" && !hideSourceWallet && !hideTargetWallet
          ? "grid grid-cols-2 gap-2.5"
          : ""
      }
    >
      {hideSourceWallet ? (
        type === "EXPENSE" ? (
          <p className="rounded-lg border border-dashed border-[var(--control)] bg-[var(--ground)] px-3 py-2.5 text-xs text-[var(--muted)]">
            Paid using{" "}
            <span className="font-medium text-[var(--text)]">
              {selectedDebtPartyName || "this person"}
            </span>
            &apos;s money. No wallet balance will be deducted.
          </p>
        ) : null
      ) : (
        <div>
          <label
            htmlFor={`${formId}-wallet`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            {type === "TRANSFER"
              ? "From wallet"
              : type === "INCOME"
                ? "Destination wallet"
                : "Wallet"}
          </label>
          <select
            id={`${formId}-wallet`}
            name="walletId"
            required
            value={walletId}
            onChange={(e) => onWalletIdChange(e.target.value)}
            aria-describedby={`${formId}-wallet-bal`}
            className={INPUT_CLASS}
          >
            {wallets.map((w) => {
              const disabledOpt =
                type !== "INCOME" && w.isLocked && w.id !== initialTx?.walletId;
              return (
                <option
                  key={w.id}
                  value={w.id}
                  disabled={disabledOpt}
                  className={
                    disabledOpt
                      ? "bg-[var(--surface)] text-[var(--faint)]"
                      : OPTION_CLASS
                  }
                >
                  {w.name}
                  {w.isLocked ? " (Locked)" : ""}
                </option>
              );
            })}
          </select>
          {initialTx?.walletDeleted && (
            <span className="mt-1 block text-xs text-[var(--warning)]">
              Original wallet &quot;{initialTx.walletName}&quot; was deleted.
            </span>
          )}
          {sourceWallet && (
            <span
              id={`${formId}-wallet-bal`}
              className={`num mt-1 block text-xs ${
                exceedsBalance || sourceLockedForOutflow
                  ? "text-[var(--negative)]"
                  : "text-[var(--muted)]"
              }`}
            >
              Available: {formatRupiah(Math.max(0, effectiveAvailable))}
            </span>
          )}
        </div>
      )}

      {type === "TRANSFER" && !hideTargetWallet && (
        <div>
          <label
            htmlFor={`${formId}-target`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            To wallet
          </label>
          {!hideSourceWallet && wallets.length < 2 ? (
            <div className="rounded-lg border border-dashed border-[var(--control)] px-3 py-2 text-xs text-[var(--muted)]">
              Need at least 2 active wallets.{" "}
              <Link
                href="/finance/wallets"
                onClick={onCloseModal}
                className="text-[var(--text)] underline"
              >
                Manage wallets
              </Link>
            </div>
          ) : (
            <select
              id={`${formId}-target`}
              name="targetWalletId"
              required
              value={resolvedTargetWalletId}
              onChange={(e) => onTargetWalletIdChange(e.target.value)}
              className={INPUT_CLASS}
            >
              {targetWalletCandidates.map((w) => (
                <option key={w.id} value={w.id} className={OPTION_CLASS}>
                  {w.name}
                  {w.isLocked ? " (Locked)" : ""}
                </option>
              ))}
            </select>
          )}
          {hideSourceWallet && (
            <span className="mt-1 block text-xs text-[var(--muted)]">
              From {selectedDebtPartyName || "this person"} (adds to your debt)
            </span>
          )}
        </div>
      )}

      {type === "TRANSFER" && hideTargetWallet && (
        <p className="mt-2.5 rounded-lg border border-dashed border-[var(--control)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--muted)]">
          Paid to{" "}
          <span className="font-medium text-[var(--text)]">
            {selectedDebtPartyName || "this person"}
          </span>{" "}
          to reduce your debt.
        </p>
      )}
    </div>
  );
}

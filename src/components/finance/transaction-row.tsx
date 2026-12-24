"use client";

import type {
  FinanceTransactionDTO,
  LifetimeSummaryCompactDTO,
} from "@/lib/cached-queries";
import { formatRupiah, formatSignedRupiah } from "@/lib/formatters";
import { computeTimeCost, formatLifeDuration } from "@/lib/lifetime-analytics";
import { StatusPill } from "@/components/ui/status-pill";
import { TRANSACTION_TYPE_ICONS } from "./finance-icons";

export function TransactionRow({
  tx,
  lifetime,
  variant = "ledger",
  actions,
}: {
  tx: FinanceTransactionDTO;
  lifetime: LifetimeSummaryCompactDTO | null;
  variant?: "overview" | "ledger";
  actions?: React.ReactNode;
}) {
  const DirectionIcon = TRANSACTION_TYPE_ICONS[tx.type];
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
  const iconTone =
    tx.type === "INCOME"
      ? "text-[var(--positive)]"
      : tx.type === "EXPENSE"
        ? "text-[var(--negative)]"
        : "text-[var(--faint)]";

  const walletRoute =
    tx.type === "TRANSFER"
      ? `${tx.walletName}${tx.walletDeleted ? " (del)" : ""} → ${
          tx.targetWalletName ?? "Deleted"
        }${tx.targetWalletDeleted ? " (del)" : ""}`
      : `${tx.walletName}${tx.walletDeleted ? " (del)" : ""}`;

  const lifeDays =
    tx.type !== "TRANSFER" && lifetime && lifetime.effectiveDailyBurn > 0
      ? computeTimeCost(tx.amount, lifetime.effectiveDailyBurn).days
      : null;

  return (
    <li className="flex items-start justify-between gap-2.5 py-2.5 text-sm sm:items-center sm:gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <DirectionIcon
          aria-hidden="true"
          className={`mt-0.5 h-4 w-4 shrink-0 ${iconTone}`}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate font-medium text-[var(--text)]">
              {tx.title}
            </span>
            {variant === "ledger" && (
              <StatusPill tone="neutral">
                {tx.type === "TRANSFER"
                  ? tx.linkedExpenseId
                    ? "Auto-cover"
                    : "Transfer"
                  : `${tx.categoryName ?? "Uncategorized"}${
                      tx.categoryDeleted ? " (del)" : ""
                    }`}
              </StatusPill>
            )}
          </div>

          <div className="num mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--muted)]">
            {variant === "overview" && (
              <>
                <span>{tx.activeDate.slice(5)}</span>
                <span>·</span>
              </>
            )}
            <span className="truncate">
              {variant === "overview" && tx.type !== "TRANSFER"
                ? `${walletRoute} · ${tx.categoryName ?? "Uncategorized"}${
                    tx.categoryDeleted ? " (del)" : ""
                  }`
                : walletRoute}
            </span>
            {tx.coverTransfer && (
              <>
                <span>·</span>
                <span>
                  +{formatRupiah(tx.coverTransfer.amount)} from{" "}
                  {tx.coverTransfer.fromWalletName}
                  {variant === "ledger" && tx.coverTransfer.feeAmount > 0
                    ? ` (fee ${formatRupiah(tx.coverTransfer.feeAmount)})`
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
                  {tx.debtEntry.kind === "ADD" ? "Debt" : "Paid"}:{" "}
                  {tx.debtEntry.partyName}
                  {variant === "ledger"
                    ? ` (${formatSignedRupiah(
                        tx.debtEntry.kind === "ADD"
                          ? tx.debtEntry.amount
                          : -tx.debtEntry.amount
                      )})`
                    : ""}
                </span>
              </>
            )}
            {variant === "ledger" && tx.note && (
              <>
                <span>·</span>
                <span className="truncate text-[var(--faint)]">{tx.note}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <div className="text-right">
          <div className={`num text-xs font-medium sm:text-sm ${tone}`}>
            {signed}
          </div>
          {lifeDays !== null && (
            <div className="num text-xs text-[var(--faint)]">
              {formatLifeDuration(tx.type === "INCOME" ? lifeDays : -lifeDays, {
                signed: true,
                compact: true,
              })}
            </div>
          )}
          {tx.feeAmount > 0 && (
            <div className="num text-xs text-[var(--faint)]">
              +{formatRupiah(tx.feeAmount)}
            </div>
          )}
        </div>
        {actions}
      </div>
    </li>
  );
}

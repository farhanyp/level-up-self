"use client";

import Link from "next/link";
import { CheckSquare, Square } from "lucide-react";
import type {
  FinanceLifetimePageDTO,
  SurvivalItemDTO,
} from "@/lib/cached-queries";
import { WALLET_TYPE_LABELS } from "@/lib/finance-schemas";
import { formatRupiah } from "@/lib/formatters";
import type { LifetimeWalletRoleValue } from "@/lib/lifetime-schemas";
import {
  deleteSurvivalItemAction,
  setWalletLifetimeRoleAction,
  toggleSurvivalItemPaidAction,
} from "@/actions/lifetime-actions";
import { EmptyState } from "@/components/ui/empty-state";
import { INPUT_SM_CLASS, OPTION_CLASS } from "@/components/ui/form-controls";
import {
  ConfirmDeleteButton,
  RowEditButton,
} from "@/components/ui/row-actions";
import { StatusPill } from "@/components/ui/status-pill";
import { WALLET_TYPE_ICONS } from "../finance-icons";

const ROLE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Ignored" },
  { value: "ESSENTIAL", label: "Essential (Month 1)" },
  { value: "OPERATIONAL", label: "Operational" },
  { value: "SAVINGS", label: "Savings / Reserve" },
];

export function NeedsAndWalletsTab({
  formId,
  data,
  isPending,
  confirmDeleteId,
  onRequestDelete,
  onEditItem,
  runAction,
}: {
  formId: string;
  data: FinanceLifetimePageDTO;
  isPending: boolean;
  confirmDeleteId: string | null;
  onRequestDelete: (id: string) => void;
  onEditItem: (item: SurvivalItemDTO) => void;
  runAction: (fn: () => Promise<void>) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text)]">
            Monthly needs ({data.monthKey})
          </h2>
          <span className="num text-xs text-[var(--muted)]">
            {formatRupiah(data.runway.estimatedMonthlyCost)}/mo
          </span>
        </div>

        {data.survivalItems.length === 0 ? (
          <EmptyState message="No monthly needs yet. Add items like Listrik, Kos, and Makan pokok to define your survival cost." />
        ) : (
          <ul className="divide-y divide-[var(--rule)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4">
            {data.survivalItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 py-3 text-sm"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() =>
                        toggleSurvivalItemPaidAction(item.id, data.monthKey)
                      )
                    }
                    aria-label={
                      item.isPaidThisMonth
                        ? `Mark ${item.name} unpaid`
                        : `Mark ${item.name} paid for ${data.monthKey}`
                    }
                    aria-pressed={item.isPaidThisMonth}
                    className="mt-0.5 shrink-0 text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    {item.isPaidThisMonth ? (
                      <CheckSquare className="h-4 w-4 text-[var(--accent)]" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`truncate font-medium ${
                          item.isPaidThisMonth
                            ? "text-[var(--muted)] line-through"
                            : "text-[var(--text)]"
                        }`}
                      >
                        {item.name}
                      </span>
                      {item.categoryName && (
                        <StatusPill tone="neutral">
                          {item.categoryName}
                        </StatusPill>
                      )}
                    </div>
                    <p className="num mt-0.5 text-xs text-[var(--muted)]">
                      {formatRupiah(item.monthlyAmount)}/mo
                      {item.paidAmountThisMonth > 0 && !item.isPaidThisMonth
                        ? ` · Paid ${formatRupiah(item.paidAmountThisMonth)}`
                        : ""}
                      {item.note ? ` · ${item.note}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <RowEditButton
                    label={`Edit ${item.name}`}
                    onClick={() => onEditItem(item)}
                  />
                  <ConfirmDeleteButton
                    confirming={confirmDeleteId === item.id}
                    disabled={isPending}
                    onRequestConfirm={() => onRequestDelete(item.id)}
                    onConfirm={() =>
                      runAction(() => deleteSurvivalItemAction(item.id))
                    }
                    label={`Delete ${item.name}`}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text)]">
            Wallet roles
          </h2>
          <Link
            href="/finance/wallets"
            className="text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]"
          >
            Manage wallets
          </Link>
        </div>

        {data.wallets.length === 0 ? (
          <EmptyState message="No active wallets yet. Create wallets first to link them to Life-Time." />
        ) : (
          <ul className="divide-y divide-[var(--rule)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4">
            {data.wallets.map((w) => {
              const TypeIcon = WALLET_TYPE_ICONS[w.type];
              return (
                <li
                  key={w.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 py-2.5 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TypeIcon
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]"
                      />
                      <span className="truncate font-medium text-[var(--text)]">
                        {w.name}
                      </span>
                      <StatusPill tone="neutral">
                        {WALLET_TYPE_LABELS[w.type]}
                      </StatusPill>
                      {w.isLocked && (
                        <StatusPill tone="warning">Locked</StatusPill>
                      )}
                    </div>
                    <p className="num mt-0.5 text-xs text-[var(--muted)]">
                      {formatRupiah(w.currentBalance)}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <label htmlFor={`${formId}-role-${w.id}`} className="sr-only">
                      Life-Time role for {w.name}
                    </label>
                    <select
                      id={`${formId}-role-${w.id}`}
                      disabled={isPending}
                      value={w.role ?? ""}
                      onChange={(e) => {
                        const next = (e.target.value ||
                          null) as LifetimeWalletRoleValue | null;
                        runAction(() =>
                          setWalletLifetimeRoleAction({
                            walletId: w.id,
                            role: next,
                          })
                        );
                      }}
                      className={`${INPUT_SM_CLASS} text-xs`}
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          className={OPTION_CLASS}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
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

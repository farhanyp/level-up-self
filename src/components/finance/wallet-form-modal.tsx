"use client";

import { useId, useState, useTransition } from "react";
import type { WalletDTO } from "@/lib/cached-queries";
import { WALLET_TYPES, type WalletTypeValue } from "@/lib/finance-schemas";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahToNumber,
} from "@/lib/formatters";
import { createWalletAction, updateWalletAction } from "@/actions/finance-actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export const WALLET_TYPE_LABELS: Record<WalletTypeValue, string> = {
  CASH: "Cash",
  BANK: "Bank",
  E_WALLET: "E-Wallet",
  BUDGET_ENVELOPE: "Envelope",
  SAVINGS: "Savings",
};

export function WalletFormModal({
  initialWallet,
  onClose,
}: {
  initialWallet?: WalletDTO | null;
  onClose: () => void;
}) {
  const formId = useId();
  const [name, setName] = useState(initialWallet?.name ?? "");
  const [type, setType] = useState<WalletTypeValue>(
    initialWallet?.type ?? "BUDGET_ENVELOPE"
  );
  const [initialBalance, setInitialBalance] = useState(
    initialWallet ? formatRupiahInput(initialWallet.initialBalance) : "0"
  );
  const [minBalance, setMinBalance] = useState(
    initialWallet ? formatRupiahInput(initialWallet.minBalance) : "0"
  );
  const [monthlyTarget, setMonthlyTarget] = useState(
    initialWallet?.monthlyTarget != null
      ? formatRupiahInput(initialWallet.monthlyTarget)
      : ""
  );
  const [description, setDescription] = useState(
    initialWallet?.description ?? ""
  );
  const [isLocked, setIsLocked] = useState(initialWallet?.isLocked ?? false);
  const [includeInTotal, setIncludeInTotal] = useState(
    initialWallet?.includeInTotal ?? true
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const parsedInitial = parseRupiahToNumber(initialBalance);
  const parsedMin = parseRupiahToNumber(minBalance);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      type,
      description: description.trim() || undefined,
      initialBalance: initialBalance.trim() || "0",
      minBalance: minBalance.trim() || "0",
      monthlyTarget: monthlyTarget.trim() || null,
      isLocked,
      includeInTotal,
    };

    startTransition(async () => {
      try {
        if (initialWallet) {
          await updateWalletAction({ id: initialWallet.id, ...payload });
        } else {
          await createWalletAction(payload);
        }
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save wallet.");
      }
    });
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]";

  return (
    <Modal
      title={initialWallet ? "Edit wallet" : "New wallet"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p
            role="alert"
            aria-live="polite"
            className="rounded-lg bg-[var(--pill-negative-bg)] px-3 py-2 text-xs text-[var(--pill-negative-ink)]"
          >
            {error}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label
              htmlFor={`${formId}-name`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Wallet name
            </label>
            <input
              id={`${formId}-name`}
              name="name"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dompet Listrik"
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor={`${formId}-type`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Type
            </label>
            <select
              id={`${formId}-type`}
              name="type"
              value={type}
              onChange={(e) => setType(e.target.value as WalletTypeValue)}
              className={inputClass}
            >
              {WALLET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {WALLET_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor={`${formId}-initial`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Initial balance (Rp)
            </label>
            <input
              id={`${formId}-initial`}
              name="initialBalance"
              type="text"
              inputMode="numeric"
              value={initialBalance}
              onChange={(e) =>
                setInitialBalance(formatRupiahInput(e.target.value))
              }
              placeholder="0"
              aria-describedby={`${formId}-initial-preview`}
              className={`num ${inputClass}`}
            />
            <span
              id={`${formId}-initial-preview`}
              className="num mt-1 block text-xs text-[var(--faint)]"
            >
              {formatRupiah(parsedInitial)} · 0 allowed, add via Income
            </span>
          </div>
          <div>
            <label
              htmlFor={`${formId}-min`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Minimum balance (Rp)
            </label>
            <input
              id={`${formId}-min`}
              name="minBalance"
              type="text"
              inputMode="numeric"
              value={minBalance}
              onChange={(e) => setMinBalance(formatRupiahInput(e.target.value))}
              placeholder="0"
              aria-describedby={`${formId}-min-hint`}
              className={`num ${inputClass}`}
            />
            <span
              id={`${formId}-min-hint`}
              className="num mt-1 block text-xs text-[var(--faint)]"
            >
              Hold {formatRupiah(parsedMin)}
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-target`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Monthly spending target (optional, Rp)
          </label>
          <input
            id={`${formId}-target`}
            name="monthlyTarget"
            type="text"
            inputMode="numeric"
            value={monthlyTarget}
            onChange={(e) =>
              setMonthlyTarget(formatRupiahInput(e.target.value))
            }
            placeholder="e.g. 500.000"
            className={`num ${inputClass}`}
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-desc`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Description (optional)
          </label>
          <input
            id={`${formId}-desc`}
            name="description"
            maxLength={200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Token PLN & tagihan air"
            className={inputClass}
          />
        </div>

        <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-3 text-xs text-[var(--muted)]">
          <div className="flex items-start gap-2.5">
            <input
              id={`${formId}-locked`}
              name="isLocked"
              type="checkbox"
              checked={isLocked}
              onChange={(e) => setIsLocked(e.target.checked)}
              className="mt-0.5 accent-[var(--accent)]"
            />
            <label htmlFor={`${formId}-locked`} className="cursor-pointer">
              <strong className="font-medium text-[var(--text)]">
                Lock wallet (block outflows)
              </strong>
              <span className="mt-0.5 block">
                Prevents expenses and outgoing transfers while still allowing
                deposits and incoming transfers.
              </span>
            </label>
          </div>

          <div className="flex items-start gap-2.5 border-t border-[var(--rule)] pt-2">
            <input
              id={`${formId}-include`}
              name="includeInTotal"
              type="checkbox"
              checked={includeInTotal}
              onChange={(e) => setIncludeInTotal(e.target.checked)}
              className="mt-0.5 accent-[var(--accent)]"
            />
            <label htmlFor={`${formId}-include`} className="cursor-pointer">
              <strong className="font-medium text-[var(--text)]">
                Include in total balance
              </strong>
              <span className="mt-0.5 block">
                Uncheck for separated savings or entrusted funds.
              </span>
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {initialWallet ? "Save changes" : "Create wallet"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

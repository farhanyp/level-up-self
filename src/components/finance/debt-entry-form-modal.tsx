"use client";

import { useId, useState, useTransition } from "react";
import type { DebtPartyDTO } from "@/lib/cached-queries";
import type { DebtEntryKindValue } from "@/lib/finance-schemas";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahToNumber,
} from "@/lib/formatters";
import { createDebtEntryAction } from "@/actions/finance-actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function DebtEntryFormModal({
  party,
  activeDate,
  onClose,
}: {
  party: DebtPartyDTO;
  activeDate: string;
  onClose: () => void;
}) {
  const formId = useId();
  const [kind, setKind] = useState<DebtEntryKindValue>(
    party.netBalance > 0 ? "REPAY" : "ADD"
  );
  const [amountRaw, setAmountRaw] = useState(
    party.netBalance > 0 ? formatRupiahInput(party.netBalance) : ""
  );
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [entryDate, setEntryDate] = useState(activeDate);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const amount = parseRupiahToNumber(amountRaw);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (amount < 1) {
      setError("Amount must be at least Rp 1.");
      return;
    }
    if (!title.trim()) {
      setError("Description is required.");
      return;
    }

    startTransition(async () => {
      try {
        await createDebtEntryAction({
          partyId: party.id,
          kind,
          amount: amountRaw,
          title: title.trim(),
          note: note.trim() || undefined,
          activeDate: entryDate,
        });
        onClose();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to save debt entry."
        );
      }
    });
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]";

  return (
    <Modal title={`Record debt entry · ${party.name}`} onClose={onClose}>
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

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-[var(--text)]">
            Entry type
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: "ADD", label: "Add to my debt (+)" },
                { value: "REPAY", label: "Pay off debt (-)" },
              ] as const
            ).map((opt) => (
              <label
                key={opt.value}
                htmlFor={`${formId}-kind-${opt.value}`}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                  kind === opt.value
                    ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                    : "border-[var(--control)] bg-[var(--ground)] text-[var(--muted)]"
                }`}
              >
                <input
                  id={`${formId}-kind-${opt.value}`}
                  type="radio"
                  name="kind"
                  value={opt.value}
                  checked={kind === opt.value}
                  onChange={() => setKind(opt.value)}
                  className="accent-[var(--text)]"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-[var(--muted)]">
            Manual entries only update what you owe {party.name}. To update a
            wallet balance at the same time, record a transaction instead.
          </p>
        </fieldset>

        <div>
          <label
            htmlFor={`${formId}-amount`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Amount
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
            >
              Rp
            </span>
            <input
              id={`${formId}-amount`}
              name="amount"
              type="text"
              inputMode="numeric"
              required
              value={amountRaw}
              onChange={(e) => {
                setAmountRaw(formatRupiahInput(e.target.value));
                if (error) setError(null);
              }}
              placeholder="50.000"
              aria-describedby={`${formId}-amount-preview`}
              className={`num ${inputClass} pl-9`}
            />
          </div>
          <span
            id={`${formId}-amount-preview`}
            className="num mt-1 block text-xs text-[var(--muted)]"
          >
            {formatRupiah(amount)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label
              htmlFor={`${formId}-title`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Description
            </label>
            <input
              id={`${formId}-title`}
              name="title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder={
                kind === "ADD"
                  ? "e.g. Pakai uang / ditalangin dulu"
                  : "e.g. Bayar hutang / cicilan"
              }
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor={`${formId}-date`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Date
            </label>
            <input
              id={`${formId}-date`}
              name="activeDate"
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className={`num ${inputClass}`}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-note`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Note (optional)
          </label>
          <input
            id={`${formId}-note`}
            name="note"
            type="text"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Additional details"
            className={inputClass}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            Save entry
          </Button>
        </div>
      </form>
    </Modal>
  );
}

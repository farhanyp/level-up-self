"use client";

import { useId, useState, useTransition } from "react";
import type { SurvivalItemDTO } from "@/lib/cached-queries";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahToNumber,
} from "@/lib/formatters";
import {
  createSurvivalItemAction,
  updateSurvivalItemAction,
} from "@/actions/lifetime-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import {
  INPUT_CLASS,
  OPTION_CLASS,
  RupiahInput,
} from "@/components/ui/form-controls";
import { Modal } from "@/components/ui/modal";

export function SurvivalItemFormModal({
  initialItem,
  expenseCategories,
  onClose,
}: {
  initialItem?: SurvivalItemDTO | null;
  expenseCategories: { id: string; name: string; isEssential: boolean }[];
  onClose: () => void;
}) {
  const formId = useId();
  const [name, setName] = useState(initialItem?.name ?? "");
  const [amountRaw, setAmountRaw] = useState(
    initialItem ? formatRupiahInput(initialItem.monthlyAmount) : ""
  );
  const [categoryId, setCategoryId] = useState(initialItem?.categoryId ?? "");
  const [note, setNote] = useState(initialItem?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const parsedAmount = parseRupiahToNumber(amountRaw);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    if (parsedAmount < 1) {
      setError("Monthly amount must be at least Rp 1.");
      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          name: name.trim(),
          monthlyAmount: amountRaw,
          categoryId: categoryId || null,
          note: note.trim() || undefined,
        };
        if (initialItem) {
          await updateSurvivalItemAction({ id: initialItem.id, ...payload });
        } else {
          await createSurvivalItemAction(payload);
        }
        onClose();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to save monthly need."
        );
      }
    });
  };

  return (
    <Modal
      title={initialItem ? "Edit monthly need" : "Add monthly need"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner compact>{error}</AlertBanner>}

        <div>
          <label
            htmlFor={`${formId}-name`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Need name
          </label>
          <input
            id={`${formId}-name`}
            name="name"
            type="text"
            required
            maxLength={60}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Listrik, Kos, Makan pokok"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-amount`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Monthly estimate (Rp)
          </label>
          <RupiahInput
            id={`${formId}-amount`}
            name="monthlyAmount"
            required
            value={amountRaw}
            onValueChange={(next) => {
              setAmountRaw(next);
              if (error) setError(null);
            }}
            placeholder="150.000"
            aria-describedby={`${formId}-amount-preview`}
          />
          <span
            id={`${formId}-amount-preview`}
            className="num mt-1 block text-xs text-[var(--muted)]"
          >
            {formatRupiah(parsedAmount)} / month (
            {formatRupiah(Math.round(parsedAmount / 30))} / day)
          </span>
        </div>

        <div>
          <label
            htmlFor={`${formId}-category`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Link to expense category (optional)
          </label>
          <select
            id={`${formId}-category`}
            name="categoryId"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-describedby={`${formId}-category-hint`}
            className={INPUT_CLASS}
          >
            <option value="" className={OPTION_CLASS}>
              None (mark paid manually)
            </option>
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id} className={OPTION_CLASS}>
                {c.name}
                {c.isEssential ? " (Essential)" : ""}
              </option>
            ))}
          </select>
          <span
            id={`${formId}-category-hint`}
            className="mt-1 block text-xs text-[var(--muted)]"
          >
            When linked, expenses recorded under this category automatically
            count as paid for the month.
          </span>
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
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Token PLN 1300VA"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {initialItem ? "Save changes" : "Add need"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

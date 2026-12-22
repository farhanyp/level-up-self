"use client";

import { useId, useState, useTransition } from "react";
import type { FinanceCategoryDTO } from "@/lib/cached-queries";
import type { FinanceCategoryTypeValue } from "@/lib/finance-schemas";
import {
  createFinanceCategoryAction,
  updateFinanceCategoryAction,
} from "@/actions/finance-actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function CategoryFormModal({
  initialCategory,
  defaultType = "EXPENSE",
  onClose,
}: {
  initialCategory?: FinanceCategoryDTO | null;
  defaultType?: FinanceCategoryTypeValue;
  onClose: () => void;
}) {
  const formId = useId();
  const [name, setName] = useState(initialCategory?.name ?? "");
  const [type, setType] = useState<FinanceCategoryTypeValue>(
    initialCategory?.type ?? defaultType
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return;

    startTransition(async () => {
      try {
        if (initialCategory) {
          await updateFinanceCategoryAction({
            id: initialCategory.id,
            name: name.trim(),
            type,
          });
        } else {
          await createFinanceCategoryAction({
            name: name.trim(),
            type,
          });
        }
        onClose();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to save category."
        );
      }
    });
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]";

  return (
    <Modal
      title={initialCategory ? "Edit category" : "New category"}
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

        <div>
          <label
            htmlFor={`${formId}-type`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Category type
          </label>
          <select
            id={`${formId}-type`}
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value as FinanceCategoryTypeValue)}
            className={inputClass}
          >
            <option value="EXPENSE">Expense</option>
            <option value="INCOME">Income</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={`${formId}-name`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Category name
          </label>
          <input
            id={`${formId}-name`}
            name="name"
            required
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              type === "EXPENSE" ? "e.g. Listrik & Tagihan" : "e.g. Gaji"
            }
            className={inputClass}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {initialCategory ? "Save changes" : "Create category"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

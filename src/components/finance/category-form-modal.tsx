"use client";

import { useId, useState, useTransition } from "react";
import type { FinanceCategoryDTO } from "@/lib/cached-queries";
import type { FinanceCategoryTypeValue } from "@/lib/finance-schemas";
import {
  createFinanceCategoryAction,
  updateFinanceCategoryAction,
} from "@/actions/finance-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { INPUT_CLASS } from "@/components/ui/form-controls";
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
          err instanceof Error ? err.message : "Gagal menyimpan kategori."
        );
      }
    });
  };

  return (
    <Modal
      title={initialCategory ? "Ubah kategori" : "Kategori baru"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner compact>{error}</AlertBanner>}

        <div>
          <label
            htmlFor={`${formId}-type`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Jenis kategori
          </label>
          <select
            id={`${formId}-type`}
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value as FinanceCategoryTypeValue)}
            className={INPUT_CLASS}
          >
            <option value="EXPENSE">Pengeluaran</option>
            <option value="INCOME">Pemasukan</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={`${formId}-name`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Nama kategori
          </label>
          <input
            id={`${formId}-name`}
            name="name"
            required
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              type === "EXPENSE" ? "mis. Listrik & Tagihan" : "mis. Gaji"
            }
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={isPending}>
            {initialCategory ? "Simpan" : "Buat kategori"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

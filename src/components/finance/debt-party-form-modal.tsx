"use client";

import { useId, useState, useTransition } from "react";
import type { DebtPartyDTO } from "@/lib/cached-queries";
import {
  createDebtPartyAction,
  updateDebtPartyAction,
} from "@/actions/finance-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { INPUT_CLASS } from "@/components/ui/form-controls";
import { Modal } from "@/components/ui/modal";

export function DebtPartyFormModal({
  initialParty,
  onClose,
}: {
  initialParty?: DebtPartyDTO | null;
  onClose: () => void;
}) {
  const formId = useId();
  const [name, setName] = useState(initialParty?.name ?? "");
  const [note, setNote] = useState(initialParty?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Nama wajib diisi.");
      return;
    }

    startTransition(async () => {
      try {
        if (initialParty) {
          await updateDebtPartyAction({
            id: initialParty.id,
            name: name.trim(),
            note: note.trim() || undefined,
          });
        } else {
          await createDebtPartyAction({
            name: name.trim(),
            note: note.trim() || undefined,
          });
        }
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menyimpan data.");
      }
    });
  };

  return (
    <Modal
      title={initialParty ? "Ubah data orang" : "Tambah orang / pihak"}
      subtitle={
        initialParty
          ? `Catatan terhubung: ${initialParty.entryCount} entri`
          : "Catat pihak untuk melacak pinjaman dan pelunasan."
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner compact>{error}</AlertBanner>}

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor={`${formId}-name`}
              className="text-sm font-medium text-[var(--text)]"
            >
              Nama
            </label>
            <span className="num text-xs text-[var(--faint)]">
              {name.length}/60
            </span>
          </div>
          <input
            id={`${formId}-name`}
            name="name"
            type="text"
            required
            autoFocus
            maxLength={60}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="mis. Budi, Adik, Kantor"
            enterKeyHint="next"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-note`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Catatan <span className="font-normal text-[var(--faint)]">(opsional)</span>
          </label>
          <input
            id={`${formId}-note`}
            name="note"
            type="text"
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="mis. Teman kantor, BCA 123456"
            enterKeyHint="done"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--rule)] pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending
              ? "Menyimpan..."
              : initialParty
                ? "Simpan perubahan"
                : "Tambah orang"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

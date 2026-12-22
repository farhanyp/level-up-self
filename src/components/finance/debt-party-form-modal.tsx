"use client";

import { useId, useState, useTransition } from "react";
import type { DebtPartyDTO } from "@/lib/cached-queries";
import {
  createDebtPartyAction,
  updateDebtPartyAction,
} from "@/actions/finance-actions";
import { Button } from "@/components/ui/button";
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
      setError("Name is required.");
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
        setError(err instanceof Error ? err.message : "Failed to save person.");
      }
    });
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]";

  return (
    <Modal
      title={initialParty ? "Edit person" : "Add person / entity"}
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
            htmlFor={`${formId}-name`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Name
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
            placeholder="e.g. Budi, Adik, Kantor"
            enterKeyHint="next"
            className={inputClass}
          />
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
            placeholder="e.g. Teman kantor, BCA 123456"
            enterKeyHint="done"
            className={inputClass}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {initialParty ? "Save changes" : "Add person"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

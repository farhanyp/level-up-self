"use client";

import { useId, useState, useTransition } from "react";
import type { WalletDTO } from "@/lib/cached-queries";
import {
  WALLET_TYPES,
  WALLET_TYPE_LABELS,
  type WalletTypeValue,
} from "@/lib/finance-schemas";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahToNumber,
} from "@/lib/formatters";
import { createWalletAction, updateWalletAction } from "@/actions/finance-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { INPUT_CLASS, RupiahInput } from "@/components/ui/form-controls";
import { Modal } from "@/components/ui/modal";

export { WALLET_TYPE_LABELS };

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
        setError(err instanceof Error ? err.message : "Gagal menyimpan dompet.");
      }
    });
  };

  return (
    <Modal
      title={initialWallet ? "Ubah dompet" : "Dompet baru"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner compact>{error}</AlertBanner>}

        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label
              htmlFor={`${formId}-name`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Nama dompet
            </label>
            <input
              id={`${formId}-name`}
              name="name"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="mis. Dompet Listrik"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label
              htmlFor={`${formId}-type`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Jenis
            </label>
            <select
              id={`${formId}-type`}
              name="type"
              value={type}
              onChange={(e) => setType(e.target.value as WalletTypeValue)}
              className={INPUT_CLASS}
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
              Saldo awal (Rp)
            </label>
            <RupiahInput
              id={`${formId}-initial`}
              name="initialBalance"
              value={initialBalance}
              onValueChange={setInitialBalance}
              placeholder="0"
              aria-describedby={`${formId}-initial-preview`}
            />
            <span
              id={`${formId}-initial-preview`}
              className="num mt-1 block text-xs text-[var(--faint)]"
            >
              {formatRupiah(parsedInitial)} · boleh 0
            </span>
          </div>
          <div>
            <label
              htmlFor={`${formId}-min`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Saldo minimum (Rp)
            </label>
            <RupiahInput
              id={`${formId}-min`}
              name="minBalance"
              value={minBalance}
              onValueChange={setMinBalance}
              placeholder="0"
              aria-describedby={`${formId}-min-hint`}
            />
            <span
              id={`${formId}-min-hint`}
              className="num mt-1 block text-xs text-[var(--faint)]"
            >
              Tahan {formatRupiah(parsedMin)}
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-target`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Batas belanja bulanan (opsional, Rp)
          </label>
          <RupiahInput
            id={`${formId}-target`}
            name="monthlyTarget"
            value={monthlyTarget}
            onValueChange={setMonthlyTarget}
            placeholder="mis. 500.000"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-desc`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Keterangan (opsional)
          </label>
          <input
            id={`${formId}-desc`}
            name="description"
            maxLength={200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="mis. Token PLN & air"
            className={INPUT_CLASS}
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
                Kunci dompet (tahan dana keluar)
              </strong>
              <span className="mt-0.5 block">
                Mencegah pengeluaran &amp; transfer keluar, tapi tetap bisa terima dana masuk.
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
                Hitung ke total saldo
              </strong>
              <span className="mt-0.5 block">
                Matikan untuk tabungan terpisah atau uang titipan.
              </span>
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={isPending}>
            {initialWallet ? "Simpan" : "Buat dompet"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

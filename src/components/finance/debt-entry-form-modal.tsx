"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { ArrowRight, Info } from "lucide-react";
import type { DebtPartyDTO } from "@/lib/cached-queries";
import type { DebtEntryKindValue } from "@/lib/finance-schemas";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahToNumber,
} from "@/lib/formatters";
import { createDebtEntryAction } from "@/actions/finance-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { INPUT_CLASS, RupiahInput } from "@/components/ui/form-controls";
import { Modal } from "@/components/ui/modal";

const TITLE_SUGGESTIONS: Record<DebtEntryKindValue, string[]> = {
  REPAY: ["Bayar utang", "Cicilan", "Pelunasan"],
  ADD: ["Ditalangin dulu", "Pinjaman tunai", "Patungan"],
};

export function DebtEntryFormModal({
  party,
  initialKind,
  activeDate,
  onClose,
}: {
  party: DebtPartyDTO;
  initialKind?: DebtEntryKindValue;
  activeDate: string;
  onClose: () => void;
}) {
  const formId = useId();
  const defaultKind: DebtEntryKindValue =
    initialKind ?? (party.netBalance > 0 ? "REPAY" : "ADD");

  const [kind, setKind] = useState<DebtEntryKindValue>(defaultKind);
  const [amountRaw, setAmountRaw] = useState(
    defaultKind === "REPAY" && party.netBalance > 0
      ? formatRupiahInput(party.netBalance)
      : ""
  );
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [entryDate, setEntryDate] = useState(activeDate);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const amount = parseRupiahToNumber(amountRaw);
  const projectedBalance =
    kind === "ADD"
      ? party.netBalance + amount
      : party.netBalance - amount;
  const isOverpaying = kind === "REPAY" && amount > 0 && projectedBalance < 0;

  const handleKindChange = (next: DebtEntryKindValue) => {
    setKind(next);
    setError(null);
    if (next === "REPAY" && party.netBalance > 0 && !amountRaw.trim()) {
      setAmountRaw(formatRupiahInput(party.netBalance));
    }
  };

  const applyQuickRatio = (ratio: number, suggestedTitle?: string) => {
    if (party.netBalance <= 0) return;
    const value = Math.max(1, Math.round(party.netBalance * ratio));
    setAmountRaw(formatRupiahInput(value));
    if (suggestedTitle && !title.trim()) {
      setTitle(suggestedTitle);
    }
    if (error) setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (amount < 1) {
      setError("Nominal minimal Rp 1.");
      return;
    }
    if (!title.trim()) {
      setError("Keterangan wajib diisi.");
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
          err instanceof Error ? err.message : "Gagal menyimpan catatan utang."
        );
      }
    });
  };

  const currentStatusText =
    party.netBalance > 0
      ? `Sisa utang ${formatRupiah(party.netBalance)}`
      : party.netBalance < 0
        ? `Lebih bayar ${formatRupiah(Math.abs(party.netBalance))}`
        : "Status saat ini lunas";

  return (
    <Modal
      title={kind === "REPAY" ? "Bayar utang" : "Tambah utang"}
      subtitle={`${party.name} · ${currentStatusText}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner compact>{error}</AlertBanner>}

        {/* Segmented toggle consistent with TransactionFormModal */}
        <div
          role="group"
          aria-label="Jenis catatan utang"
          className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-1"
        >
          {(
            [
              { value: "REPAY", label: "Bayar utang" },
              { value: "ADD", label: "Tambah utang" },
            ] as const
          ).map((opt) => {
            const active = kind === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => handleKindChange(opt.value)}
                className={`h-8 rounded-md border text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Amount + Quick Fill Chips */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`${formId}-amount`}
              className="text-sm font-medium text-[var(--text)]"
            >
              Nominal
            </label>
            {kind === "REPAY" && party.netBalance > 0 && (
              <div className="flex items-center gap-1">
                {[
                  { label: "25%", ratio: 0.25 },
                  { label: "50%", ratio: 0.5 },
                  { label: "Lunas", ratio: 1, title: "Pelunasan utang" },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyQuickRatio(preset.ratio, preset.title)}
                    className="rounded-md bg-[var(--raised)] px-2 py-0.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <RupiahInput
            id={`${formId}-amount`}
            name="amount"
            required
            autoFocus
            value={amountRaw}
            onValueChange={(next) => {
              setAmountRaw(next);
              if (error) setError(null);
            }}
            placeholder="50.000"
            aria-describedby={`${formId}-balance-preview`}
          />

          {/* Live balance projection */}
          <div
            id={`${formId}-balance-preview`}
            className="num flex items-center justify-between rounded-lg bg-[var(--ground)] px-3 py-2 text-xs"
          >
            <span className="text-[var(--muted)]">
              {amount > 0 ? "Saldo setelah disimpan" : "Saldo saat ini"}
            </span>
            <span
              className={`font-medium ${
                projectedBalance > 0
                  ? "text-[var(--warning)]"
                  : projectedBalance < 0
                    ? "text-[var(--positive)]"
                    : "text-[var(--positive)]"
              }`}
            >
              {amount > 0 ? (
                <>
                  {formatRupiah(Math.abs(party.netBalance))}
                  <span className="mx-1.5 text-[var(--faint)]">→</span>
                  {projectedBalance === 0
                    ? "Lunas"
                    : projectedBalance < 0
                      ? `Lebih ${formatRupiah(Math.abs(projectedBalance))}`
                      : formatRupiah(projectedBalance)}
                </>
              ) : party.netBalance === 0 ? (
                "Lunas"
              ) : (
                formatRupiah(Math.abs(party.netBalance))
              )}
            </span>
          </div>

          {isOverpaying && (
            <p className="text-xs text-[var(--positive)]">
              Pembayaran melebihi sisa utang dan akan tercatat sebagai lebih bayar.
            </p>
          )}
        </div>

        {/* Title + Date */}
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor={`${formId}-title`}
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Keterangan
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
                    ? "mis. Ditalangin dulu"
                    : "mis. Bayar utang / cicilan"
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor={`${formId}-date`}
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Tanggal
              </label>
              <input
                id={`${formId}-date`}
                name="activeDate"
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className={`num ${INPUT_CLASS}`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {TITLE_SUGGESTIONS[kind].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setTitle(chip);
                  if (error) setError(null);
                }}
                className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
                  title === chip
                    ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--ground)] text-[var(--faint)] hover:text-[var(--muted)]"
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-note`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Catatan{" "}
            <span className="font-normal text-[var(--faint)]">(opsional)</span>
          </label>
          <input
            id={`${formId}-note`}
            name="note"
            type="text"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Detail tambahan"
            className={INPUT_CLASS}
          />
        </div>

        {/* Non-blocking wallet sync hint */}
        <div className="flex items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--ground)] px-3 py-2.5 text-xs text-[var(--muted)]">
          <Info
            aria-hidden="true"
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--faint)]"
          />
          <p className="leading-relaxed">
            Catatan ini tidak mengubah saldo dompet. Ingin sekalian memotong dompet?{" "}
            <Link
              href="/finance/transactions"
              onClick={onClose}
              className="inline-flex items-center gap-0.5 font-medium text-[var(--text)] underline underline-offset-2"
            >
              Catat di Transaksi
              <ArrowRight aria-hidden="true" className="h-3 w-3" />
            </Link>
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--rule)] pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending
              ? "Menyimpan..."
              : kind === "REPAY"
                ? "Simpan pembayaran"
                : "Tambah utang"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

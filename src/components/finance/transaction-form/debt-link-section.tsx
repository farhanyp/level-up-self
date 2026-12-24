"use client";

import type {
  DebtPartyOptionDTO,
  TransactionDebtDTO,
} from "@/lib/cached-queries";
import {
  DEBT_ENTRY_KINDS,
  type DebtEntryKindValue,
} from "@/lib/finance-schemas";
import { formatRupiah } from "@/lib/formatters";
import {
  INPUT_CLASS,
  OPTION_CLASS,
  RupiahInput,
} from "@/components/ui/form-controls";

export function DebtLinkSection({
  formId,
  debtParties,
  initialDebtEntry,
  debtPartyChoice,
  onDebtPartyChoiceChange,
  debtKind,
  onDebtKindChange,
  newDebtPartyName,
  onNewDebtPartyNameChange,
  debtAmountRaw,
  onDebtAmountRawChange,
  amountRaw,
  selectedDebtPartyName,
  effectiveDebtAmount,
  onClearError,
}: {
  formId: string;
  debtParties: DebtPartyOptionDTO[];
  initialDebtEntry?: TransactionDebtDTO | null;
  debtPartyChoice: string;
  onDebtPartyChoiceChange: (value: string) => void;
  debtKind: DebtEntryKindValue;
  onDebtKindChange: (value: DebtEntryKindValue) => void;
  newDebtPartyName: string;
  onNewDebtPartyNameChange: (value: string) => void;
  debtAmountRaw: string;
  onDebtAmountRawChange: (value: string) => void;
  amountRaw: string;
  selectedDebtPartyName: string;
  effectiveDebtAmount: number;
  onClearError: () => void;
}) {
  const isCreatingDebtParty = debtPartyChoice === "__new__";

  return (
    <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3">
      <div>
        <label
          htmlFor={`${formId}-debt-party`}
          className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
        >
          Hubungkan ke orang / utang (opsional)
        </label>
        <select
          id={`${formId}-debt-party`}
          name="debtPartyId"
          value={debtPartyChoice}
          onChange={(e) => {
            onDebtPartyChoiceChange(e.target.value);
            if (!e.target.value) {
              onNewDebtPartyNameChange("");
              onDebtAmountRawChange("");
            }
            onClearError();
          }}
          className={INPUT_CLASS}
        >
          <option value="" className={OPTION_CLASS}>
            Tidak ada (pakai dompet saya)
          </option>
          {debtParties.map((p) => (
            <option key={p.id} value={p.id} className={OPTION_CLASS}>
              {p.name}
            </option>
          ))}
          {initialDebtEntry &&
            !debtParties.some((p) => p.id === initialDebtEntry.partyId) && (
              <option value={initialDebtEntry.partyId} className={OPTION_CLASS}>
                {initialDebtEntry.partyName}
              </option>
            )}
          <option value="__new__" className={OPTION_CLASS}>
            + Tambah orang baru...
          </option>
        </select>
      </div>

      {debtPartyChoice !== "" && (
        <div className="space-y-2.5">
          <fieldset className="space-y-1.5">
            <legend className="text-xs font-medium text-[var(--muted)]">
              Dampak ke utang
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {DEBT_ENTRY_KINDS.map((k) => (
                <label
                  key={k}
                  htmlFor={`${formId}-debt-kind-${k}`}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                    debtKind === k
                      ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                      : "border-[var(--control)] bg-[var(--surface)] text-[var(--muted)]"
                  }`}
                >
                  <input
                    id={`${formId}-debt-kind-${k}`}
                    type="radio"
                    name="debtKind"
                    value={k}
                    checked={debtKind === k}
                    onChange={() => onDebtKindChange(k)}
                    className="accent-[var(--text)]"
                  />
                  <span>
                    {k === "ADD" ? "Tambah utang (+)" : "Bayar utang (-)"}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div
            className={
              isCreatingDebtParty
                ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                : ""
            }
          >
            {isCreatingDebtParty && (
              <div>
                <label
                  htmlFor={`${formId}-debt-new`}
                  className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                >
                  Nama orang / pihak
                </label>
                <input
                  id={`${formId}-debt-new`}
                  name="newDebtPartyName"
                  type="text"
                  required
                  maxLength={60}
                  value={newDebtPartyName}
                  onChange={(e) => {
                    onNewDebtPartyNameChange(e.target.value);
                    onClearError();
                  }}
                  placeholder="cth. Budi"
                  className={INPUT_CLASS}
                />
              </div>
            )}
            <div>
              <label
                htmlFor={`${formId}-debt-amount`}
                className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
              >
                Nominal utang (kosong = seluruhnya)
              </label>
              <RupiahInput
                id={`${formId}-debt-amount`}
                name="debtAmount"
                value={debtAmountRaw}
                onValueChange={onDebtAmountRawChange}
                placeholder={amountRaw || "0"}
                aria-describedby={`${formId}-debt-preview`}
              />
            </div>
          </div>

          <p
            id={`${formId}-debt-preview`}
            className="num text-xs text-[var(--muted)]"
          >
            {selectedDebtPartyName
              ? debtKind === "REPAY"
                ? `Mengurangi utang ke ${selectedDebtPartyName} sebesar ${formatRupiah(effectiveDebtAmount)}.`
                : `Menambah utang ke ${selectedDebtPartyName} sebesar ${formatRupiah(effectiveDebtAmount)}.`
              : "Isi nama untuk menghubungkan transaksi ini."}
          </p>
        </div>
      )}
    </div>
  );
}

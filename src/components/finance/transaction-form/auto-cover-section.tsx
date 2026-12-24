"use client";

import type { WalletDTO } from "@/lib/cached-queries";
import { formatRupiah } from "@/lib/formatters";
import {
  INPUT_CLASS,
  OPTION_CLASS,
  RupiahInput,
} from "@/components/ui/form-controls";

export function AutoCoverSection({
  formId,
  sourceWallet,
  effectiveCurrentBalance,
  shortfall,
  coverEnabled,
  onCoverEnabledChange,
  coverCandidates,
  unlockedCoverCount,
  resolvedCoverWalletId,
  onCoverWalletIdChange,
  getCoverBaseAvailable,
  coverWallet,
  coverBaseAvailable,
  coverHasEnough,
  coverFeeRaw,
  onCoverFeeRawChange,
  coverFeeAmount,
  title,
}: {
  formId: string;
  sourceWallet: WalletDTO;
  effectiveCurrentBalance: number;
  shortfall: number;
  coverEnabled: boolean;
  onCoverEnabledChange: (enabled: boolean) => void;
  coverCandidates: WalletDTO[];
  unlockedCoverCount: number;
  resolvedCoverWalletId: string;
  onCoverWalletIdChange: (id: string) => void;
  getCoverBaseAvailable: (wallet: WalletDTO) => number;
  coverWallet: WalletDTO | undefined;
  coverBaseAvailable: number;
  coverHasEnough: boolean;
  coverFeeRaw: string;
  onCoverFeeRawChange: (formatted: string) => void;
  coverFeeAmount: number;
  title: string;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-[var(--control)] bg-[var(--ground)] p-3">
      <label
        htmlFor={`${formId}-cover-toggle`}
        className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--text)]"
      >
        <input
          id={`${formId}-cover-toggle`}
          type="checkbox"
          checked={coverEnabled}
          onChange={(e) => onCoverEnabledChange(e.target.checked)}
          aria-describedby={`${formId}-cover-desc`}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border border-[var(--control)] bg-[var(--surface)] accent-[var(--text)]"
        />
        <span>
          <span className="font-medium">
            Tutup kekurangan dari dompet lain
          </span>
          <span
            id={`${formId}-cover-desc`}
            className="num mt-0.5 block text-xs text-[var(--muted)]"
          >
            Kurang: {formatRupiah(shortfall)}
            {effectiveCurrentBalance < sourceWallet.minBalance
              ? ` (termasuk batas minimum ${formatRupiah(sourceWallet.minBalance)})`
              : ""}
          </span>
        </span>
      </label>

      {coverEnabled &&
        (unlockedCoverCount === 0 ? (
          <p className="text-xs text-[var(--warning)]">
            Tidak ada dompet lain yang tidak dikunci untuk menutup biaya ini.
          </p>
        ) : (
          <div className="space-y-2.5 border-t border-[var(--border)] pt-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor={`${formId}-cover-wallet`}
                  className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                >
                  Ambil dari dompet
                </label>
                <select
                  id={`${formId}-cover-wallet`}
                  name="coverFromWalletId"
                  value={resolvedCoverWalletId}
                  onChange={(e) => onCoverWalletIdChange(e.target.value)}
                  aria-describedby={`${formId}-cover-bal`}
                  className={INPUT_CLASS}
                >
                  {coverCandidates.map((w) => {
                    const avail = getCoverBaseAvailable(w);
                    const disabledOpt = w.isLocked || avail < shortfall;
                    return (
                      <option
                        key={w.id}
                        value={w.id}
                        disabled={disabledOpt}
                        className={
                          disabledOpt
                            ? "bg-[var(--surface)] text-[var(--faint)]"
                            : OPTION_CLASS
                        }
                      >
                        {w.name} — Tersedia {formatRupiah(Math.max(0, avail))}
                        {w.isLocked ? " (Terkunci)" : ""}
                      </option>
                    );
                  })}
                </select>
                {coverWallet && (
                  <span
                    id={`${formId}-cover-bal`}
                    className={`num mt-1 block text-xs ${
                      coverHasEnough
                        ? "text-[var(--muted)]"
                        : "text-[var(--negative)]"
                    }`}
                  >
                    Tersedia: {formatRupiah(Math.max(0, coverBaseAvailable))}
                  </span>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${formId}-cover-fee`}
                  className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                >
                  Biaya transfer
                </label>
                <RupiahInput
                  id={`${formId}-cover-fee`}
                  name="coverFeeAmount"
                  value={coverFeeRaw}
                  onValueChange={onCoverFeeRawChange}
                  placeholder="0"
                />
              </div>
            </div>

            {coverWallet && (
              <p className="num text-xs text-[var(--muted)]">
                Otomatis pindah{" "}
                <span className="font-medium text-[var(--text)]">
                  {formatRupiah(shortfall)}
                </span>
                {coverFeeAmount > 0
                  ? ` (+ biaya ${formatRupiah(coverFeeAmount)})`
                  : ""}{" "}
                dari{" "}
                <span className="text-[var(--text)]">{coverWallet.name}</span> ke{" "}
                <span className="text-[var(--text)]">{sourceWallet.name}</span>,
                lalu catat{" "}
                <span className="text-[var(--text)]">
                  {title.trim() || "pengeluaran ini"}
                </span>
                .
              </p>
            )}
          </div>
        ))}
    </div>
  );
}

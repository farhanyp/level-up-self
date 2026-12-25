"use client";

import { Delete } from "lucide-react";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/**
 * Touch-friendly on-screen numeric keypad (>= 48px targets) with optional
 * minus toggle (for negative numbers) and fraction bar + submit controls.
 */
export function MathNumpad({
  disabled,
  showMinus = false,
  fractionMode = false,
  canSubmit = false,
  onDigit,
  onBackspace,
  onClear,
  onToggleMinus,
  onSwitchFractionPart,
  onSubmit,
}: {
  disabled?: boolean;
  showMinus?: boolean;
  fractionMode?: boolean;
  canSubmit?: boolean;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onToggleMinus?: () => void;
  onSwitchFractionPart?: () => void;
  onSubmit?: () => void;
}) {
  return (
    <div
      role="group"
      aria-label="Papan angka"
      className="mx-auto w-full max-w-xs space-y-2 select-none"
    >
      <div className="grid grid-cols-3 gap-2">
        {DIGITS.map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => onDigit(d)}
            className="num flex min-h-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--ground)] text-xl font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)] active:bg-[var(--control)] disabled:opacity-40"
          >
            {d}
          </button>
        ))}

        {fractionMode ? (
          <button
            type="button"
            disabled={disabled}
            onClick={onSwitchFractionPart}
            aria-label="Pindah pembilang dan penyebut"
            className="flex min-h-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--ground)] text-lg font-medium text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)] disabled:opacity-40"
          >
            /
          </button>
        ) : showMinus ? (
          <button
            type="button"
            disabled={disabled}
            onClick={onToggleMinus}
            aria-label="Ubah tanda positif atau negatif"
            className="flex min-h-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--ground)] text-lg font-medium text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)] disabled:opacity-40"
          >
            ±
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={onClear}
            className="flex min-h-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--ground)] text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)] disabled:opacity-40"
          >
            Reset
          </button>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={() => onDigit("0")}
          className="num flex min-h-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--ground)] text-xl font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)] active:bg-[var(--control)] disabled:opacity-40"
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={onBackspace}
          aria-label="Hapus digit terakhir"
          className="flex min-h-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--ground)] text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)] active:bg-[var(--control)] disabled:opacity-40"
        >
          <Delete aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>

      {fractionMode && (
        <button
          type="button"
          disabled={disabled || !canSubmit}
          onClick={onSubmit}
          className="flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--primary-bg)] text-sm font-medium text-[var(--primary-ink)] transition-colors hover:bg-[#e6e6e6] disabled:bg-[var(--raised)] disabled:text-[var(--muted)]"
        >
          Cek jawaban
        </button>
      )}
    </div>
  );
}

"use client";

import { Delete } from "lucide-react";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/**
 * Touch-friendly on-screen numeric keypad (>= 48px targets) so mobile users
 * can drill without the system keyboard covering the question or shifting layout.
 */
export function MathNumpad({
  disabled,
  onDigit,
  onBackspace,
  onClear,
}: {
  disabled?: boolean;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
}) {
  return (
    <div
      role="group"
      aria-label="Papan angka"
      className="mx-auto grid w-full max-w-xs grid-cols-3 gap-2 select-none"
    >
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
      <button
        type="button"
        disabled={disabled}
        onClick={onClear}
        className="flex min-h-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--ground)] text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)] active:bg-[var(--control)] disabled:opacity-40"
      >
        Reset
      </button>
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
  );
}

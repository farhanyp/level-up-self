"use client";

import type { InputHTMLAttributes } from "react";
import { formatRupiahInput } from "@/lib/formatters";

export const INPUT_CLASS =
  "h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]";

export const INPUT_SM_CLASS =
  "h-9 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-2.5 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]";

export const OPTION_CLASS = "bg-[var(--surface)] text-[var(--text)]";

export function RupiahInput({
  value,
  onValueChange,
  className = "",
  ...props
}: Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "inputMode" | "value" | "onChange"
> & {
  value: string;
  onValueChange: (formatted: string) => void;
}) {
  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
      >
        Rp
      </span>
      <input
        {...props}
        type="text"
        inputMode="numeric"
        value={value}
        onChange={(e) => onValueChange(formatRupiahInput(e.target.value))}
        className={`num ${INPUT_CLASS} pl-9 ${className}`}
      />
    </div>
  );
}

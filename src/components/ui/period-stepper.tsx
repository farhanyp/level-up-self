"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export function PeriodStepper({
  label,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
}: {
  label: string;
  prevLabel: string;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-1 py-0.5">
      <button
        type="button"
        onClick={onPrev}
        aria-label={prevLabel}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="num px-2 text-xs font-medium text-[var(--text)]">
        {label}
      </span>
      <button
        type="button"
        onClick={onNext}
        aria-label={nextLabel}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import {
  formatMathExpression,
  formatSecondsShort,
  type MathAttemptRecord,
} from "@/lib/math-engine";
import { StatusPill } from "@/components/ui/status-pill";

type AttemptFilter = "ALL" | "WRONG" | "SLOW";

export function MathAttemptList({
  attempts,
}: {
  attempts: MathAttemptRecord[];
}) {
  const [filter, setFilter] = useState<AttemptFilter>("ALL");

  const wrongCount = useMemo(
    () => attempts.filter((a) => !a.isCorrect).length,
    [attempts]
  );

  const displayed = useMemo(() => {
    if (filter === "WRONG") {
      return attempts.filter((a) => !a.isCorrect);
    }
    if (filter === "SLOW") {
      return [...attempts].sort((a, b) => b.responseMs - a.responseMs);
    }
    return attempts;
  }, [attempts, filter]);

  if (attempts.length === 0) {
    return (
      <p className="text-xs text-[var(--faint)]">
        Belum ada catatan soal untuk sesi ini.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Filter rincian soal"
        className="flex flex-wrap items-center gap-1.5"
      >
        {(
          [
            { key: "ALL", label: `Semua (${attempts.length})` },
            { key: "WRONG", label: `Salah (${wrongCount})` },
            { key: "SLOW", label: "Terlambat" },
          ] as const
        ).map((opt) => {
          const active = filter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(opt.key)}
              className={`inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-colors ${
                active
                  ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {displayed.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--control)] px-4 py-3 text-center text-xs text-[var(--muted)]">
          Semua jawaban benar pada sesi ini.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--rule)] rounded-xl border border-[var(--border)] bg-[var(--ground)] px-3.5">
          {displayed.map((a, idx) => (
            <li
              key={`${a.operation}-${a.leftOperand}-${a.rightOperand}-${idx}`}
              className="flex items-center justify-between gap-3 py-2.5 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {a.isCorrect ? (
                  <Check
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[var(--positive)]"
                  />
                ) : (
                  <X
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[var(--negative)]"
                  />
                )}
                <div className="min-w-0">
                  <div className="num font-medium text-[var(--text)]">
                    {formatMathExpression(
                      a.operation,
                      a.leftOperand,
                      a.rightOperand
                    )}{" "}
                    <span className="text-[var(--faint)]">=</span>{" "}
                    <span
                      className={
                        a.isCorrect
                          ? "text-[var(--positive)]"
                          : "text-[var(--text)]"
                      }
                    >
                      {a.correctAnswer}
                    </span>
                  </div>
                  {!a.isCorrect && (
                    <p className="num text-xs text-[var(--negative)]">
                      Jawaban kamu: {a.userAnswer}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="num text-xs text-[var(--muted)]">
                  {formatSecondsShort(a.responseMs)}
                </span>
                <StatusPill tone={a.isCorrect ? "positive" : "negative"}>
                  {a.isCorrect ? "Benar" : "Salah"}
                </StatusPill>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

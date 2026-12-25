"use client";

import { useMemo, useState } from "react";
import { ArrowDownWideNarrow, Check, ListOrdered, X } from "lucide-react";
import {
  formatSecondsShort,
  type MathAttemptRecord,
} from "@/lib/math-engine";
import { StatusPill } from "@/components/ui/status-pill";
import { MathAnswer, MathPrompt } from "./math-fraction";

type AttemptFilter = "ALL" | "WRONG";
type AttemptSort = "SLOWEST" | "ORDER";

export function MathAttemptList({
  attempts,
}: {
  attempts: MathAttemptRecord[];
}) {
  const [filter, setFilter] = useState<AttemptFilter>("ALL");
  const [sortBy, setSortBy] = useState<AttemptSort>("SLOWEST");

  const { wrongCount, slowThresholdMs } = useMemo(() => {
    const wrong = attempts.filter((a) => !a.isCorrect).length;
    const avg =
      attempts.length > 0
        ? attempts.reduce((sum, a) => sum + a.responseMs, 0) / attempts.length
        : 0;
    return {
      wrongCount: wrong,
      slowThresholdMs: attempts.length >= 3 ? avg * 1.4 : Number.POSITIVE_INFINITY,
    };
  }, [attempts]);

  const displayed = useMemo(() => {
    const indexed = attempts.map((attempt, idx) => ({ attempt, idx }));
    const filtered =
      filter === "WRONG"
        ? indexed.filter((item) => !item.attempt.isCorrect)
        : indexed;
    if (sortBy === "SLOWEST") {
      return [...filtered].sort(
        (a, b) => b.attempt.responseMs - a.attempt.responseMs || a.idx - b.idx
      );
    }
    return filtered;
  }, [attempts, filter, sortBy]);

  if (attempts.length === 0) {
    return (
      <p className="text-xs text-[var(--faint)]">
        Belum ada catatan soal untuk sesi ini.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Filter rincian soal"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { key: "ALL", label: `Semua (${attempts.length})` },
              { key: "WRONG", label: `Salah (${wrongCount})` },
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

        <button
          type="button"
          aria-pressed={sortBy === "SLOWEST"}
          onClick={() =>
            setSortBy((prev) => (prev === "SLOWEST" ? "ORDER" : "SLOWEST"))
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-transparent px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
        >
          {sortBy === "SLOWEST" ? (
            <>
              <ArrowDownWideNarrow aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Terlama dulu</span>
            </>
          ) : (
            <>
              <ListOrdered aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Urutan soal</span>
            </>
          )}
        </button>
      </div>

      {displayed.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--control)] px-4 py-3 text-center text-xs text-[var(--muted)]">
          Semua jawaban benar pada sesi ini.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--rule)] rounded-xl border border-[var(--border)] bg-[var(--ground)] px-3.5">
          {displayed.map(({ attempt: a, idx }) => {
            const isSlow = a.responseMs > slowThresholdMs;
            const suffix = a.operation === "CONVERSION" ? "%" : undefined;
            return (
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
                    <div className="flex flex-wrap items-center gap-1.5 font-medium text-[var(--text)]">
                      <MathPrompt
                        operation={a.operation}
                        leftOperand={a.leftOperand}
                        rightOperand={a.rightOperand}
                        subOperation={a.subOperation}
                        promptText={a.promptText}
                        leftDen={a.leftDen}
                        rightDen={a.rightDen}
                        size="sm"
                      />
                      <span className="text-[var(--faint)]">=</span>
                      <MathAnswer
                        value={a.correctAnswer}
                        denominator={a.correctDen}
                        suffix={suffix}
                        className={
                          a.isCorrect
                            ? "text-[var(--positive)]"
                            : "text-[var(--text)]"
                        }
                      />
                    </div>
                    {!a.isCorrect && (
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-[var(--negative)]">
                        <span>Jawaban kamu:</span>
                        <MathAnswer
                          value={a.userAnswer}
                          denominator={a.userDen}
                          suffix={suffix}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`num text-xs ${
                      isSlow
                        ? "font-medium text-[var(--warning)]"
                        : "text-[var(--muted)]"
                    }`}
                  >
                    {formatSecondsShort(a.responseMs)}
                  </span>
                  <StatusPill tone={a.isCorrect ? "positive" : "negative"}>
                    {a.isCorrect ? "Benar" : "Salah"}
                  </StatusPill>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

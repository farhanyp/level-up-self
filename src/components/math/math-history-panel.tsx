"use client";

import { useState } from "react";
import { Calculator, History, RotateCcw } from "lucide-react";
import type { MathPageDTO, MathSessionDTO } from "@/lib/cached-queries";
import {
  formatMathExpression,
  formatSecondsShort,
  formatTemplateLabel,
  MATH_OPERATION_LABELS,
  MATH_OPERATION_SYMBOLS,
  type MathQuestion,
  type MathWeakSpot,
} from "@/lib/math-engine";
import { deleteMathSessionAction } from "@/actions/math-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { ConfirmDeleteButton } from "@/components/ui/row-actions";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { useAsyncAction } from "@/components/ui/use-async-action";
import { MathAttemptList } from "./math-attempt-list";

type HistoryTab = "ANALYSIS" | "HISTORY";

const TABS: TabOption<HistoryTab>[] = [
  { key: "ANALYSIS", label: "Analisis & titik lemah" },
  { key: "HISTORY", label: "Riwayat sesi" },
];

export function MathHistoryPanel({
  data,
  onPracticeWeakSpots,
}: {
  data: MathPageDTO;
  onPracticeWeakSpots: (questions: MathQuestion[]) => void;
}) {
  const [tab, setTab] = useState<HistoryTab>("ANALYSIS");
  const [selectedSession, setSelectedSession] = useState<MathSessionDTO | null>(
    null
  );
  const { error, confirmDeleteId, setConfirmDeleteId, isPending, runAction } =
    useAsyncAction("Gagal menghapus sesi.");

  const handleDrillWeakSpots = (spots: MathWeakSpot[]) => {
    const questions: MathQuestion[] = spots.map((s) => ({
      key: s.key,
      operation: s.operation,
      leftOperand: s.leftOperand,
      rightOperand: s.rightOperand,
      correctAnswer: s.correctAnswer,
    }));
    onPracticeWeakSpots(questions);
  };

  return (
    <section className="space-y-4">
      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Analisis dan riwayat latihan matematika"
      />

      {error && <AlertBanner>{error}</AlertBanner>}

      {tab === "ANALYSIS" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Per-Operation Breakdown */}
          <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Performa per operasi
            </h2>

            {data.totalAttempts === 0 ? (
              <p className="text-xs text-[var(--faint)]">
                Selesaikan satu sesi latihan untuk melihat akurasi dan kecepatan tiap operasi.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.operationStats.map((stat) => (
                  <li key={stat.operation} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--text)]">
                        <span className="mr-1.5 text-[var(--faint)]">
                          {MATH_OPERATION_SYMBOLS[stat.operation]}
                        </span>
                        {MATH_OPERATION_LABELS[stat.operation]}
                      </span>
                      <span className="num text-[var(--muted)]">
                        {stat.totalAttempts > 0
                          ? `${stat.accuracyPct}% · ${formatSecondsShort(stat.avgMs)} · ${stat.totalAttempts} soal`
                          : "Belum dilatih"}
                      </span>
                    </div>
                    <progress
                      aria-label={`Akurasi ${MATH_OPERATION_LABELS[stat.operation]}`}
                      max={100}
                      value={stat.totalAttempts > 0 ? stat.accuracyPct : 0}
                      className={`ql-progress ${
                        stat.totalAttempts === 0
                          ? ""
                          : stat.accuracyPct >= 85
                            ? "ql-progress-accent"
                            : "ql-progress-warning"
                      }`}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Weak Spots */}
          <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--text)]">
                Soal paling sering salah
              </h2>
              {data.weakSpots.length > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleDrillWeakSpots(data.weakSpots)}
                  className="h-8 px-3 text-xs"
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Latih ulang</span>
                </Button>
              )}
            </div>

            {data.weakSpots.length === 0 ? (
              <p className="text-xs text-[var(--faint)]">
                {data.totalAttempts > 0
                  ? "Belum ada titik lemah yang tercatat — pertahankan!"
                  : "Soal yang sempat salah akan muncul di sini untuk dilatih ulang."}
              </p>
            ) : (
              <ul className="divide-y divide-[var(--rule)]">
                {data.weakSpots.map((spot) => (
                  <li
                    key={spot.key}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="num text-sm font-medium text-[var(--text)]">
                        {formatMathExpression(
                          spot.operation,
                          spot.leftOperand,
                          spot.rightOperand
                        )}{" "}
                        = {spot.correctAnswer}
                      </span>
                      <p className="num text-[var(--faint)]">
                        Salah {spot.wrongCount}/{spot.attempts} ·{" "}
                        {formatSecondsShort(spot.avgMs)}
                      </p>
                    </div>
                    <StatusPill tone="negative">
                      {spot.accuracyPct}%
                    </StatusPill>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === "HISTORY" && (
        <>
          {data.sessions.length === 0 ? (
            <EmptyState
              icon={History}
              message="Belum ada riwayat sesi latihan."
            />
          ) : (
            <ul className="divide-y divide-[var(--rule)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4">
              {data.sessions.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 py-3"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSession(s)}
                    className="min-w-0 flex-1 text-left transition-opacity hover:opacity-85"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Calculator
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]"
                      />
                      <span className="truncate text-sm font-medium text-[var(--text)]">
                        {formatTemplateLabel(
                          s.operation,
                          s.focusNumber,
                          s.rightDigits
                        )}
                      </span>
                      <StatusPill
                        tone={
                          s.accuracyPct >= 90
                            ? "positive"
                            : s.accuracyPct >= 70
                              ? "warning"
                              : "negative"
                        }
                      >
                        {s.accuracyPct}%
                      </StatusPill>
                    </div>
                    <p className="num mt-0.5 text-xs text-[var(--muted)]">
                      {s.activeDate} · {s.correctCount}/{s.totalAnswered} benar ·{" "}
                      {formatSecondsShort(s.avgMsPerItem)}/soal
                    </p>
                  </button>

                  <ConfirmDeleteButton
                    size="sm"
                    confirming={confirmDeleteId === s.id}
                    disabled={isPending}
                    onRequestConfirm={() => setConfirmDeleteId(s.id)}
                    onConfirm={() =>
                      runAction(() => deleteMathSessionAction(s.id))
                    }
                    label="Hapus sesi latihan"
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {selectedSession && (
        <Modal
          title="Rincian sesi latihan"
          subtitle={`${formatTemplateLabel(
            selectedSession.operation,
            selectedSession.focusNumber,
            selectedSession.rightDigits
          )} · ${selectedSession.activeDate}`}
          onClose={() => setSelectedSession(null)}
        >
          <div className="space-y-4">
            <div className="num grid grid-cols-3 gap-2 rounded-xl bg-[var(--ground)] p-3 text-center text-xs">
              <div>
                <div className="text-[var(--faint)]">Akurasi</div>
                <div className="mt-0.5 text-base font-medium text-[var(--text)]">
                  {selectedSession.accuracyPct}%
                </div>
              </div>
              <div>
                <div className="text-[var(--faint)]">Benar</div>
                <div className="mt-0.5 text-base font-medium text-[var(--positive)]">
                  {selectedSession.correctCount}/{selectedSession.totalAnswered}
                </div>
              </div>
              <div>
                <div className="text-[var(--faint)]">Rata-rata</div>
                <div className="mt-0.5 text-base font-medium text-[var(--text)]">
                  {formatSecondsShort(selectedSession.avgMsPerItem)}
                </div>
              </div>
            </div>

            <MathAttemptList attempts={selectedSession.attempts} />
          </div>
        </Modal>
      )}
    </section>
  );
}

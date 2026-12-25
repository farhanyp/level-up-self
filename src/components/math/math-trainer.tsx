"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Target,
  Zap,
} from "lucide-react";
import type { MathPageDTO } from "@/lib/cached-queries";
import {
  formatMathExpression,
  formatSecondsShort,
  formatTemplateLabel,
  generateMathQuestion,
  generateTemplateDeck,
  MATH_OPERATION_LABELS,
  MATH_OPERATION_SYMBOLS,
  summarizeSessionAttempts,
  type BaseMathOperation,
  type MathAttemptRecord,
  type MathOperationValue,
  type MathQuestion,
  type MathRightDigits,
  type MathSessionModeValue,
} from "@/lib/math-engine";
import { saveMathSessionAction } from "@/actions/math-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { StatusPill } from "@/components/ui/status-pill";
import { MathAttemptList } from "./math-attempt-list";
import { MathHistoryPanel } from "./math-history-panel";
import { MathNumpad } from "./math-numpad";

type Phase = "SETUP" | "PLAYING" | "RESULT";
type FeedbackState = { kind: "CORRECT" | "WRONG"; answer: number } | null;

const OP_OPTIONS: { key: MathOperationValue; label: string; symbol?: string }[] = [
  { key: "ADD", label: "Tambah", symbol: "+" },
  { key: "SUB", label: "Kurang", symbol: "−" },
  { key: "MUL", label: "Kali", symbol: "×" },
  { key: "DIV", label: "Bagi", symbol: "÷" },
  { key: "MIXED", label: "Campuran" },
];

const FOCUS_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function MathTrainer({ data }: { data: MathPageDTO }) {
  const [phase, setPhase] = useState<Phase>("SETUP");
  const [operation, setOperation] = useState<MathOperationValue>("MUL");
  const [focusNumber, setFocusNumber] = useState<number | null>(null);
  const [rightDigits, setRightDigits] = useState<MathRightDigits>(1);
  const [mode, setMode] = useState<MathSessionModeValue>("COUNT");
  const [targetCount, setTargetCount] = useState<number>(10);
  const [targetSeconds, setTargetSeconds] = useState<number>(60);

  // Active session state
  const [activeDeck, setActiveDeck] = useState<MathQuestion[] | null>(null);
  const [deckIndex, setDeckIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion | null>(
    null
  );
  const [inputVal, setInputVal] = useState("");
  const [attempts, setAttempts] = useState<MathAttemptRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [liveStatusMsg, setLiveStatusMsg] = useState("");
  const [remainingSec, setRemainingSec] = useState(60);
  const [sessionDurationMs, setSessionDurationMs] = useState(0);
  const [isRetryRun, setIsRetryRun] = useState(false);

  // Persistence state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  const sessionStartRef = useRef(0);
  const questionStartRef = useRef(0);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lockedRef = useRef(false);
  const attemptsRef = useRef<MathAttemptRecord[]>([]);

  const clearFeedbackTimer = useCallback(() => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearFeedbackTimer();
  }, [clearFeedbackTimer]);

  const persistSession = useCallback(
    async (
      finalAttempts: MathAttemptRecord[],
      durationMs: number,
      meta: {
        operation: MathOperationValue;
        focusNumber: number | null;
        rightDigits: MathRightDigits;
        mode: MathSessionModeValue;
        targetValue: number;
      }
    ) => {
      if (finalAttempts.length === 0) return;
      setSaving(true);
      setSaveError(null);
      setSavedOk(false);
      try {
        await saveMathSessionAction({
          operation: meta.operation,
          focusNumber: meta.focusNumber,
          rightDigits: meta.rightDigits,
          mode: meta.mode,
          targetValue: meta.targetValue,
          durationMs,
          attempts: finalAttempts,
        });
        setSavedOk(true);
      } catch (err) {
        setSaveError(
          err instanceof Error ? err.message : "Gagal menyimpan hasil sesi."
        );
      } finally {
        setSaving(false);
      }
    },
    []
  );

  const finishSession = useCallback(
    (finalAttempts: MathAttemptRecord[]) => {
      clearFeedbackTimer();
      lockedRef.current = true;
      const elapsed = Math.max(0, Math.round(Date.now() - sessionStartRef.current));
      setSessionDurationMs(elapsed);
      setAttempts(finalAttempts);
      attemptsRef.current = finalAttempts;
      setPhase("RESULT");

      if (finalAttempts.length > 0) {
        const effectiveTarget =
          isRetryRun && activeDeck
            ? activeDeck.length
            : mode === "COUNT"
              ? targetCount
              : targetSeconds;
        void persistSession(finalAttempts, elapsed, {
          operation: isRetryRun ? "MIXED" : operation,
          focusNumber: isRetryRun ? null : focusNumber,
          rightDigits,
          mode: isRetryRun ? "COUNT" : mode,
          targetValue: effectiveTarget,
        });
      }
    },
    [
      activeDeck,
      clearFeedbackTimer,
      focusNumber,
      isRetryRun,
      mode,
      operation,
      persistSession,
      rightDigits,
      targetCount,
      targetSeconds,
    ]
  );

  const startSession = useCallback(
    (customDeck?: MathQuestion[]) => {
      clearFeedbackTimer();
      lockedRef.current = false;
      attemptsRef.current = [];
      setAttempts([]);
      setInputVal("");
      setFeedback(null);
      setLiveStatusMsg("");
      setSaveError(null);
      setSavedOk(false);

      const now = Date.now();
      sessionStartRef.current = now;
      questionStartRef.current = now;

      if (customDeck && customDeck.length > 0) {
        setIsRetryRun(true);
        setActiveDeck(customDeck);
        setDeckIndex(0);
        setCurrentQuestion(customDeck[0]);
        setRemainingSec(targetSeconds);
        setPhase("PLAYING");
        return;
      }

      setIsRetryRun(false);
      const canUseFullTableDeck =
        mode === "COUNT" &&
        targetCount === 10 &&
        operation !== "MIXED" &&
        focusNumber !== null &&
        rightDigits === 1;

      if (canUseFullTableDeck) {
        const deck = generateTemplateDeck(
          operation as BaseMathOperation,
          focusNumber
        );
        setActiveDeck(deck);
        setDeckIndex(0);
        setCurrentQuestion(deck[0]);
      } else {
        setActiveDeck(null);
        setDeckIndex(0);
        setCurrentQuestion(
          generateMathQuestion({ operation, focusNumber, rightDigits })
        );
      }

      setRemainingSec(targetSeconds);
      setPhase("PLAYING");
    },
    [
      clearFeedbackTimer,
      focusNumber,
      mode,
      operation,
      rightDigits,
      targetCount,
      targetSeconds,
    ]
  );

  // Countdown timer for TIMED mode
  useEffect(() => {
    if (phase !== "PLAYING" || mode !== "TIMED" || isRetryRun) return;

    const id = setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - sessionStartRef.current) / 1000);
      const left = Math.max(0, targetSeconds - elapsedSec);
      setRemainingSec(left);
      if (left <= 0) {
        clearInterval(id);
        finishSession(attemptsRef.current);
      }
    }, 200);

    return () => clearInterval(id);
  }, [finishSession, isRetryRun, mode, phase, targetSeconds]);

  const recordAndAdvance = useCallback(
    (rawAnswer: string, q: MathQuestion) => {
      if (lockedRef.current) return;
      const numeric = Number(rawAnswer);
      if (!Number.isFinite(numeric)) return;

      lockedRef.current = true;
      const responseMs = Math.max(
        50,
        Math.round(Date.now() - questionStartRef.current)
      );
      const isCorrect = numeric === q.correctAnswer;

      const record: MathAttemptRecord = {
        operation: q.operation,
        leftOperand: q.leftOperand,
        rightOperand: q.rightOperand,
        correctAnswer: q.correctAnswer,
        userAnswer: numeric,
        isCorrect,
        responseMs,
      };

      const nextAttempts = [...attemptsRef.current, record];
      attemptsRef.current = nextAttempts;
      setAttempts(nextAttempts);

      setFeedback({
        kind: isCorrect ? "CORRECT" : "WRONG",
        answer: q.correctAnswer,
      });
      setLiveStatusMsg(
        isCorrect ? "Benar" : `Salah, jawaban ${q.correctAnswer}`
      );

      const delay = isCorrect ? 140 : 480;
      feedbackTimerRef.current = setTimeout(() => {
        setFeedback(null);
        setInputVal("");

        if (activeDeck) {
          const nextIdx = deckIndex + 1;
          if (nextIdx >= activeDeck.length) {
            finishSession(nextAttempts);
            return;
          }
          setDeckIndex(nextIdx);
          setCurrentQuestion(activeDeck[nextIdx]);
        } else if (!isRetryRun && mode === "COUNT" && nextAttempts.length >= targetCount) {
          finishSession(nextAttempts);
          return;
        } else {
          setCurrentQuestion(
            generateMathQuestion(
              { operation, focusNumber, rightDigits },
              { avoidKey: q.key }
            )
          );
        }

        questionStartRef.current = Date.now();
        lockedRef.current = false;
      }, delay);
    },
    [
      activeDeck,
      deckIndex,
      finishSession,
      focusNumber,
      isRetryRun,
      mode,
      operation,
      rightDigits,
      targetCount,
    ]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (phase !== "PLAYING" || !currentQuestion || lockedRef.current) return;
      const expectedLen = String(currentQuestion.correctAnswer).length;
      if (inputVal.length >= expectedLen) return;

      const next = `${inputVal}${digit}`;
      setInputVal(next);

      if (next.length === expectedLen) {
        recordAndAdvance(next, currentQuestion);
      }
    },
    [currentQuestion, inputVal, phase, recordAndAdvance]
  );

  const handleBackspace = useCallback(() => {
    if (phase !== "PLAYING" || lockedRef.current) return;
    setInputVal((prev) => prev.slice(0, -1));
  }, [phase]);

  const handleClear = useCallback(() => {
    if (phase !== "PLAYING" || lockedRef.current) return;
    setInputVal("");
  }, [phase]);

  // Physical keyboard support during PLAYING phase
  useEffect(() => {
    if (phase !== "PLAYING") return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (attemptsRef.current.length > 0) finishSession(attemptsRef.current);
        else setPhase("SETUP");
      } else if (e.key === "Enter" && currentQuestion && inputVal.length > 0) {
        e.preventDefault();
        recordAndAdvance(inputVal, currentQuestion);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentQuestion,
    finishSession,
    handleBackspace,
    handleDigit,
    inputVal,
    phase,
    recordAndAdvance,
  ]);

  const resultSummary = useMemo(
    () => summarizeSessionAttempts(attempts, sessionDurationMs),
    [attempts, sessionDurationMs]
  );

  const wrongQuestions = useMemo(
    () =>
      attempts
        .filter((a) => !a.isCorrect)
        .map((a) => ({
          key: `${a.operation}:${a.leftOperand}:${a.rightOperand}`,
          operation: a.operation,
          leftOperand: a.leftOperand,
          rightOperand: a.rightOperand,
          correctAnswer: a.correctAnswer,
        })),
    [attempts]
  );

  const examplePreview = useMemo(() => {
    const f = focusNumber ?? 7;
    if (operation === "MIXED") {
      return rightDigits === 1
        ? `Campuran +, −, ×, ÷ (${focusNumber ? `fokus ${f}` : "1–10"})`
        : `Campuran +, −, × (10–99) & ÷ ringan`;
    }
    if (operation === "ADD") {
      return rightDigits === 1 ? `Contoh: ${f} + 4 = ${f + 4}` : `Contoh: ${f} + 35 = ${f + 35}`;
    }
    if (operation === "SUB") {
      return rightDigits === 1 ? `Contoh: ${f + 5} − ${f} = 5` : `Contoh: 42 − ${f} = ${42 - f}`;
    }
    if (operation === "MUL") {
      return rightDigits === 1 ? `Contoh: ${f} × 6 = ${f * 6}` : `Contoh: ${f} × 24 = ${f * 24}`;
    }
    return rightDigits === 1
      ? `Contoh: ${f * 4} ÷ ${f} = 4`
      : `Contoh: ${f * 12} ÷ ${f} = 12 (hasil bulat ringan)`;
  }, [focusNumber, operation, rightDigits]);

  // ── PLAYING VIEW ───────────────────────────────────────────────────────
  if (phase === "PLAYING" && currentQuestion) {
    const totalTarget = activeDeck
      ? activeDeck.length
      : mode === "COUNT"
        ? targetCount
        : targetSeconds;
    const progressValue =
      isRetryRun || mode === "COUNT"
        ? attempts.length
        : targetSeconds - remainingSec;
    const correctSoFar = attempts.filter((a) => a.isCorrect).length;
    const wrongSoFar = attempts.length - correctSoFar;

    return (
      <div className="mx-auto max-w-lg space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <StatusPill tone="neutral">
              {isRetryRun
                ? "Ulangi salah"
                : formatTemplateLabel(operation, focusNumber, rightDigits)}
            </StatusPill>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              if (attemptsRef.current.length > 0) {
                finishSession(attemptsRef.current);
              } else {
                setPhase("SETUP");
              }
            }}
            className="h-8 px-3 text-xs"
          >
            Selesai
          </Button>
        </div>

        <div className="space-y-2">
          <div className="num flex items-center justify-between text-xs text-[var(--muted)]">
            <span>
              {activeDeck || mode === "COUNT"
                ? `Soal ${Math.min(attempts.length + 1, totalTarget)} / ${totalTarget}`
                : `Sisa ${remainingSec} dtk`}
            </span>
            <span>
              <span className="text-[var(--positive)]">{correctSoFar} benar</span>
              {" · "}
              <span
                className={
                  wrongSoFar > 0
                    ? "text-[var(--negative)]"
                    : "text-[var(--faint)]"
                }
              >
                {wrongSoFar} salah
              </span>
            </span>
          </div>
          <progress
            aria-label="Progres sesi latihan"
            max={totalTarget}
            value={Math.min(totalTarget, progressValue)}
            className="ql-progress ql-progress-accent"
          />
        </div>

        {/* Drill Card */}
        <div className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-8 text-center">
          <div
            aria-label={`${currentQuestion.leftOperand} ${MATH_OPERATION_LABELS[currentQuestion.operation]} ${currentQuestion.rightOperand}`}
            className="num text-5xl font-semibold tracking-tight text-[var(--text)] sm:text-6xl"
          >
            {formatMathExpression(
              currentQuestion.operation,
              currentQuestion.leftOperand,
              currentQuestion.rightOperand
            )}
          </div>

          <div
            className={`num mx-auto flex min-h-14 w-full max-w-xs items-center justify-center rounded-xl border text-3xl font-medium transition-colors ${
              feedback?.kind === "CORRECT"
                ? "border-[var(--positive)] bg-[var(--pill-positive-bg)] text-[var(--pill-positive-ink)]"
                : feedback?.kind === "WRONG"
                  ? "border-[var(--negative)] bg-[var(--pill-negative-bg)] text-[var(--pill-negative-ink)]"
                  : "border-[var(--control)] bg-[var(--ground)] text-[var(--text)]"
            }`}
          >
            {feedback?.kind === "WRONG"
              ? `${inputVal} → ${feedback.answer}`
              : inputVal || (
                  <span className="text-sm font-normal text-[var(--faint)]">
                    Ketik jawaban
                  </span>
                )}
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            {liveStatusMsg}
          </p>

          <MathNumpad
            disabled={Boolean(feedback)}
            onDigit={handleDigit}
            onBackspace={handleBackspace}
            onClear={handleClear}
          />
        </div>

        <p className="text-center text-xs text-[var(--faint)]">
          Langsung lanjut otomatis saat digit lengkap · Esc untuk selesai
        </p>
      </div>
    );
  }

  // ── RESULT VIEW ────────────────────────────────────────────────────────
  if (phase === "RESULT") {
    return (
      <div className="space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
              Hasil latihan
            </h1>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              {isRetryRun
                ? "Sesi ulangi soal salah"
                : formatTemplateLabel(operation, focusNumber, rightDigits)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {wrongQuestions.length > 0 && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => startSession(wrongQuestions)}
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
                <span>Ulangi salah ({wrongQuestions.length})</span>
              </Button>
            )}
            <Button type="button" onClick={() => startSession()}>
              <Play aria-hidden="true" className="h-4 w-4" />
              <span>Latihan lagi</span>
            </Button>
          </div>
        </div>

        {saveError && (
          <AlertBanner>
            {saveError}{" "}
            <button
              type="button"
              onClick={() =>
                void persistSession(attempts, sessionDurationMs, {
                  operation: isRetryRun ? "MIXED" : operation,
                  focusNumber: isRetryRun ? null : focusNumber,
                  rightDigits,
                  mode: isRetryRun ? "COUNT" : mode,
                  targetValue: isRetryRun
                    ? attempts.length
                    : mode === "COUNT"
                      ? targetCount
                      : targetSeconds,
                })
              }
              className="underline"
            >
              Coba simpan lagi
            </button>
          </AlertBanner>
        )}
        {savedOk && (
          <AlertBanner tone="success" compact>
            Hasil sesi &amp; rincian {attempts.length} soal tersimpan.
          </AlertBanner>
        )}
        {saving && (
          <p className="text-xs text-[var(--muted)]">Menyimpan hasil sesi...</p>
        )}

        <DividedKpiStrip
          items={[
            {
              label: "Akurasi",
              value: `${resultSummary.accuracyPct}%`,
              icon: Target,
              tone:
                resultSummary.accuracyPct >= 90
                  ? "positive"
                  : resultSummary.accuracyPct >= 70
                    ? "warning"
                    : "negative",
            },
            {
              label: "Kecepatan",
              value: formatSecondsShort(resultSummary.avgMsPerItem),
              subline: "per soal",
              icon: Zap,
            },
            {
              label: "Benar / Salah",
              value: `${resultSummary.correctCount} / ${resultSummary.wrongCount}`,
              subline: `${resultSummary.totalAnswered} soal`,
              icon: CheckCircle2,
            },
            {
              label: "Total waktu",
              value: formatSecondsShort(resultSummary.durationMs),
              icon: Clock,
            },
          ]}
        />

        <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Analisis per soal
            </h2>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPhase("SETUP")}
              className="h-8 px-2.5 text-xs"
            >
              Ubah pengaturan
            </Button>
          </div>
          <MathAttemptList attempts={attempts} />
        </section>
      </div>
    );
  }

  // ── SETUP VIEW ─────────────────────────────────────────────────────────
  const isFullTableReady =
    mode === "COUNT" &&
    targetCount === 10 &&
    operation !== "MIXED" &&
    focusNumber !== null &&
    rightDigits === 1;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
          Latihan Matematika
        </h1>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          Bangun refleks hitung cepat 1–10 dengan template fokus &amp; analisis per soal.
        </p>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "Total sesi",
            value: String(data.totalSessions),
            subline:
              data.totalAttempts > 0 ? `${data.totalAttempts} soal` : undefined,
            icon: Target,
          },
          {
            label: "Akurasi",
            value:
              data.totalAttempts > 0 ? `${data.overallAccuracyPct}%` : "—",
            icon: CheckCircle2,
            tone:
              data.totalAttempts === 0
                ? "default"
                : data.overallAccuracyPct >= 90
                  ? "positive"
                  : data.overallAccuracyPct >= 70
                    ? "warning"
                    : "negative",
          },
          {
            label: "Rata-rata",
            value:
              data.totalAttempts > 0
                ? formatSecondsShort(data.overallAvgMs)
                : "—",
            subline: "per soal",
            icon: Clock,
          },
          {
            label: "Rekor cepat",
            value:
              data.bestAvgMs !== null
                ? formatSecondsShort(data.bestAvgMs)
                : "—",
            subline: data.bestAvgMs !== null ? "akurasi ≥ 80%" : undefined,
            icon: Zap,
          },
        ]}
      />

      {/* Setup Card */}
      <section className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        {/* Operation */}
        <div className="space-y-2">
          <h2 className="text-xs font-medium text-[var(--muted)]">Operasi</h2>
          <div
            role="group"
            aria-label="Pilih operasi matematika"
            className="grid grid-cols-3 gap-1.5 sm:grid-cols-5"
          >
            {OP_OPTIONS.map((opt) => {
              const active = operation === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setOperation(opt.key)}
                  className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors sm:text-sm ${
                    active
                      ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {opt.symbol && (
                    <span className="text-[var(--faint)]">{opt.symbol}</span>
                  )}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Template Focus Number */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-[var(--muted)]">
              Template angka fokus
            </h2>
            <span className="num text-xs text-[var(--faint)]">
              {examplePreview}
            </span>
          </div>
          <div
            role="group"
            aria-label="Pilih template angka fokus"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              aria-pressed={focusNumber === null}
              onClick={() => setFocusNumber(null)}
              className={`inline-flex min-h-9 items-center rounded-lg border px-3 text-xs font-medium transition-colors ${
                focusNumber === null
                  ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              Acak (1–10)
            </button>
            {FOCUS_NUMBERS.map((n) => {
              const active = focusNumber === n;
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFocusNumber(n)}
                  className={`num inline-flex min-h-9 min-w-10 items-center justify-center rounded-lg border px-2 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {operation !== "MIXED"
                    ? `${MATH_OPERATION_SYMBOLS[operation]}${n}`
                    : n}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Digits + Session Mode */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <h2 className="text-xs font-medium text-[var(--muted)]">
              Bilangan kedua
            </h2>
            <div
              role="group"
              aria-label="Pilih jumlah digit bilangan kedua"
              className="grid grid-cols-2 gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-1"
            >
              {(
                [
                  { val: 1, label: "1 digit (1–10)" },
                  { val: 2, label: "2 digit" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  aria-pressed={rightDigits === opt.val}
                  onClick={() => setRightDigits(opt.val)}
                  className={`h-9 rounded-md border text-xs font-medium transition-colors ${
                    rightDigits === opt.val
                      ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                      : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {rightDigits === 2 && operation === "DIV" && (
              <p className="text-xs text-[var(--faint)]">
                Pembagian 2 digit memakai hasil bulat ringan (2–15) agar tetap ramah refleks.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-medium text-[var(--muted)]">
              Target sesi
            </h2>
            <div
              role="group"
              aria-label="Pilih target sesi latihan"
              className="grid grid-cols-3 gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-1"
            >
              <button
                type="button"
                aria-pressed={mode === "COUNT" && targetCount === 10}
                onClick={() => {
                  setMode("COUNT");
                  setTargetCount(10);
                }}
                className={`h-9 rounded-md border text-xs font-medium transition-colors ${
                  mode === "COUNT" && targetCount === 10
                    ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                10 soal
              </button>
              <button
                type="button"
                aria-pressed={mode === "COUNT" && targetCount === 20}
                onClick={() => {
                  setMode("COUNT");
                  setTargetCount(20);
                }}
                className={`h-9 rounded-md border text-xs font-medium transition-colors ${
                  mode === "COUNT" && targetCount === 20
                    ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                20 soal
              </button>
              <button
                type="button"
                aria-pressed={mode === "TIMED"}
                onClick={() => {
                  setMode("TIMED");
                  setTargetSeconds(60);
                }}
                className={`h-9 rounded-md border text-xs font-medium transition-colors ${
                  mode === "TIMED"
                    ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                60 detik
              </button>
            </div>
            {isFullTableReady && (
              <p className="text-xs text-[var(--muted)]">
                Mode tabel penuh: 10 soal unik diacak tanpa pengulangan.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[var(--rule)] pt-4">
          <Button type="button" onClick={() => startSession()} className="h-10 px-6">
            <Play aria-hidden="true" className="h-4 w-4" />
            <span>Mulai latihan</span>
          </Button>
        </div>
      </section>

      <MathHistoryPanel
        data={data}
        onPracticeWeakSpots={(questions) => startSession(questions)}
      />
    </div>
  );
}

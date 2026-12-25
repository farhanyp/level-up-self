"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Info,
  Play,
  RotateCcw,
  Target,
  Zap,
} from "lucide-react";
import {
  formatSecondsShort,
  formatTemplateLabel,
  generateMathQuestion,
  generateTemplateDeck,
  KEY_PERCENTS,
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
import { MathAnswer, MathPrompt } from "./math-fraction";
import { MathGuideModal } from "./math-guide-modal";
import { MathNumpad } from "./math-numpad";

type Phase = "SETUP" | "PLAYING" | "RESULT";
type FeedbackState = {
  kind: "CORRECT" | "WRONG";
  answer: number;
  answerDen?: number | null;
} | null;

const FOCUS_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const FRACTION_DENS = [2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function MathTrainer({
  operation,
  initialDeck,
  weakMode = false,
}: {
  operation: MathOperationValue;
  initialDeck?: MathQuestion[];
  weakMode?: boolean;
}) {
  const [phase, setPhase] = useState<Phase>(
    weakMode && initialDeck?.length ? "PLAYING" : "SETUP"
  );
  const [focusNumber, setFocusNumber] = useState<number | null>(null);
  const [rightDigits, setRightDigits] = useState<MathRightDigits>(1);
  const [subOperation, setSubOperation] = useState<BaseMathOperation | "MIXED">(
    "MIXED"
  );
  const [powersMode, setPowersMode] = useState<"MIXED" | "SQ" | "SQRT">("MIXED");
  const [mode, setMode] = useState<MathSessionModeValue>("COUNT");
  const [targetCount, setTargetCount] = useState<number>(10);
  const [targetSeconds, setTargetSeconds] = useState<number>(60);

  // Drill state
  const [activeDeck, setActiveDeck] = useState<MathQuestion[] | null>(
    weakMode && initialDeck?.length ? initialDeck : null
  );
  const [deckIndex, setDeckIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion | null>(
    weakMode && initialDeck?.length ? initialDeck[0] : null
  );
  const [inputVal, setInputVal] = useState("");
  const [denVal, setDenVal] = useState("");
  const [fracPart, setFracPart] = useState<"NUM" | "DEN">("NUM");
  const [attempts, setAttempts] = useState<MathAttemptRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [liveStatusMsg, setLiveStatusMsg] = useState("");
  const [remainingSec, setRemainingSec] = useState(60);
  const [sessionDurationMs, setSessionDurationMs] = useState(0);
  const [isRetryRun, setIsRetryRun] = useState(Boolean(weakMode));

  // Visual Guide modal (pauses timers cleanly when open)
  const [guideOpen, setGuideOpen] = useState(false);

  // Persistence state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  const sessionStartRef = useRef(Date.now());
  const questionStartRef = useRef(Date.now());
  const pauseStartedRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lockedRef = useRef(false);
  const attemptsRef = useRef<MathAttemptRecord[]>([]);

  const isBasicOp =
    operation === "ADD" ||
    operation === "SUB" ||
    operation === "MUL" ||
    operation === "DIV" ||
    operation === "MIXED";

  const clearFeedbackTimer = useCallback(() => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearFeedbackTimer(), [clearFeedbackTimer]);

  const openGuide = useCallback(() => {
    if (phase === "PLAYING" && pauseStartedRef.current === null) {
      pauseStartedRef.current = Date.now();
    }
    setGuideOpen(true);
  }, [phase]);

  const closeGuide = useCallback(() => {
    setGuideOpen(false);
    if (pauseStartedRef.current !== null) {
      const pausedMs = Date.now() - pauseStartedRef.current;
      sessionStartRef.current += pausedMs;
      questionStartRef.current += pausedMs;
      pauseStartedRef.current = null;
    }
  }, []);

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
      const elapsed = Math.max(
        0,
        Math.round(Date.now() - sessionStartRef.current)
      );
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
      pauseStartedRef.current = null;
      attemptsRef.current = [];
      setAttempts([]);
      setInputVal("");
      setDenVal("");
      setFracPart("NUM");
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
        isBasicOp &&
        operation !== "MIXED" &&
        mode === "COUNT" &&
        targetCount === 10 &&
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
          generateMathQuestion({
            operation,
            focusNumber,
            rightDigits,
            subOperation,
            powersMode,
          })
        );
      }

      setRemainingSec(targetSeconds);
      setPhase("PLAYING");
    },
    [
      clearFeedbackTimer,
      focusNumber,
      isBasicOp,
      mode,
      operation,
      powersMode,
      rightDigits,
      subOperation,
      targetCount,
      targetSeconds,
    ]
  );

  // Countdown timer for TIMED mode (respects pause when Guide modal is open)
  useEffect(() => {
    if (phase !== "PLAYING" || mode !== "TIMED" || isRetryRun || guideOpen) {
      return;
    }

    const id = setInterval(() => {
      const elapsedSec = Math.floor(
        (Date.now() - sessionStartRef.current) / 1000
      );
      const left = Math.max(0, targetSeconds - elapsedSec);
      setRemainingSec(left);
      if (left <= 0) {
        clearInterval(id);
        finishSession(attemptsRef.current);
      }
    }, 200);

    return () => clearInterval(id);
  }, [finishSession, guideOpen, isRetryRun, mode, phase, targetSeconds]);

  const recordAndAdvance = useCallback(
    (rawNum: string, rawDen: string, q: MathQuestion) => {
      if (lockedRef.current || !rawNum.trim() || rawNum === "−" || rawNum === "-") {
        return;
      }
      const userAnswer = Number(rawNum.replace("−", "-"));
      if (!Number.isFinite(userAnswer)) return;

      const isFrac = q.operation === "FRACTION";
      const userDen = isFrac ? Math.max(1, Number(rawDen) || 1) : null;

      lockedRef.current = true;
      const responseMs = Math.max(
        50,
        Math.round(Date.now() - questionStartRef.current)
      );
      const isCorrect = isFrac
        ? userAnswer === q.correctAnswer && userDen === (q.correctDen ?? 1)
        : userAnswer === q.correctAnswer;

      const record: MathAttemptRecord = {
        operation: q.operation,
        subOperation: q.subOperation ?? null,
        promptText: q.promptText ?? null,
        leftOperand: q.leftOperand,
        leftDen: q.leftDen ?? null,
        rightOperand: q.rightOperand,
        rightDen: q.rightDen ?? null,
        correctAnswer: q.correctAnswer,
        correctDen: q.correctDen ?? null,
        userAnswer,
        userDen,
        isCorrect,
        responseMs,
      };

      const nextAttempts = [...attemptsRef.current, record];
      attemptsRef.current = nextAttempts;
      setAttempts(nextAttempts);

      setFeedback({
        kind: isCorrect ? "CORRECT" : "WRONG",
        answer: q.correctAnswer,
        answerDen: q.correctDen ?? null,
      });
      setLiveStatusMsg(
        isCorrect
          ? "Benar"
          : `Salah, jawaban ${q.correctDen && q.correctDen > 1 ? `${q.correctAnswer} per ${q.correctDen}` : q.correctAnswer}`
      );

      const delay = isCorrect ? 140 : 540;
      feedbackTimerRef.current = setTimeout(() => {
        setFeedback(null);
        setInputVal("");
        setDenVal("");
        setFracPart("NUM");

        if (activeDeck) {
          const nextIdx = deckIndex + 1;
          if (nextIdx >= activeDeck.length) {
            finishSession(nextAttempts);
            return;
          }
          setDeckIndex(nextIdx);
          setCurrentQuestion(activeDeck[nextIdx]);
        } else if (
          !isRetryRun &&
          mode === "COUNT" &&
          nextAttempts.length >= targetCount
        ) {
          finishSession(nextAttempts);
          return;
        } else {
          setCurrentQuestion(
            generateMathQuestion(
              { operation, focusNumber, rightDigits, subOperation, powersMode },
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
      powersMode,
      rightDigits,
      subOperation,
      targetCount,
    ]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (
        phase !== "PLAYING" ||
        !currentQuestion ||
        lockedRef.current ||
        guideOpen
      ) {
        return;
      }

      if (currentQuestion.operation === "FRACTION") {
        if (fracPart === "NUM") {
          if (inputVal.length < 4) setInputVal((p) => `${p}${digit}`);
        } else if (denVal.length < 4) {
          setDenVal((p) => `${p}${digit}`);
        }
        return;
      }

      const expectedStr = String(currentQuestion.correctAnswer).replace("-", "−");
      if (inputVal.length >= expectedStr.length) return;
      const next = `${inputVal}${digit}`;
      setInputVal(next);

      if (next.length === expectedStr.length) {
        recordAndAdvance(next, "", currentQuestion);
      }
    },
    [currentQuestion, denVal.length, fracPart, guideOpen, inputVal, phase, recordAndAdvance]
  );

  const handleBackspace = useCallback(() => {
    if (phase !== "PLAYING" || lockedRef.current || guideOpen) return;
    if (currentQuestion?.operation === "FRACTION" && fracPart === "DEN") {
      if (denVal.length > 0) setDenVal((p) => p.slice(0, -1));
      else setFracPart("NUM");
      return;
    }
    setInputVal((prev) => prev.slice(0, -1));
  }, [currentQuestion?.operation, denVal.length, fracPart, guideOpen, phase]);

  const handleToggleMinus = useCallback(() => {
    if (phase !== "PLAYING" || lockedRef.current || guideOpen) return;
    setInputVal((prev) => (prev.startsWith("−") ? prev.slice(1) : `−${prev}`));
  }, [guideOpen, phase]);

  const handleSwitchFracPart = useCallback(() => {
    if (phase !== "PLAYING" || lockedRef.current || guideOpen) return;
    setFracPart((prev) => (prev === "NUM" ? "DEN" : "NUM"));
  }, [guideOpen, phase]);

  // Physical keyboard support (disabled while Guide modal is open)
  useEffect(() => {
    if (phase !== "PLAYING" || guideOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === "-") {
        e.preventDefault();
        if (currentQuestion?.operation === "NEGATIVE") handleToggleMinus();
      } else if (e.key === "/" || e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (currentQuestion?.operation === "FRACTION") {
          e.preventDefault();
          handleSwitchFracPart();
        }
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (attemptsRef.current.length > 0) finishSession(attemptsRef.current);
        else setPhase("SETUP");
      } else if (e.key === "Enter" && currentQuestion && inputVal.length > 0) {
        e.preventDefault();
        recordAndAdvance(inputVal, denVal, currentQuestion);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentQuestion,
    denVal,
    finishSession,
    guideOpen,
    handleBackspace,
    handleDigit,
    handleSwitchFracPart,
    handleToggleMinus,
    inputVal,
    phase,
    recordAndAdvance,
  ]);

  const resultSummary = useMemo(
    () => summarizeSessionAttempts(attempts, sessionDurationMs),
    [attempts, sessionDurationMs]
  );

  const wrongQuestions: MathQuestion[] = useMemo(
    () =>
      attempts
        .filter((a) => !a.isCorrect)
        .map((a) => ({
          key: `${a.operation}:${a.promptText ?? `${a.leftOperand}/${a.leftDen ?? 1}:${a.rightOperand}/${a.rightDen ?? 1}`}`,
          operation: a.operation,
          subOperation: a.subOperation ?? null,
          promptText: a.promptText ?? null,
          leftOperand: a.leftOperand,
          leftDen: a.leftDen ?? null,
          rightOperand: a.rightOperand,
          rightDen: a.rightDen ?? null,
          correctAnswer: a.correctAnswer,
          correctDen: a.correctDen ?? null,
        })),
    [attempts]
  );

  // ── PLAYING VIEW ───────────────────────────────────────────────────────
  if (phase === "PLAYING" && currentQuestion) {
    const isFrac = currentQuestion.operation === "FRACTION";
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
        <div className="flex items-center justify-between gap-2">
          <StatusPill tone="neutral">
            {isRetryRun
              ? "Latih ulang"
              : MATH_OPERATION_LABELS[currentQuestion.operation]}
          </StatusPill>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openGuide}
              aria-label="Panduan cara menghitung (jeda waktu)"
              title="Panduan visual (jeda timer)"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--muted)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
            >
              <Info aria-hidden="true" className="h-4 w-4" />
            </button>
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

        <div className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-7 text-center">
          <div className="flex min-h-20 items-center justify-center text-5xl font-semibold tracking-tight text-[var(--text)] sm:text-6xl">
            <MathPrompt
              operation={currentQuestion.operation}
              leftOperand={currentQuestion.leftOperand}
              rightOperand={currentQuestion.rightOperand}
              subOperation={currentQuestion.subOperation}
              promptText={currentQuestion.promptText}
              leftDen={currentQuestion.leftDen}
              rightDen={currentQuestion.rightDen}
              size="lg"
            />
          </div>

          {isFrac ? (
            <div className="flex flex-col items-center gap-2">
              <div
                className={`inline-flex flex-col items-center rounded-xl border px-5 py-3 transition-colors ${
                  feedback?.kind === "CORRECT"
                    ? "border-[var(--positive)] bg-[var(--pill-positive-bg)] text-[var(--pill-positive-ink)]"
                    : feedback?.kind === "WRONG"
                      ? "border-[var(--negative)] bg-[var(--pill-negative-bg)] text-[var(--pill-negative-ink)]"
                      : "border-[var(--control)] bg-[var(--ground)] text-[var(--text)]"
                }`}
              >
                {feedback?.kind === "WRONG" ? (
                  <div className="flex items-center gap-3 text-base">
                    <MathAnswer
                      value={Number(inputVal) || 0}
                      denominator={Number(denVal) || 1}
                    />
                    <span>→</span>
                    <MathAnswer
                      value={feedback.answer}
                      denominator={feedback.answerDen}
                    />
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setFracPart("NUM")}
                      className={`num min-h-10 min-w-16 rounded-md px-3 text-2xl font-medium ${
                        fracPart === "NUM"
                          ? "bg-[var(--raised)] text-[var(--text)]"
                          : "text-[var(--muted)]"
                      }`}
                    >
                      {inputVal || "?"}
                    </button>
                    <span className="my-1.5 h-0.5 w-20 bg-[var(--text)]" />
                    <button
                      type="button"
                      onClick={() => setFracPart("DEN")}
                      className={`num min-h-10 min-w-16 rounded-md px-3 text-2xl font-medium ${
                        fracPart === "DEN"
                          ? "bg-[var(--raised)] text-[var(--text)]"
                          : "text-[var(--muted)]"
                      }`}
                    >
                      {denVal || "1"}
                    </button>
                  </>
                )}
              </div>
              <p className="text-xs text-[var(--faint)]">
                Sederhanakan jika bisa. Ketuk / untuk pindah atas &amp; bawah.
              </p>
            </div>
          ) : (
            <div
              className={`num mx-auto flex min-h-14 w-full max-w-xs items-center justify-center rounded-xl border text-3xl font-medium transition-colors ${
                feedback?.kind === "CORRECT"
                  ? "border-[var(--positive)] bg-[var(--pill-positive-bg)] text-[var(--pill-positive-ink)]"
                  : feedback?.kind === "WRONG"
                    ? "border-[var(--negative)] bg-[var(--pill-negative-bg)] text-[var(--pill-negative-ink)]"
                    : "border-[var(--control)] bg-[var(--ground)] text-[var(--text)]"
              }`}
            >
              {feedback?.kind === "WRONG" ? (
                <span>
                  {inputVal} → {String(feedback.answer).replace(/-/g, "−")}
                  {currentQuestion.operation === "CONVERSION" ? "%" : ""}
                </span>
              ) : inputVal ? (
                <span>
                  {inputVal}
                  {currentQuestion.operation === "CONVERSION" ? "%" : ""}
                </span>
              ) : (
                <span className="text-sm font-normal text-[var(--faint)]">
                  Ketik jawaban
                </span>
              )}
            </div>
          )}

          <p role="status" aria-live="polite" className="sr-only">
            {liveStatusMsg}
          </p>

          <MathNumpad
            disabled={Boolean(feedback)}
            showMinus={currentQuestion.operation === "NEGATIVE"}
            fractionMode={isFrac}
            canSubmit={inputVal.length > 0}
            onDigit={handleDigit}
            onBackspace={handleBackspace}
            onClear={() => {
              setInputVal("");
              setDenVal("");
              setFracPart("NUM");
            }}
            onToggleMinus={handleToggleMinus}
            onSwitchFractionPart={handleSwitchFracPart}
            onSubmit={() => recordAndAdvance(inputVal, denVal, currentQuestion)}
          />
        </div>

        <p className="text-center text-xs text-[var(--faint)]">
          {guideOpen
            ? "Timer dijeda sementara panduan terbuka"
            : "Tekan ikon (i) kapan saja untuk melihat panduan umum · Esc untuk selesai"}
        </p>

        {guideOpen && (
          <MathGuideModal
            operation={currentQuestion.operation}
            onClose={closeGuide}
          />
        )}
      </div>
    );
  }

  // ── RESULT VIEW ────────────────────────────────────────────────────────
  if (phase === "RESULT") {
    return (
      <div className="space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              href="/math"
              className="mb-1 inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--text)]"
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Semua kategori</span>
            </Link>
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Analisis per soal
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={openGuide}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] px-3 text-xs font-medium text-[var(--muted)] hover:bg-[var(--raised)] hover:text-[var(--text)]"
              >
                <Info aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Panduan</span>
              </button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPhase("SETUP")}
                className="h-8 px-2.5 text-xs"
              >
                Ubah pengaturan
              </Button>
            </div>
          </div>
          <MathAttemptList attempts={attempts} />
        </section>

        {guideOpen && (
          <MathGuideModal operation={operation} onClose={closeGuide} />
        )}
      </div>
    );
  }

  // ── SETUP VIEW ─────────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link
            href="/math"
            className="mb-1 inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Semua kategori</span>
          </Link>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            {MATH_OPERATION_LABELS[operation]}
          </h1>
        </div>

        <button
          type="button"
          onClick={openGuide}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--control)] px-3.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
        >
          <Info aria-hidden="true" className="h-4 w-4" />
          <span>Panduan</span>
        </button>
      </div>

      <section className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        {/* Basic ops: Template focus 1..10 & right digits */}
        {isBasicOp && (
          <>
            <div className="space-y-2">
              <h2 className="text-xs font-medium text-[var(--muted)]">
                Template angka fokus
              </h2>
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
                {FOCUS_NUMBERS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={focusNumber === n}
                    onClick={() => setFocusNumber(n)}
                    className={`num inline-flex min-h-9 min-w-10 items-center justify-center rounded-lg border px-2 text-xs font-medium transition-colors ${
                      focusNumber === n
                        ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {operation !== "MIXED"
                      ? `${MATH_OPERATION_SYMBOLS[operation]}${n}`
                      : n}
                  </button>
                ))}
              </div>
            </div>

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
            </div>
          </>
        )}

        {/* Percent focus */}
        {operation === "PERCENT" && (
          <div className="space-y-2">
            <h2 className="text-xs font-medium text-[var(--muted)]">
              Fokus persen
            </h2>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={focusNumber === null}
                onClick={() => setFocusNumber(null)}
                className={`min-h-9 rounded-lg border px-3 text-xs font-medium ${
                  focusNumber === null
                    ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)]"
                }`}
              >
                Acak
              </button>
              {KEY_PERCENTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={focusNumber === p}
                  onClick={() => setFocusNumber(p)}
                  className={`num min-h-9 rounded-lg border px-3 text-xs font-medium ${
                    focusNumber === p
                      ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)]"
                  }`}
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Fraction / Negative sub-operation */}
        {(operation === "FRACTION" || operation === "NEGATIVE") && (
          <div className="space-y-2">
            <h2 className="text-xs font-medium text-[var(--muted)]">
              Operasi
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(operation === "FRACTION"
                ? (["MIXED", "ADD", "SUB", "MUL", "DIV"] as const)
                : (["MIXED", "ADD", "SUB", "MUL"] as const)
              ).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  aria-pressed={subOperation === sub}
                  onClick={() => setSubOperation(sub)}
                  className={`min-h-9 rounded-lg border px-3 text-xs font-medium ${
                    subOperation === sub
                      ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)]"
                  }`}
                >
                  {sub === "MIXED" ? "Campuran" : MATH_OPERATION_LABELS[sub]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Fraction denominator focus */}
        {operation === "FRACTION" && (
          <div className="space-y-2">
            <h2 className="text-xs font-medium text-[var(--muted)]">
              Fokus penyebut kiri
            </h2>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={focusNumber === null}
                onClick={() => setFocusNumber(null)}
                className={`min-h-9 rounded-lg border px-3 text-xs font-medium ${
                  focusNumber === null
                    ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)]"
                }`}
              >
                Acak
              </button>
              {FRACTION_DENS.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={focusNumber === d}
                  onClick={() => setFocusNumber(d)}
                  className={`num min-h-9 rounded-lg border px-3 text-xs font-medium ${
                    focusNumber === d
                      ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--ground)] text-[var(--muted)]"
                  }`}
                >
                  /{d}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Powers mode */}
        {operation === "POWERS" && (
          <div className="space-y-2">
            <h2 className="text-xs font-medium text-[var(--muted)]">
              Fokus pangkat / akar
            </h2>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-1">
              {(
                [
                  { key: "MIXED", label: "Campuran" },
                  { key: "SQ", label: "Pangkat (n²)" },
                  { key: "SQRT", label: "Akar (√n)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={powersMode === opt.key}
                  onClick={() => setPowersMode(opt.key)}
                  className={`h-9 rounded-md border text-xs font-medium ${
                    powersMode === opt.key
                      ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                      : "border-transparent text-[var(--muted)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Session target */}
        <div className="space-y-2">
          <h2 className="text-xs font-medium text-[var(--muted)]">
            Target sesi
          </h2>
          <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-1">
            <button
              type="button"
              aria-pressed={mode === "COUNT" && targetCount === 10}
              onClick={() => {
                setMode("COUNT");
                setTargetCount(10);
              }}
              className={`h-9 rounded-md border text-xs font-medium ${
                mode === "COUNT" && targetCount === 10
                  ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-transparent text-[var(--muted)]"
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
              className={`h-9 rounded-md border text-xs font-medium ${
                mode === "COUNT" && targetCount === 20
                  ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-transparent text-[var(--muted)]"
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
              className={`h-9 rounded-md border text-xs font-medium ${
                mode === "TIMED"
                  ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-transparent text-[var(--muted)]"
              }`}
            >
              60 detik
            </button>
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--rule)] pt-4">
          <Button
            type="button"
            onClick={() => startSession()}
            className="h-10 px-6"
          >
            <Play aria-hidden="true" className="h-4 w-4" />
            <span>Mulai latihan</span>
          </Button>
        </div>
      </section>

      {guideOpen && (
        <MathGuideModal operation={operation} onClose={closeGuide} />
      )}
    </div>
  );
}

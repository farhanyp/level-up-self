import {
  computeOperationStats,
  computeWeakSpots,
  summarizeSessionAttempts,
  verifyAttemptServerSide,
  type MathAttemptOperation,
  type MathAttemptRecord,
  type MathOperationStat,
  type MathOperationValue,
  type MathRightDigits,
  type MathSessionModeValue,
  type MathWeakSpot,
} from "@/lib/math-engine";
import type { ParsedSaveMathSessionInput } from "@/lib/math-schemas";
import { getActiveDate } from "@/lib/quest-dates";
import {
  createMathSessionRecord,
  deleteMathSessionForUser,
  findRecentMathAttempts,
  findRecentMathSessions,
} from "@/repositories/math.repository";
import { findUserProfile } from "@/repositories/user.repository";

export interface MathAttemptDTO extends MathAttemptRecord {
  id: string;
}

export interface MathSessionDTO {
  id: string;
  operation: MathOperationValue;
  focusNumber: number | null;
  rightDigits: MathRightDigits;
  mode: MathSessionModeValue;
  targetValue: number;
  totalAnswered: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
  durationMs: number;
  avgMsPerItem: number;
  activeDate: string;
  createdAtIso: string;
  attempts: MathAttemptDTO[];
}

export interface MathPageDTO {
  activeDate: string;
  totalSessions: number;
  totalAttempts: number;
  overallAccuracyPct: number;
  overallAvgMs: number;
  bestAvgMs: number | null;
  operationStats: MathOperationStat[];
  weakSpots: MathWeakSpot[];
  sessions: MathSessionDTO[];
}

function toSessionDTO(
  row: Awaited<ReturnType<typeof findRecentMathSessions>>[number]
): MathSessionDTO {
  const accuracyPct =
    row.totalAnswered > 0
      ? Math.round((row.correctCount / row.totalAnswered) * 100)
      : 0;
  return {
    id: row.id,
    operation: row.operation as MathOperationValue,
    focusNumber: row.focusNumber,
    rightDigits: (row.rightDigits === 2 ? 2 : 1) as MathRightDigits,
    mode: row.mode as MathSessionModeValue,
    targetValue: row.targetValue,
    totalAnswered: row.totalAnswered,
    correctCount: row.correctCount,
    wrongCount: row.wrongCount,
    accuracyPct,
    durationMs: row.durationMs,
    avgMsPerItem: row.avgMsPerItem,
    activeDate: row.activeDate,
    createdAtIso: row.createdAt.toISOString(),
    attempts: row.attempts.map((a) => ({
      id: a.id,
      operation: a.operation as MathAttemptOperation,
      subOperation: a.subOperation,
      promptText: a.promptText,
      leftOperand: a.leftOperand,
      leftDen: a.leftDen,
      rightOperand: a.rightOperand,
      rightDen: a.rightDen,
      correctAnswer: a.correctAnswer,
      correctDen: a.correctDen,
      userAnswer: a.userAnswer,
      userDen: a.userDen,
      isCorrect: a.isCorrect,
      responseMs: a.responseMs,
    })),
  };
}

/**
 * Persists a finished drill session and every individual attempt (case)
 * after verifying answers server-side.
 */
export async function saveMathSession(
  userId: string,
  data: ParsedSaveMathSessionInput
): Promise<MathSessionDTO> {
  const user = await findUserProfile(userId);
  const activeDate = getActiveDate(
    new Date(),
    user.timezone,
    user.dailyResetHour
  );

  const normalizedAttempts: MathAttemptRecord[] = data.attempts.map((a) => {
    const verified = verifyAttemptServerSide(a);
    return {
      operation: a.operation,
      subOperation: a.subOperation ?? null,
      promptText: a.promptText ?? null,
      leftOperand: a.leftOperand,
      leftDen: a.leftDen ?? null,
      rightOperand: a.rightOperand,
      rightDen: a.rightDen ?? null,
      correctAnswer: verified.correctAnswer,
      correctDen: verified.correctDen,
      userAnswer: a.userAnswer,
      userDen: a.userDen ?? null,
      isCorrect: verified.isCorrect,
      responseMs: a.responseMs,
    };
  });

  const summary = summarizeSessionAttempts(normalizedAttempts, data.durationMs);

  const created = await createMathSessionRecord({
    userId,
    operation: data.operation,
    focusNumber: data.focusNumber,
    rightDigits: data.rightDigits,
    mode: data.mode,
    targetValue: data.targetValue,
    totalAnswered: summary.totalAnswered,
    correctCount: summary.correctCount,
    wrongCount: summary.wrongCount,
    durationMs: summary.durationMs,
    avgMsPerItem: summary.avgMsPerItem,
    activeDate,
    attempts: {
      create: normalizedAttempts.map((a) => ({
        userId,
        operation: a.operation,
        subOperation: a.subOperation ?? null,
        promptText: a.promptText ?? null,
        leftOperand: a.leftOperand,
        leftDen: a.leftDen ?? null,
        rightOperand: a.rightOperand,
        rightDen: a.rightDen ?? null,
        correctAnswer: a.correctAnswer,
        correctDen: a.correctDen ?? null,
        userAnswer: a.userAnswer,
        userDen: a.userDen ?? null,
        isCorrect: a.isCorrect,
        responseMs: a.responseMs,
      })),
    },
  });

  return toSessionDTO(created);
}

export async function deleteMathSession(userId: string, sessionId: string) {
  return deleteMathSessionForUser(sessionId, userId);
}

export async function getMathPageData(
  userId: string,
  activeDate: string
): Promise<MathPageDTO> {
  const [sessionRows, attemptRows] = await Promise.all([
    findRecentMathSessions(userId, 25),
    findRecentMathAttempts(userId, 600),
  ]);

  const typedAttempts = attemptRows.map((a) => ({
    operation: a.operation as MathAttemptOperation,
    subOperation: a.subOperation,
    promptText: a.promptText,
    leftOperand: a.leftOperand,
    leftDen: a.leftDen,
    rightOperand: a.rightOperand,
    rightDen: a.rightDen,
    correctAnswer: a.correctAnswer,
    correctDen: a.correctDen,
    isCorrect: a.isCorrect,
    responseMs: a.responseMs,
  }));

  const totalAttempts = typedAttempts.length;
  const totalCorrect = typedAttempts.filter((a) => a.isCorrect).length;
  const totalMs = typedAttempts.reduce((sum, a) => sum + a.responseMs, 0);

  const sessions = sessionRows.map(toSessionDTO);
  const completedWithAccuracy = sessions.filter(
    (s) => s.totalAnswered > 0 && s.accuracyPct >= 80
  );
  const bestAvgMs =
    completedWithAccuracy.length > 0
      ? Math.min(...completedWithAccuracy.map((s) => s.avgMsPerItem))
      : null;

  return {
    activeDate,
    totalSessions: sessions.length,
    totalAttempts,
    overallAccuracyPct:
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0,
    overallAvgMs: totalAttempts > 0 ? Math.round(totalMs / totalAttempts) : 0,
    bestAvgMs,
    operationStats: computeOperationStats(typedAttempts),
    weakSpots: computeWeakSpots(typedAttempts, 8),
    sessions,
  };
}

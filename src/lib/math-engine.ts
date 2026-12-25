export type BaseMathOperation = "ADD" | "SUB" | "MUL" | "DIV";
export type MathOperationValue = BaseMathOperation | "MIXED";
export type MathSessionModeValue = "COUNT" | "TIMED";
export type MathRightDigits = 1 | 2;

export const BASE_MATH_OPERATIONS: BaseMathOperation[] = [
  "ADD",
  "SUB",
  "MUL",
  "DIV",
];

export const MATH_OPERATION_LABELS: Record<MathOperationValue, string> = {
  ADD: "Penjumlahan",
  SUB: "Pengurangan",
  MUL: "Perkalian",
  DIV: "Pembagian",
  MIXED: "Campuran",
};

export const MATH_OPERATION_SYMBOLS: Record<BaseMathOperation, string> = {
  ADD: "+",
  SUB: "−",
  MUL: "×",
  DIV: "÷",
};

export interface MathQuestion {
  key: string;
  operation: BaseMathOperation;
  leftOperand: number;
  rightOperand: number;
  correctAnswer: number;
}

export interface MathAttemptRecord {
  operation: BaseMathOperation;
  leftOperand: number;
  rightOperand: number;
  correctAnswer: number;
  userAnswer: number;
  isCorrect: boolean;
  responseMs: number;
}

export interface MathOperationStat {
  operation: BaseMathOperation;
  totalAttempts: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
  avgMs: number;
}

export interface MathWeakSpot {
  key: string;
  operation: BaseMathOperation;
  leftOperand: number;
  rightOperand: number;
  correctAnswer: number;
  attempts: number;
  wrongCount: number;
  accuracyPct: number;
  avgMs: number;
}

function randomInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function makeQuestionKey(
  operation: BaseMathOperation,
  leftOperand: number,
  rightOperand: number
): string {
  return `${operation}:${leftOperand}:${rightOperand}`;
}

export function formatMathExpression(
  operation: BaseMathOperation,
  leftOperand: number,
  rightOperand: number
): string {
  return `${leftOperand} ${MATH_OPERATION_SYMBOLS[operation]} ${rightOperand}`;
}

export function computeExpectedAnswer(
  operation: BaseMathOperation,
  leftOperand: number,
  rightOperand: number
): number {
  switch (operation) {
    case "ADD":
      return leftOperand + rightOperand;
    case "SUB":
      return leftOperand - rightOperand;
    case "MUL":
      return leftOperand * rightOperand;
    case "DIV":
      return leftOperand / rightOperand;
  }
}

export function formatTemplateLabel(
  operation: MathOperationValue,
  focusNumber: number | null,
  rightDigits: MathRightDigits
): string {
  const opLabel = MATH_OPERATION_LABELS[operation];
  const scope =
    focusNumber === null
      ? "Acak"
      : operation === "MIXED"
        ? `Fokus ${focusNumber}`
        : `${MATH_OPERATION_SYMBOLS[operation]} ${focusNumber}`;
  return `${opLabel} · ${scope} · ${rightDigits} digit`;
}

export function formatSecondsShort(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0,0 dtk";
  const secs = ms / 1000;
  if (secs >= 60) {
    const m = Math.floor(secs / 60);
    const s = Math.round(secs % 60);
    return `${m} mnt ${s} dtk`;
  }
  return `${secs.toFixed(1).replace(".", ",")} dtk`;
}

/**
 * Generates a single arithmetic question according to the user's rules:
 * - Base operand (focus): 1..10 (fixed when `focusNumber` is 1..10, random otherwise)
 * - Right digits = 1: second operand in 1..10
 * - Right digits = 2: ADD/SUB/MUL use 10..99; DIV stays approachable (divisor 2..10, quotient 2..15)
 * - SUB is guaranteed non-negative; DIV is always an exact integer quotient.
 */
export function generateMathQuestion(
  config: {
    operation: MathOperationValue;
    focusNumber: number | null;
    rightDigits: MathRightDigits;
  },
  opts?: { rng?: () => number; avoidKey?: string | null }
): MathQuestion {
  const rng = opts?.rng ?? Math.random;
  const avoidKey = opts?.avoidKey ?? null;

  for (let attempt = 0; attempt < 24; attempt++) {
    const op: BaseMathOperation =
      config.operation === "MIXED"
        ? BASE_MATH_OPERATIONS[randomInt(0, BASE_MATH_OPERATIONS.length - 1, rng)]
        : config.operation;

    const base =
      config.focusNumber !== null ? config.focusNumber : randomInt(1, 10, rng);

    let leftOperand: number;
    let rightOperand: number;

    if (op === "ADD") {
      leftOperand = base;
      rightOperand =
        config.rightDigits === 1 ? randomInt(1, 10, rng) : randomInt(10, 99, rng);
    } else if (op === "SUB") {
      if (config.rightDigits === 1) {
        if (config.focusNumber !== null) {
          // Keep template focus on the subtrahend (e.g., 12 − 7 = 5, never negative)
          const quotient = randomInt(1, 10, rng);
          leftOperand = base + quotient;
          rightOperand = base;
        } else {
          const other = randomInt(1, 10, rng);
          leftOperand = Math.max(base, other);
          rightOperand = Math.min(base, other);
        }
      } else {
        leftOperand = randomInt(10, 99, rng);
        rightOperand = base;
      }
    } else if (op === "MUL") {
      leftOperand = base;
      rightOperand =
        config.rightDigits === 1 ? randomInt(1, 10, rng) : randomInt(10, 99, rng);
    } else {
      // DIV: always exact integer; keep 2-digit mode approachable (quotient 2..15, divisor 2..10)
      if (config.focusNumber !== null) {
        const divisor = base;
        const quotient =
          config.rightDigits === 1 ? randomInt(1, 10, rng) : randomInt(2, 15, rng);
        leftOperand = divisor * quotient;
        rightOperand = divisor;
      } else {
        const divisor =
          config.rightDigits === 1 ? randomInt(1, 10, rng) : randomInt(2, 10, rng);
        const quotient =
          config.rightDigits === 1 ? randomInt(1, 10, rng) : randomInt(2, 15, rng);
        leftOperand = divisor * quotient;
        rightOperand = divisor;
      }
    }

    const key = makeQuestionKey(op, leftOperand, rightOperand);
    if (key === avoidKey && attempt < 23) continue;

    return {
      key,
      operation: op,
      leftOperand,
      rightOperand,
      correctAnswer: computeExpectedAnswer(op, leftOperand, rightOperand),
    };
  }

  // Unreachable fallback satisfying TypeScript
  return {
    key: makeQuestionKey("ADD", 1, 1),
    operation: "ADD",
    leftOperand: 1,
    rightOperand: 1,
    correctAnswer: 2,
  };
}

/**
 * Builds a shuffled 10-question full-table deck when a fixed template (1..10)
 * and 1-digit mode are selected with a single operation.
 */
export function generateTemplateDeck(
  operation: BaseMathOperation,
  focusNumber: number,
  rng: () => number = Math.random
): MathQuestion[] {
  const items: MathQuestion[] = [];
  for (let n = 1; n <= 10; n++) {
    let leftOperand: number;
    let rightOperand: number;

    if (operation === "ADD") {
      leftOperand = focusNumber;
      rightOperand = n;
    } else if (operation === "SUB") {
      leftOperand = focusNumber + n;
      rightOperand = focusNumber;
    } else if (operation === "MUL") {
      leftOperand = focusNumber;
      rightOperand = n;
    } else {
      leftOperand = focusNumber * n;
      rightOperand = focusNumber;
    }

    items.push({
      key: makeQuestionKey(operation, leftOperand, rightOperand),
      operation,
      leftOperand,
      rightOperand,
      correctAnswer: computeExpectedAnswer(operation, leftOperand, rightOperand),
    });
  }
  return shuffle(items, rng);
}

/**
 * Aggregates per-operation accuracy and average response speed across attempts.
 */
export function computeOperationStats(
  attempts: Pick<
    MathAttemptRecord,
    "operation" | "isCorrect" | "responseMs"
  >[]
): MathOperationStat[] {
  const map = new Map<
    BaseMathOperation,
    { total: number; correct: number; wrong: number; totalMs: number }
  >();

  for (const op of BASE_MATH_OPERATIONS) {
    map.set(op, { total: 0, correct: 0, wrong: 0, totalMs: 0 });
  }

  for (const a of attempts) {
    const bucket = map.get(a.operation);
    if (!bucket) continue;
    bucket.total += 1;
    if (a.isCorrect) bucket.correct += 1;
    else bucket.wrong += 1;
    bucket.totalMs += Math.max(0, a.responseMs);
  }

  return BASE_MATH_OPERATIONS.map((operation) => {
    const b = map.get(operation)!;
    return {
      operation,
      totalAttempts: b.total,
      correctCount: b.correct,
      wrongCount: b.wrong,
      accuracyPct:
        b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0,
      avgMs: b.total > 0 ? Math.round(b.totalMs / b.total) : 0,
    };
  });
}

/**
 * Identifies the weakest math facts (most wrong, then lowest accuracy, then slowest).
 */
export function computeWeakSpots(
  attempts: Pick<
    MathAttemptRecord,
    "operation" | "leftOperand" | "rightOperand" | "correctAnswer" | "isCorrect" | "responseMs"
  >[],
  limit = 6
): MathWeakSpot[] {
  const map = new Map<
    string,
    {
      key: string;
      operation: BaseMathOperation;
      leftOperand: number;
      rightOperand: number;
      correctAnswer: number;
      attempts: number;
      wrongCount: number;
      totalMs: number;
    }
  >();

  for (const a of attempts) {
    const key = makeQuestionKey(a.operation, a.leftOperand, a.rightOperand);
    const existing = map.get(key) ?? {
      key,
      operation: a.operation,
      leftOperand: a.leftOperand,
      rightOperand: a.rightOperand,
      correctAnswer: a.correctAnswer,
      attempts: 0,
      wrongCount: 0,
      totalMs: 0,
    };
    existing.attempts += 1;
    if (!a.isCorrect) existing.wrongCount += 1;
    existing.totalMs += Math.max(0, a.responseMs);
    map.set(key, existing);
  }

  return [...map.values()]
    .filter((item) => item.wrongCount > 0)
    .map((item) => ({
      key: item.key,
      operation: item.operation,
      leftOperand: item.leftOperand,
      rightOperand: item.rightOperand,
      correctAnswer: item.correctAnswer,
      attempts: item.attempts,
      wrongCount: item.wrongCount,
      accuracyPct: Math.round(
        ((item.attempts - item.wrongCount) / item.attempts) * 100
      ),
      avgMs: Math.round(item.totalMs / item.attempts),
    }))
    .sort(
      (a, b) =>
        b.wrongCount - a.wrongCount ||
        a.accuracyPct - b.accuracyPct ||
        b.avgMs - a.avgMs
    )
    .slice(0, limit);
}

export function summarizeSessionAttempts(
  attempts: MathAttemptRecord[],
  fallbackDurationMs = 0
): {
  totalAnswered: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
  durationMs: number;
  avgMsPerItem: number;
} {
  const totalAnswered = attempts.length;
  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const wrongCount = totalAnswered - correctCount;
  const sumMs = attempts.reduce((acc, a) => acc + Math.max(0, a.responseMs), 0);
  const durationMs = Math.max(fallbackDurationMs, sumMs);
  return {
    totalAnswered,
    correctCount,
    wrongCount,
    accuracyPct:
      totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0,
    durationMs,
    avgMsPerItem:
      totalAnswered > 0 ? Math.round(sumMs / totalAnswered) : 0,
  };
}

export type BaseMathOperation = "ADD" | "SUB" | "MUL" | "DIV";
export type MathOperationValue =
  | BaseMathOperation
  | "MIXED"
  | "PERCENT"
  | "FRACTION"
  | "CONVERSION"
  | "ORDER"
  | "NEGATIVE"
  | "POWERS";
export type MathAttemptOperation = Exclude<MathOperationValue, "MIXED">;
export type MathSessionModeValue = "COUNT" | "TIMED";
export type MathRightDigits = 1 | 2;
export type MathCategorySlug =
  | "add"
  | "sub"
  | "mul"
  | "div"
  | "mixed"
  | "percent"
  | "fraction"
  | "conversion"
  | "order"
  | "negative"
  | "powers";

export const BASE_MATH_OPERATIONS: BaseMathOperation[] = [
  "ADD",
  "SUB",
  "MUL",
  "DIV",
];

export const ATTEMPT_MATH_OPERATIONS: MathAttemptOperation[] = [
  "ADD",
  "SUB",
  "MUL",
  "DIV",
  "PERCENT",
  "FRACTION",
  "CONVERSION",
  "ORDER",
  "NEGATIVE",
  "POWERS",
];

export const MATH_OPERATION_LABELS: Record<MathOperationValue, string> = {
  ADD: "Penjumlahan",
  SUB: "Pengurangan",
  MUL: "Perkalian",
  DIV: "Pembagian",
  MIXED: "Campuran",
  PERCENT: "Persen",
  FRACTION: "Pecahan",
  CONVERSION: "Konversi",
  ORDER: "KABATAKU",
  NEGATIVE: "Bilangan Negatif",
  POWERS: "Pangkat & Akar",
};

export const MATH_OPERATION_SYMBOLS: Record<BaseMathOperation, string> = {
  ADD: "+",
  SUB: "−",
  MUL: "×",
  DIV: "÷",
};

export interface MathCategoryMeta {
  slug: MathCategorySlug;
  operation: MathOperationValue;
  label: string;
  shortDesc: string;
  symbol: string;
}

export const MATH_CATEGORIES: MathCategoryMeta[] = [
  { slug: "add", operation: "ADD", label: "Penjumlahan", shortDesc: "Dasar 1–10 & 2 digit", symbol: "+" },
  { slug: "sub", operation: "SUB", label: "Pengurangan", shortDesc: "Hasil tidak negatif", symbol: "−" },
  { slug: "mul", operation: "MUL", label: "Perkalian", shortDesc: "Tabel 1–10 & 2 digit", symbol: "×" },
  { slug: "div", operation: "DIV", label: "Pembagian", shortDesc: "Hasil bulat ringan", symbol: "÷" },
  { slug: "mixed", operation: "MIXED", label: "Campuran", shortDesc: "Acak + − × ÷", symbol: "+−" },
  { slug: "percent", operation: "PERCENT", label: "Persen", shortDesc: "Persen inti hasil bulat", symbol: "%" },
  { slug: "fraction", operation: "FRACTION", label: "Pecahan", shortDesc: "Pecahan bersusun asli", symbol: "a/b" },
  { slug: "conversion", operation: "CONVERSION", label: "Konversi", shortDesc: "Pecahan ke persen (%)", symbol: "↔%" },
  { slug: "order", operation: "ORDER", label: "KABATAKU", shortDesc: "Urutan kali & kurung", symbol: "( )" },
  { slug: "negative", operation: "NEGATIVE", label: "Bilangan Negatif", shortDesc: "Operasi tanda plus/minus", symbol: "±" },
  { slug: "powers", operation: "POWERS", label: "Pangkat & Akar", shortDesc: "Kuadrat & akar 1–15", symbol: "x²" },
];

export function getCategoryBySlug(slug: string): MathCategoryMeta | null {
  return MATH_CATEGORIES.find((c) => c.slug === slug) ?? null;
}

export function getSlugByOperation(op: MathOperationValue): MathCategorySlug {
  return MATH_CATEGORIES.find((c) => c.operation === op)?.slug ?? "mul";
}

export interface MathQuestion {
  key: string;
  operation: MathAttemptOperation;
  subOperation?: string | null;
  promptText?: string | null;
  leftOperand: number;
  leftDen?: number | null;
  rightOperand: number;
  rightDen?: number | null;
  correctAnswer: number;
  correctDen?: number | null;
}

export interface MathAttemptRecord {
  operation: MathAttemptOperation;
  subOperation?: string | null;
  promptText?: string | null;
  leftOperand: number;
  leftDen?: number | null;
  rightOperand: number;
  rightDen?: number | null;
  correctAnswer: number;
  correctDen?: number | null;
  userAnswer: number;
  userDen?: number | null;
  isCorrect: boolean;
  responseMs: number;
}

export interface MathOperationStat {
  operation: MathAttemptOperation;
  totalAttempts: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
  avgMs: number;
}

export interface MathWeakSpot {
  key: string;
  operation: MathAttemptOperation;
  subOperation: string | null;
  promptText: string | null;
  leftOperand: number;
  leftDen: number | null;
  rightOperand: number;
  rightDen: number | null;
  correctAnswer: number;
  correctDen: number | null;
  attempts: number;
  wrongCount: number;
  accuracyPct: number;
  avgMs: number;
}

export const KEY_PERCENTS = [5, 10, 15, 20, 25, 50, 75] as const;

const PERCENT_BASE_STEP: Record<number, number> = {
  5: 20,
  10: 10,
  15: 20,
  20: 5,
  25: 4,
  50: 2,
  75: 4,
};

const CONVERSION_BANK: { num: number; den: number; pct: number }[] = [
  { num: 1, den: 2, pct: 50 },
  { num: 1, den: 4, pct: 25 },
  { num: 3, den: 4, pct: 75 },
  { num: 1, den: 5, pct: 20 },
  { num: 2, den: 5, pct: 40 },
  { num: 3, den: 5, pct: 60 },
  { num: 4, den: 5, pct: 80 },
  { num: 1, den: 10, pct: 10 },
  { num: 3, den: 10, pct: 30 },
  { num: 7, den: 10, pct: 70 },
  { num: 9, den: 10, pct: 90 },
  { num: 1, den: 20, pct: 5 },
  { num: 3, den: 20, pct: 15 },
  { num: 1, den: 25, pct: 4 },
  { num: 1, den: 50, pct: 2 },
];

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

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(a * b) / gcd(a, b);
}

export function simplifyFraction(
  numerator: number,
  denominator: number
): { num: number; den: number } {
  if (denominator === 0) return { num: numerator, den: 1 };
  const sign = denominator < 0 ? -1 : 1;
  const n = numerator * sign;
  const d = Math.abs(denominator);
  if (n === 0) return { num: 0, den: 1 };
  const divisor = gcd(n, d);
  return { num: n / divisor, den: d / divisor };
}

export function computeFractionAnswer(
  subOp: BaseMathOperation,
  n1: number,
  d1: number,
  n2: number,
  d2: number
): { num: number; den: number } {
  if (subOp === "ADD") return simplifyFraction(n1 * d2 + n2 * d1, d1 * d2);
  if (subOp === "SUB") return simplifyFraction(n1 * d2 - n2 * d1, d1 * d2);
  if (subOp === "MUL") return simplifyFraction(n1 * n2, d1 * d2);
  return simplifyFraction(n1 * d2, d1 * n2);
}

export function makeQuestionKey(
  operation: MathAttemptOperation,
  leftOperand: number,
  rightOperand: number,
  extra?: {
    subOperation?: string | null;
    leftDen?: number | null;
    rightDen?: number | null;
    promptText?: string | null;
  }
): string {
  if (extra?.promptText) return `${operation}:${extra.promptText}`;
  if (extra?.leftDen || extra?.rightDen) {
    return `${operation}:${extra.subOperation ?? ""}:${leftOperand}/${extra.leftDen ?? 1}:${rightOperand}/${extra.rightDen ?? 1}`;
  }
  return `${operation}:${extra?.subOperation ?? ""}:${leftOperand}:${rightOperand}`;
}

export function formatMathExpression(
  operation: MathAttemptOperation,
  leftOperand: number,
  rightOperand: number,
  opts?: { subOperation?: string | null; promptText?: string | null; leftDen?: number | null; rightDen?: number | null }
): string {
  if (opts?.promptText) return opts.promptText;
  if (operation === "PERCENT") return `${leftOperand}% × ${rightOperand}`;
  if (operation === "CONVERSION") return `${leftOperand}/${opts?.leftDen ?? 1} → %`;
  if (operation === "FRACTION") {
    const sym = MATH_OPERATION_SYMBOLS[(opts?.subOperation as BaseMathOperation) ?? "ADD"] ?? "+";
    return `${leftOperand}/${opts?.leftDen ?? 1} ${sym} ${rightOperand}/${opts?.rightDen ?? 1}`;
  }
  if (operation === "POWERS") {
    return opts?.subOperation === "SQRT" ? `√${leftOperand}` : `${leftOperand}²`;
  }
  const baseOp =
    operation === "NEGATIVE"
      ? ((opts?.subOperation as BaseMathOperation) ?? "ADD")
      : (operation as BaseMathOperation);
  const sym = MATH_OPERATION_SYMBOLS[baseOp] ?? "+";
  const rightStr = rightOperand < 0 ? `(${rightOperand})` : String(rightOperand);
  return `${leftOperand} ${sym} ${rightStr}`.replace(/-/g, "−");
}

export function computeExpectedAnswer(
  operation: MathAttemptOperation,
  leftOperand: number,
  rightOperand: number,
  subOperation?: string | null
): number {
  if (operation === "PERCENT") return Math.round((leftOperand * rightOperand) / 100);
  if (operation === "CONVERSION") return rightOperand; // stored expected %
  if (operation === "POWERS") {
    return subOperation === "SQRT" ? Math.round(Math.sqrt(leftOperand)) : leftOperand * leftOperand;
  }
  const op =
    operation === "NEGATIVE"
      ? ((subOperation as BaseMathOperation) ?? "ADD")
      : (operation as BaseMathOperation);
  switch (op) {
    case "ADD":
      return leftOperand + rightOperand;
    case "SUB":
      return leftOperand - rightOperand;
    case "MUL":
      return leftOperand * rightOperand;
    case "DIV":
      return rightOperand !== 0 ? leftOperand / rightOperand : 0;
  }
}

/**
 * Re-computes correctness server-side for persisted attempts.
 * For `ORDER` expressions (which store `promptText`), evaluates safely without `eval`.
 */
export function verifyAttemptServerSide(a: MathAttemptRecord): {
  correctAnswer: number;
  correctDen: number | null;
  isCorrect: boolean;
} {
  if (a.operation === "FRACTION") {
    const subOp = (a.subOperation as BaseMathOperation) || "ADD";
    const simplified = computeFractionAnswer(
      subOp,
      a.leftOperand,
      a.leftDen ?? 1,
      a.rightOperand,
      a.rightDen ?? 1
    );
    const userDen = a.userDen ?? 1;
    const isCorrect = a.userAnswer === simplified.num && userDen === simplified.den;
    return {
      correctAnswer: simplified.num,
      correctDen: simplified.den,
      isCorrect,
    };
  }
  if (a.operation === "CONVERSION") {
    const den = a.leftDen ?? 1;
    const expectedPct = Math.round((a.leftOperand / den) * 100);
    return {
      correctAnswer: expectedPct,
      correctDen: null,
      isCorrect: a.userAnswer === expectedPct,
    };
  }
  if (a.operation === "ORDER") {
    const expected = evalOrderPrompt(a.promptText ?? "") ?? a.correctAnswer;
    return {
      correctAnswer: expected,
      correctDen: null,
      isCorrect: a.userAnswer === expected,
    };
  }
  const expected = computeExpectedAnswer(
    a.operation,
    a.leftOperand,
    a.rightOperand,
    a.subOperation
  );
  return {
    correctAnswer: expected,
    correctDen: null,
    isCorrect: a.userAnswer === expected,
  };
}

function evalOrderPrompt(prompt: string): number | null {
  const clean = prompt.replace(/−/g, "-").replace(/×/g, "*").trim();
  const paren = /^\((\d+)\s*([+-])\s*(\d+)\)\s*\*\s*(\d+)$/.exec(clean);
  if (paren) {
    const [, a, op, b, c] = paren;
    return (op === "+" ? Number(a) + Number(b) : Number(a) - Number(b)) * Number(c);
  }
  const mulRight = /^(\d+)\s*([+-])\s*(\d+)\s*\*\s*(\d+)$/.exec(clean);
  if (mulRight) {
    const [, a, op, b, c] = mulRight;
    return op === "+"
      ? Number(a) + Number(b) * Number(c)
      : Number(a) - Number(b) * Number(c);
  }
  const mulLeft = /^(\d+)\s*\*\s*(\d+)\s*([+-])\s*(\d+)$/.exec(clean);
  if (mulLeft) {
    const [, a, b, op, c] = mulLeft;
    return op === "+"
      ? Number(a) * Number(b) + Number(c)
      : Number(a) * Number(b) - Number(c);
  }
  return null;
}

export function formatTemplateLabel(
  operation: MathOperationValue,
  focusNumber: number | null,
  rightDigits: MathRightDigits
): string {
  const opLabel = MATH_OPERATION_LABELS[operation];
  if (operation === "PERCENT") {
    return `${opLabel} · ${focusNumber !== null ? `${focusNumber}%` : "Acak"}`;
  }
  if (operation === "FRACTION") {
    return `${opLabel} · ${focusNumber !== null ? `/${focusNumber}` : "Acak"}`;
  }
  if (operation === "CONVERSION" || operation === "ORDER" || operation === "NEGATIVE" || operation === "POWERS") {
    return opLabel;
  }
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

export interface GenerateQuestionConfig {
  operation: MathOperationValue;
  focusNumber: number | null;
  rightDigits: MathRightDigits;
  subOperation?: BaseMathOperation | "MIXED";
  powersMode?: "MIXED" | "SQ" | "SQRT";
}

function generateOneQuestion(
  config: GenerateQuestionConfig,
  rng: () => number
): MathQuestion {
  const op = config.operation;

  if (op === "PERCENT") {
    const pct =
      config.focusNumber !== null && KEY_PERCENTS.includes(config.focusNumber as (typeof KEY_PERCENTS)[number])
        ? config.focusNumber
        : KEY_PERCENTS[randomInt(0, KEY_PERCENTS.length - 1, rng)];
    const step = PERCENT_BASE_STEP[pct] ?? 10;
    const maxMult = Math.max(2, Math.floor(200 / step));
    const base = step * randomInt(1, maxMult, rng);
    const ans = Math.round((pct * base) / 100);
    return {
      key: makeQuestionKey("PERCENT", pct, base),
      operation: "PERCENT",
      leftOperand: pct,
      rightOperand: base,
      correctAnswer: ans,
    };
  }

  if (op === "FRACTION") {
    const subOp: BaseMathOperation =
      !config.subOperation || config.subOperation === "MIXED"
        ? BASE_MATH_OPERATIONS[randomInt(0, 3, rng)]
        : config.subOperation;
    const d1 =
      config.focusNumber !== null && config.focusNumber >= 2 && config.focusNumber <= 10
        ? config.focusNumber
        : randomInt(2, 8, rng);
    const d2 = randomInt(2, 8, rng);
    let n1 = randomInt(1, Math.min(d1 - 1, 7), rng);
    let n2 = randomInt(1, Math.min(d2 - 1, 7), rng);

    if (subOp === "SUB" && n1 * d2 < n2 * d1) {
      return generateOneQuestion({ ...config, subOperation: "SUB" }, rng);
    }

    const ans = computeFractionAnswer(subOp, n1, d1, n2, d2);
    // Avoid trivial same-fraction subtraction producing 0/1 too often
    if (subOp === "SUB" && ans.num === 0) {
      n1 = Math.min(d1, n1 + 1);
      const retry = computeFractionAnswer("SUB", n1, d1, n2, d2);
      if (retry.num > 0) {
        return {
          key: makeQuestionKey("FRACTION", n1, n2, { subOperation: subOp, leftDen: d1, rightDen: d2 }),
          operation: "FRACTION",
          subOperation: subOp,
          leftOperand: n1,
          leftDen: d1,
          rightOperand: n2,
          rightDen: d2,
          correctAnswer: retry.num,
          correctDen: retry.den,
        };
      }
    }

    return {
      key: makeQuestionKey("FRACTION", n1, n2, { subOperation: subOp, leftDen: d1, rightDen: d2 }),
      operation: "FRACTION",
      subOperation: subOp,
      leftOperand: n1,
      leftDen: d1,
      rightOperand: n2,
      rightDen: d2,
      correctAnswer: ans.num,
      correctDen: ans.den,
    };
  }

  if (op === "CONVERSION") {
    const item = CONVERSION_BANK[randomInt(0, CONVERSION_BANK.length - 1, rng)];
    return {
      key: makeQuestionKey("CONVERSION", item.num, item.pct, { leftDen: item.den }),
      operation: "CONVERSION",
      leftOperand: item.num,
      leftDen: item.den,
      rightOperand: item.pct,
      correctAnswer: item.pct,
    };
  }

  if (op === "ORDER") {
    const pattern = randomInt(0, 2, rng);
    if (pattern === 0) {
      const a = randomInt(1, 10, rng);
      const b = randomInt(2, 9, rng);
      const c = randomInt(2, 9, rng);
      const promptText = `${a} + ${b} × ${c}`;
      return {
        key: makeQuestionKey("ORDER", a, b, { promptText }),
        operation: "ORDER",
        promptText,
        leftOperand: a,
        rightOperand: c,
        correctAnswer: a + b * c,
      };
    }
    if (pattern === 1) {
      const a = randomInt(2, 9, rng);
      const b = randomInt(2, 9, rng);
      const maxC = Math.min(10, a * b);
      const c = randomInt(1, Math.max(1, maxC), rng);
      const promptText = `${a} × ${b} − ${c}`;
      return {
        key: makeQuestionKey("ORDER", a, c, { promptText }),
        operation: "ORDER",
        promptText,
        leftOperand: a,
        rightOperand: c,
        correctAnswer: a * b - c,
      };
    }
    const a = randomInt(1, 8, rng);
    const b = randomInt(1, 8, rng);
    const c = randomInt(2, 6, rng);
    const promptText = `(${a} + ${b}) × ${c}`;
    return {
      key: makeQuestionKey("ORDER", a, c, { promptText }),
      operation: "ORDER",
      promptText,
      leftOperand: a,
      rightOperand: c,
      correctAnswer: (a + b) * c,
    };
  }

  if (op === "NEGATIVE") {
    const pool: BaseMathOperation[] = ["ADD", "SUB", "MUL"];
    const subOp: BaseMathOperation =
      !config.subOperation || config.subOperation === "MIXED" || config.subOperation === "DIV"
        ? pool[randomInt(0, 2, rng)]
        : config.subOperation;
    let leftOperand = randomInt(-10, 10, rng);
    let rightOperand = randomInt(-10, 10, rng);
    if (leftOperand === 0) leftOperand = -randomInt(1, 9, rng);
    if (rightOperand === 0) rightOperand = randomInt(1, 9, rng);
    // Ensure at least one negative operand so the drill actually practices signs
    if (leftOperand > 0 && rightOperand > 0) leftOperand = -leftOperand;
    return {
      key: makeQuestionKey("NEGATIVE", leftOperand, rightOperand, { subOperation: subOp }),
      operation: "NEGATIVE",
      subOperation: subOp,
      leftOperand,
      rightOperand,
      correctAnswer: computeExpectedAnswer("NEGATIVE", leftOperand, rightOperand, subOp),
    };
  }

  if (op === "POWERS") {
    const mode = config.powersMode ?? "MIXED";
    const isSqrt = mode === "SQRT" || (mode === "MIXED" && randomInt(0, 1, rng) === 1);
    const base = randomInt(1, 15, rng);
    if (isSqrt) {
      const sq = base * base;
      return {
        key: makeQuestionKey("POWERS", sq, 2, { subOperation: "SQRT" }),
        operation: "POWERS",
        subOperation: "SQRT",
        leftOperand: sq,
        rightOperand: 2,
        correctAnswer: base,
      };
    }
    return {
      key: makeQuestionKey("POWERS", base, 2, { subOperation: "SQ" }),
      operation: "POWERS",
      subOperation: "SQ",
      leftOperand: base,
      rightOperand: 2,
      correctAnswer: base * base,
    };
  }

  // Basic operations: ADD, SUB, MUL, DIV, MIXED
  const baseOp: BaseMathOperation =
    op === "MIXED"
      ? BASE_MATH_OPERATIONS[randomInt(0, BASE_MATH_OPERATIONS.length - 1, rng)]
      : op;
  const base =
    config.focusNumber !== null && config.focusNumber >= 1 && config.focusNumber <= 10
      ? config.focusNumber
      : randomInt(1, 10, rng);

  let leftOperand: number;
  let rightOperand: number;

  if (baseOp === "ADD") {
    leftOperand = base;
    rightOperand = config.rightDigits === 1 ? randomInt(1, 10, rng) : randomInt(10, 99, rng);
  } else if (baseOp === "SUB") {
    if (config.rightDigits === 1) {
      if (config.focusNumber !== null) {
        leftOperand = base + randomInt(1, 10, rng);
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
  } else if (baseOp === "MUL") {
    leftOperand = base;
    rightOperand = config.rightDigits === 1 ? randomInt(1, 10, rng) : randomInt(10, 99, rng);
  } else {
    const divisor =
      config.focusNumber !== null && config.focusNumber >= 1 && config.focusNumber <= 10
        ? config.focusNumber
        : config.rightDigits === 1
          ? randomInt(1, 10, rng)
          : randomInt(2, 10, rng);
    const quotient =
      config.rightDigits === 1 ? randomInt(1, 10, rng) : randomInt(2, 15, rng);
    leftOperand = divisor * quotient;
    rightOperand = divisor;
  }

  return {
    key: makeQuestionKey(baseOp, leftOperand, rightOperand),
    operation: baseOp,
    leftOperand,
    rightOperand,
    correctAnswer: computeExpectedAnswer(baseOp, leftOperand, rightOperand),
  };
}

export function generateMathQuestion(
  config: GenerateQuestionConfig,
  opts?: { rng?: () => number; avoidKey?: string | null }
): MathQuestion {
  const rng = opts?.rng ?? Math.random;
  const avoidKey = opts?.avoidKey ?? null;

  for (let i = 0; i < 24; i++) {
    const q = generateOneQuestion(config, rng);
    if (q.key !== avoidKey || i === 23) return q;
  }
  return generateOneQuestion(config, rng);
}

/**
 * Builds a shuffled 10-question full-table deck for fixed 1..10 templates (1-digit mode).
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

export function computeOperationStats(
  attempts: Pick<MathAttemptRecord, "operation" | "isCorrect" | "responseMs">[]
): MathOperationStat[] {
  const map = new Map<
    MathAttemptOperation,
    { total: number; correct: number; wrong: number; totalMs: number }
  >();
  for (const op of ATTEMPT_MATH_OPERATIONS) {
    map.set(op, { total: 0, correct: 0, wrong: 0, totalMs: 0 });
  }
  for (const a of attempts) {
    const b = map.get(a.operation);
    if (!b) continue;
    b.total += 1;
    if (a.isCorrect) b.correct += 1;
    else b.wrong += 1;
    b.totalMs += Math.max(0, a.responseMs);
  }
  return ATTEMPT_MATH_OPERATIONS.map((operation) => {
    const b = map.get(operation)!;
    return {
      operation,
      totalAttempts: b.total,
      correctCount: b.correct,
      wrongCount: b.wrong,
      accuracyPct: b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0,
      avgMs: b.total > 0 ? Math.round(b.totalMs / b.total) : 0,
    };
  });
}

export function computeWeakSpots(
  attempts: Pick<
    MathAttemptRecord,
    | "operation"
    | "subOperation"
    | "promptText"
    | "leftOperand"
    | "leftDen"
    | "rightOperand"
    | "rightDen"
    | "correctAnswer"
    | "correctDen"
    | "isCorrect"
    | "responseMs"
  >[],
  limit = 6
): MathWeakSpot[] {
  const map = new Map<
    string,
    {
      key: string;
      operation: MathAttemptOperation;
      subOperation: string | null;
      promptText: string | null;
      leftOperand: number;
      leftDen: number | null;
      rightOperand: number;
      rightDen: number | null;
      correctAnswer: number;
      correctDen: number | null;
      attempts: number;
      wrongCount: number;
      totalMs: number;
    }
  >();

  for (const a of attempts) {
    const key = makeQuestionKey(a.operation, a.leftOperand, a.rightOperand, {
      subOperation: a.subOperation,
      leftDen: a.leftDen,
      rightDen: a.rightDen,
      promptText: a.promptText,
    });
    const existing = map.get(key) ?? {
      key,
      operation: a.operation,
      subOperation: a.subOperation ?? null,
      promptText: a.promptText ?? null,
      leftOperand: a.leftOperand,
      leftDen: a.leftDen ?? null,
      rightOperand: a.rightOperand,
      rightDen: a.rightDen ?? null,
      correctAnswer: a.correctAnswer,
      correctDen: a.correctDen ?? null,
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
      ...item,
      accuracyPct: Math.round(((item.attempts - item.wrongCount) / item.attempts) * 100),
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
) {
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
    avgMsPerItem: totalAnswered > 0 ? Math.round(sumMs / totalAnswered) : 0,
  };
}

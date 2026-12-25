import type { BaseMathOperation, MathOperationValue } from "./math-engine";

export interface AddExample {
  kind: "ADD";
  label: string;
  a: number;
  b: number;
  tens: number;
  ones: number;
}

export interface SubExample {
  kind: "SUB";
  label: string;
  start: number;
  sub: number;
  pivot: number;
}

export interface MulExample {
  kind: "MUL";
  label: string;
  a: number;
  b: number;
  part1: number;
  part2: number;
}

export interface DivExample {
  kind: "DIV";
  label: string;
  dividend: number;
  divisor: number;
  part1?: number;
  part2?: number;
}

export interface PercentExample {
  kind: "PERCENT";
  label: string;
  pct: number;
  base: number;
  trick: "HALF" | "QUARTER" | "THREE_QUARTER" | "TEN" | "MULT_TEN" | "FIVE" | "FIFTEEN";
}

export interface FractionExample {
  kind: "FRACTION";
  label: string;
  subOp: BaseMathOperation;
  n1: number;
  d1: number;
  n2: number;
  d2: number;
}

export interface ConversionExample {
  kind: "CONVERSION";
  label: string;
  num: number;
  den: number;
}

export interface OrderExample {
  kind: "ORDER";
  label: string;
  type: "MUL_RIGHT" | "MUL_LEFT" | "PAREN";
  a: number;
  b: number;
  c: number;
  op: "+" | "−";
}

export interface NegativeExample {
  kind: "NEGATIVE";
  label: string;
  subOp: "ADD" | "SUB" | "MUL";
  a: number;
  b: number;
}

export interface PowersExample {
  kind: "POWERS";
  label: string;
  mode: "SQ" | "SQRT";
  base: number;
}

export type GuideExample =
  | AddExample
  | SubExample
  | MulExample
  | DivExample
  | PercentExample
  | FractionExample
  | ConversionExample
  | OrderExample
  | NegativeExample
  | PowersExample;

export const GUIDE_EXAMPLES: Record<MathOperationValue, GuideExample[]> = {
  ADD: [
    { kind: "ADD", label: "18 + 7", a: 18, b: 7, tens: 10, ones: 8 },
    { kind: "ADD", label: "26 + 8", a: 26, b: 8, tens: 20, ones: 6 },
    { kind: "ADD", label: "37 + 9", a: 37, b: 9, tens: 30, ones: 7 },
    { kind: "ADD", label: "45 + 7", a: 45, b: 7, tens: 40, ones: 5 },
    { kind: "ADD", label: "68 + 6", a: 68, b: 6, tens: 60, ones: 8 },
    { kind: "ADD", label: "89 + 5", a: 89, b: 5, tens: 80, ones: 9 },
  ],
  SUB: [
    { kind: "SUB", label: "23 − 7", start: 23, sub: 7, pivot: 20 },
    { kind: "SUB", label: "34 − 8", start: 34, sub: 8, pivot: 30 },
    { kind: "SUB", label: "42 − 6", start: 42, sub: 6, pivot: 40 },
    { kind: "SUB", label: "51 − 9", start: 51, sub: 9, pivot: 50 },
    { kind: "SUB", label: "75 − 8", start: 75, sub: 8, pivot: 70 },
    { kind: "SUB", label: "83 − 7", start: 83, sub: 7, pivot: 80 },
  ],
  MUL: [
    { kind: "MUL", label: "4 × 12", a: 4, b: 12, part1: 10, part2: 2 },
    { kind: "MUL", label: "6 × 14", a: 6, b: 14, part1: 10, part2: 4 },
    { kind: "MUL", label: "7 × 8", a: 7, b: 8, part1: 5, part2: 3 },
    { kind: "MUL", label: "8 × 9", a: 8, b: 9, part1: 5, part2: 4 },
    { kind: "MUL", label: "5 × 26", a: 5, b: 26, part1: 20, part2: 6 },
    { kind: "MUL", label: "7 × 23", a: 7, b: 23, part1: 20, part2: 3 },
  ],
  DIV: [
    { kind: "DIV", label: "12 ÷ 3", dividend: 12, divisor: 3 },
    { kind: "DIV", label: "56 ÷ 7", dividend: 56, divisor: 7 },
    { kind: "DIV", label: "72 ÷ 6", dividend: 72, divisor: 6, part1: 60, part2: 12 },
    { kind: "DIV", label: "84 ÷ 7", dividend: 84, divisor: 7, part1: 70, part2: 14 },
    { kind: "DIV", label: "96 ÷ 8", dividend: 96, divisor: 8, part1: 80, part2: 16 },
    { kind: "DIV", label: "108 ÷ 9", dividend: 108, divisor: 9, part1: 90, part2: 18 },
  ],
  MIXED: [
    { kind: "ADD", label: "18 + 7", a: 18, b: 7, tens: 10, ones: 8 },
    { kind: "SUB", label: "34 − 8", start: 34, sub: 8, pivot: 30 },
    { kind: "MUL", label: "6 × 14", a: 6, b: 14, part1: 10, part2: 4 },
    { kind: "DIV", label: "72 ÷ 6", dividend: 72, divisor: 6, part1: 60, part2: 12 },
    { kind: "MUL", label: "7 × 8", a: 7, b: 8, part1: 5, part2: 3 },
    { kind: "DIV", label: "96 ÷ 8", dividend: 96, divisor: 8, part1: 80, part2: 16 },
  ],
  PERCENT: [
    { kind: "PERCENT", label: "50% × 80", pct: 50, base: 80, trick: "HALF" },
    { kind: "PERCENT", label: "25% × 80", pct: 25, base: 80, trick: "QUARTER" },
    { kind: "PERCENT", label: "10% × 240", pct: 10, base: 240, trick: "TEN" },
    { kind: "PERCENT", label: "20% × 150", pct: 20, base: 150, trick: "MULT_TEN" },
    { kind: "PERCENT", label: "5% × 200", pct: 5, base: 200, trick: "FIVE" },
    { kind: "PERCENT", label: "15% × 200", pct: 15, base: 200, trick: "FIFTEEN" },
    { kind: "PERCENT", label: "75% × 40", pct: 75, base: 40, trick: "THREE_QUARTER" },
    { kind: "PERCENT", label: "25% × 120", pct: 25, base: 120, trick: "QUARTER" },
  ],
  FRACTION: [
    { kind: "FRACTION", label: "1/2 + 1/5", subOp: "ADD", n1: 1, d1: 2, n2: 1, d2: 5 },
    { kind: "FRACTION", label: "1/2 + 1/4", subOp: "ADD", n1: 1, d1: 2, n2: 1, d2: 4 },
    { kind: "FRACTION", label: "3/4 − 1/2", subOp: "SUB", n1: 3, d1: 4, n2: 1, d2: 2 },
    { kind: "FRACTION", label: "2/3 − 1/4", subOp: "SUB", n1: 2, d1: 3, n2: 1, d2: 4 },
    { kind: "FRACTION", label: "1/2 × 1/3", subOp: "MUL", n1: 1, d1: 2, n2: 1, d2: 3 },
    { kind: "FRACTION", label: "2/3 × 3/4", subOp: "MUL", n1: 2, d1: 3, n2: 3, d2: 4 },
    { kind: "FRACTION", label: "1/2 ÷ 1/4", subOp: "DIV", n1: 1, d1: 2, n2: 1, d2: 4 },
    { kind: "FRACTION", label: "2/3 ÷ 4/5", subOp: "DIV", n1: 2, d1: 3, n2: 4, d2: 5 },
  ],
  CONVERSION: [
    { kind: "CONVERSION", label: "1/2 → %", num: 1, den: 2 },
    { kind: "CONVERSION", label: "1/4 → %", num: 1, den: 4 },
    { kind: "CONVERSION", label: "3/4 → %", num: 3, den: 4 },
    { kind: "CONVERSION", label: "1/5 → %", num: 1, den: 5 },
    { kind: "CONVERSION", label: "3/5 → %", num: 3, den: 5 },
    { kind: "CONVERSION", label: "7/10 → %", num: 7, den: 10 },
  ],
  ORDER: [
    { kind: "ORDER", label: "2 + 3 × 4", type: "MUL_RIGHT", a: 2, b: 3, c: 4, op: "+" },
    { kind: "ORDER", label: "5 + 2 × 6", type: "MUL_RIGHT", a: 5, b: 2, c: 6, op: "+" },
    { kind: "ORDER", label: "4 × 5 − 3", type: "MUL_LEFT", a: 4, b: 5, c: 3, op: "−" },
    { kind: "ORDER", label: "(2 + 3) × 4", type: "PAREN", a: 2, b: 3, c: 4, op: "+" },
    { kind: "ORDER", label: "(9 − 4) × 3", type: "PAREN", a: 9, b: 4, c: 3, op: "−" },
    { kind: "ORDER", label: "10 − 2 × 3", type: "MUL_RIGHT", a: 10, b: 2, c: 3, op: "−" },
  ],
  NEGATIVE: [
    { kind: "NEGATIVE", label: "−4 + 9", subOp: "ADD", a: -4, b: 9 },
    { kind: "NEGATIVE", label: "−7 + 3", subOp: "ADD", a: -7, b: 3 },
    { kind: "NEGATIVE", label: "−3 − 5", subOp: "SUB", a: -3, b: 5 },
    { kind: "NEGATIVE", label: "2 − 7", subOp: "SUB", a: 2, b: 7 },
    { kind: "NEGATIVE", label: "−3 × 4", subOp: "MUL", a: -3, b: 4 },
    { kind: "NEGATIVE", label: "−4 × (−5)", subOp: "MUL", a: -4, b: -5 },
  ],
  POWERS: [
    { kind: "POWERS", label: "4²", mode: "SQ", base: 4 },
    { kind: "POWERS", label: "7²", mode: "SQ", base: 7 },
    { kind: "POWERS", label: "12²", mode: "SQ", base: 12 },
    { kind: "POWERS", label: "√16", mode: "SQRT", base: 4 },
    { kind: "POWERS", label: "√81", mode: "SQRT", base: 9 },
    { kind: "POWERS", label: "√144", mode: "SQRT", base: 12 },
  ],
};

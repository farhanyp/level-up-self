import { describe, expect, it } from "vitest";
import {
  computeExpectedAnswer,
  computeFractionAnswer,
  computeOperationStats,
  computeWeakSpots,
  gcd,
  generateMathQuestion,
  generateTemplateDeck,
  lcm,
  simplifyFraction,
  summarizeSessionAttempts,
  verifyAttemptServerSide,
} from "./math-engine";

describe("math-engine", () => {
  it("generates 1-digit questions in 1..10 with non-negative SUB and exact DIV", () => {
    for (let i = 0; i < 40; i++) {
      const sub = generateMathQuestion({ operation: "SUB", focusNumber: null, rightDigits: 1 });
      expect(sub.correctAnswer).toBeGreaterThanOrEqual(0);
      expect(sub.correctAnswer).toBe(sub.leftOperand - sub.rightOperand);

      const div = generateMathQuestion({ operation: "DIV", focusNumber: null, rightDigits: 1 });
      expect(div.leftOperand % div.rightOperand).toBe(0);
      expect(div.correctAnswer).toBeGreaterThanOrEqual(1);
      expect(div.correctAnswer).toBeLessThanOrEqual(10);
    }
  });

  it("generates 2-digit MUL (10..99) and approachable exact DIV", () => {
    for (let i = 0; i < 40; i++) {
      const mul = generateMathQuestion({ operation: "MUL", focusNumber: 7, rightDigits: 2 });
      expect(mul.leftOperand).toBe(7);
      expect(mul.rightOperand).toBeGreaterThanOrEqual(10);
      expect(mul.rightOperand).toBeLessThanOrEqual(99);

      const div = generateMathQuestion({ operation: "DIV", focusNumber: 8, rightDigits: 2 });
      expect(div.leftOperand % 8).toBe(0);
      expect(div.correctAnswer).toBeGreaterThanOrEqual(2);
      expect(div.correctAnswer).toBeLessThanOrEqual(15);
    }
  });

  it("simplifies fractions and computes fraction arithmetic accurately", () => {
    expect(gcd(8, 12)).toBe(4);
    expect(lcm(4, 6)).toBe(12);
    expect(simplifyFraction(4, 8)).toEqual({ num: 1, den: 2 });
    expect(computeFractionAnswer("ADD", 1, 2, 1, 5)).toEqual({ num: 7, den: 10 });
    expect(computeFractionAnswer("MUL", 1, 2, 1, 2)).toEqual({ num: 1, den: 4 });
    expect(computeFractionAnswer("DIV", 1, 2, 1, 4)).toEqual({ num: 2, den: 1 });
    expect(computeFractionAnswer("SUB", 3, 4, 1, 2)).toEqual({ num: 1, den: 4 });
  });

  it("generates valid PERCENT, FRACTION, CONVERSION, ORDER, NEGATIVE, and POWERS questions", () => {
    for (let i = 0; i < 40; i++) {
      const pct = generateMathQuestion({ operation: "PERCENT", focusNumber: 25, rightDigits: 1 });
      expect(Number.isInteger((pct.leftOperand * pct.rightOperand) / 100)).toBe(true);
      expect(pct.correctAnswer).toBe((pct.leftOperand * pct.rightOperand) / 100);

      const frac = generateMathQuestion({ operation: "FRACTION", focusNumber: null, rightDigits: 1 });
      expect(frac.leftDen).toBeGreaterThanOrEqual(2);
      expect(frac.rightDen).toBeGreaterThanOrEqual(2);
      expect(frac.correctAnswer).toBeGreaterThanOrEqual(0);
      expect(gcd(frac.correctAnswer, frac.correctDen ?? 1)).toBe(1);

      const conv = generateMathQuestion({ operation: "CONVERSION", focusNumber: null, rightDigits: 1 });
      expect(Math.round((conv.leftOperand / (conv.leftDen ?? 1)) * 100)).toBe(conv.correctAnswer);

      const order = generateMathQuestion({ operation: "ORDER", focusNumber: null, rightDigits: 1 });
      expect(order.promptText).toBeTruthy();
      expect(order.correctAnswer).toBeGreaterThanOrEqual(0);
      const v = verifyAttemptServerSide({ ...order, userAnswer: order.correctAnswer, isCorrect: true, responseMs: 1000 });
      expect(v.isCorrect).toBe(true);

      const neg = generateMathQuestion({ operation: "NEGATIVE", focusNumber: null, rightDigits: 1 });
      expect(neg.leftOperand < 0 || neg.rightOperand < 0).toBe(true);

      const pow = generateMathQuestion({ operation: "POWERS", focusNumber: null, rightDigits: 1 });
      expect(pow.correctAnswer).toBeGreaterThanOrEqual(1);
      expect(pow.correctAnswer).toBeLessThanOrEqual(225);
    }
  });

  it("builds a full 10-question unique shuffled deck for fixed templates", () => {
    for (const op of ["ADD", "SUB", "MUL", "DIV"] as const) {
      const deck = generateTemplateDeck(op, 7);
      expect(deck).toHaveLength(10);
      expect(new Set(deck.map((q) => q.key)).size).toBe(10);
      for (const q of deck) {
        expect(q.correctAnswer).toBe(computeExpectedAnswer(op, q.leftOperand, q.rightOperand));
      }
    }
  });

  it("verifies fraction answers server-side and tracks stats/weak spots", () => {
    const checkSimplified = verifyAttemptServerSide({
      operation: "FRACTION",
      subOperation: "ADD",
      leftOperand: 1,
      leftDen: 4,
      rightOperand: 1,
      rightDen: 4,
      correctAnswer: 1,
      correctDen: 2,
      userAnswer: 1,
      userDen: 2,
      isCorrect: true,
      responseMs: 1500,
    });
    expect(checkSimplified.isCorrect).toBe(true);

    const checkUnsimplified = verifyAttemptServerSide({
      operation: "FRACTION",
      subOperation: "ADD",
      leftOperand: 1,
      leftDen: 4,
      rightOperand: 1,
      rightDen: 4,
      correctAnswer: 1,
      correctDen: 2,
      userAnswer: 2,
      userDen: 4,
      isCorrect: true,
      responseMs: 1500,
    });
    expect(checkUnsimplified.isCorrect).toBe(false);

    const attempts = [
      { operation: "MUL" as const, leftOperand: 7, rightOperand: 8, correctAnswer: 56, userAnswer: 54, isCorrect: false, responseMs: 3200 },
      { operation: "FRACTION" as const, subOperation: "ADD", leftOperand: 1, leftDen: 2, rightOperand: 1, rightDen: 5, correctAnswer: 7, correctDen: 10, userAnswer: 2, userDen: 7, isCorrect: false, responseMs: 4100 },
    ];
    expect(summarizeSessionAttempts(attempts).wrongCount).toBe(2);
    expect(computeOperationStats(attempts).find((s) => s.operation === "FRACTION")?.totalAttempts).toBe(1);
    expect(computeWeakSpots(attempts, 5)).toHaveLength(2);
  });
});

import { describe, expect, it } from "vitest";
import {
  computeExpectedAnswer,
  computeOperationStats,
  computeWeakSpots,
  generateMathQuestion,
  generateTemplateDeck,
  summarizeSessionAttempts,
} from "./math-engine";

describe("math-engine", () => {
  it("generates 1-digit questions in 1..10 with non-negative SUB and exact DIV", () => {
    for (let i = 0; i < 60; i++) {
      const add = generateMathQuestion({ operation: "ADD", focusNumber: null, rightDigits: 1 });
      expect(add.leftOperand).toBeGreaterThanOrEqual(1);
      expect(add.leftOperand).toBeLessThanOrEqual(10);
      expect(add.rightOperand).toBeGreaterThanOrEqual(1);
      expect(add.rightOperand).toBeLessThanOrEqual(10);
      expect(add.correctAnswer).toBe(add.leftOperand + add.rightOperand);

      const sub = generateMathQuestion({ operation: "SUB", focusNumber: null, rightDigits: 1 });
      expect(sub.correctAnswer).toBeGreaterThanOrEqual(0);
      expect(sub.correctAnswer).toBe(sub.leftOperand - sub.rightOperand);

      const mul = generateMathQuestion({ operation: "MUL", focusNumber: null, rightDigits: 1 });
      expect(mul.leftOperand).toBeLessThanOrEqual(10);
      expect(mul.rightOperand).toBeLessThanOrEqual(10);
      expect(mul.correctAnswer).toBe(mul.leftOperand * mul.rightOperand);

      const div = generateMathQuestion({ operation: "DIV", focusNumber: null, rightDigits: 1 });
      expect(div.leftOperand % div.rightOperand).toBe(0);
      expect(div.correctAnswer).toBeGreaterThanOrEqual(1);
      expect(div.correctAnswer).toBeLessThanOrEqual(10);
    }
  });

  it("generates 2-digit ADD/SUB/MUL (10..99) and approachable exact DIV", () => {
    for (let i = 0; i < 60; i++) {
      const mul = generateMathQuestion({ operation: "MUL", focusNumber: 7, rightDigits: 2 });
      expect(mul.leftOperand).toBe(7);
      expect(mul.rightOperand).toBeGreaterThanOrEqual(10);
      expect(mul.rightOperand).toBeLessThanOrEqual(99);
      expect(mul.correctAnswer).toBe(7 * mul.rightOperand);

      const sub = generateMathQuestion({ operation: "SUB", focusNumber: 6, rightDigits: 2 });
      expect(sub.rightOperand).toBe(6);
      expect(sub.leftOperand).toBeGreaterThanOrEqual(10);
      expect(sub.leftOperand).toBeLessThanOrEqual(99);
      expect(sub.correctAnswer).toBeGreaterThanOrEqual(4);

      const div = generateMathQuestion({ operation: "DIV", focusNumber: 8, rightDigits: 2 });
      expect(div.rightOperand).toBe(8);
      expect(div.leftOperand % 8).toBe(0);
      expect(div.correctAnswer).toBeGreaterThanOrEqual(2);
      expect(div.correctAnswer).toBeLessThanOrEqual(15);
    }
  });

  it("builds a full 10-question unique shuffled deck for fixed templates", () => {
    for (const op of ["ADD", "SUB", "MUL", "DIV"] as const) {
      const deck = generateTemplateDeck(op, 7);
      expect(deck).toHaveLength(10);
      const keys = new Set(deck.map((q) => q.key));
      expect(keys.size).toBe(10);
      for (const q of deck) {
        expect(q.correctAnswer).toBe(
          computeExpectedAnswer(op, q.leftOperand, q.rightOperand)
        );
        expect(Number.isInteger(q.correctAnswer)).toBe(true);
        expect(q.correctAnswer).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("avoids repeating the exact previous question when possible", () => {
    const first = generateMathQuestion({ operation: "MUL", focusNumber: 4, rightDigits: 1 });
    for (let i = 0; i < 20; i++) {
      const next = generateMathQuestion(
        { operation: "MUL", focusNumber: 4, rightDigits: 1 },
        { avoidKey: first.key }
      );
      expect(next.key).not.toBe(first.key);
    }
  });

  it("computes operation stats, weak spots, and session summaries accurately", () => {
    const attempts = [
      {
        operation: "MUL" as const,
        leftOperand: 7,
        rightOperand: 8,
        correctAnswer: 56,
        userAnswer: 54,
        isCorrect: false,
        responseMs: 3200,
      },
      {
        operation: "MUL" as const,
        leftOperand: 7,
        rightOperand: 8,
        correctAnswer: 56,
        userAnswer: 56,
        isCorrect: true,
        responseMs: 1800,
      },
      {
        operation: "DIV" as const,
        leftOperand: 54,
        rightOperand: 6,
        correctAnswer: 9,
        userAnswer: 8,
        isCorrect: false,
        responseMs: 2500,
      },
      {
        operation: "DIV" as const,
        leftOperand: 54,
        rightOperand: 6,
        correctAnswer: 9,
        userAnswer: 7,
        isCorrect: false,
        responseMs: 2700,
      },
    ];

    const summary = summarizeSessionAttempts(attempts);
    expect(summary.totalAnswered).toBe(4);
    expect(summary.correctCount).toBe(1);
    expect(summary.wrongCount).toBe(3);
    expect(summary.accuracyPct).toBe(25);
    expect(summary.avgMsPerItem).toBe(2550);

    const stats = computeOperationStats(attempts);
    const mulStat = stats.find((s) => s.operation === "MUL")!;
    expect(mulStat.accuracyPct).toBe(50);
    expect(mulStat.avgMs).toBe(2500);

    const weak = computeWeakSpots(attempts, 5);
    expect(weak[0].key).toBe("DIV:54:6");
    expect(weak[0].wrongCount).toBe(2);
    expect(weak[1].key).toBe("MUL:7:8");
  });
});

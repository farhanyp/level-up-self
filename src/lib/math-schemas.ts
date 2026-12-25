import { z } from "zod";

export const MATH_OPERATIONS = ["ADD", "SUB", "MUL", "DIV", "MIXED"] as const;
export const BASE_OPERATIONS = ["ADD", "SUB", "MUL", "DIV"] as const;
export const MATH_SESSION_MODES = ["COUNT", "TIMED"] as const;

export const mathAttemptSchema = z.object({
  operation: z.enum(BASE_OPERATIONS),
  leftOperand: z.number().int().min(0).max(10000),
  rightOperand: z.number().int().min(1).max(1000),
  correctAnswer: z.number().int().min(0).max(10000),
  userAnswer: z.number().int().min(0).max(99999),
  isCorrect: z.boolean(),
  responseMs: z.number().int().min(0).max(600_000),
});

export const saveMathSessionSchema = z.object({
  operation: z.enum(MATH_OPERATIONS),
  focusNumber: z.number().int().min(1).max(10).nullable(),
  rightDigits: z.union([z.literal(1), z.literal(2)]),
  mode: z.enum(MATH_SESSION_MODES),
  targetValue: z.number().int().min(1).max(300),
  durationMs: z.number().int().min(0).max(3_600_000),
  attempts: z.array(mathAttemptSchema).min(1).max(200),
});

export type SaveMathSessionInput = z.input<typeof saveMathSessionSchema>;
export type ParsedSaveMathSessionInput = z.output<typeof saveMathSessionSchema>;

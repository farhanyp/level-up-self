import { z } from "zod";

export const MATH_OPERATIONS = [
  "ADD",
  "SUB",
  "MUL",
  "DIV",
  "MIXED",
  "PERCENT",
  "FRACTION",
  "CONVERSION",
  "ORDER",
  "NEGATIVE",
  "POWERS",
] as const;

export const ATTEMPT_OPERATIONS = [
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
] as const;

export const MATH_SESSION_MODES = ["COUNT", "TIMED"] as const;

export const mathAttemptSchema = z.object({
  operation: z.enum(ATTEMPT_OPERATIONS),
  subOperation: z.string().max(16).nullable().optional(),
  promptText: z.string().max(80).nullable().optional(),
  leftOperand: z.number().int().min(-10000).max(10000),
  leftDen: z.number().int().min(1).max(1000).nullable().optional(),
  rightOperand: z.number().int().min(-10000).max(10000),
  rightDen: z.number().int().min(1).max(1000).nullable().optional(),
  correctAnswer: z.number().int().min(-10000).max(10000),
  correctDen: z.number().int().min(1).max(1000).nullable().optional(),
  userAnswer: z.number().int().min(-99999).max(99999),
  userDen: z.number().int().min(1).max(99999).nullable().optional(),
  isCorrect: z.boolean(),
  responseMs: z.number().int().min(0).max(600_000),
});

export const saveMathSessionSchema = z.object({
  operation: z.enum(MATH_OPERATIONS),
  focusNumber: z.number().int().min(1).max(100).nullable(),
  rightDigits: z.union([z.literal(1), z.literal(2)]),
  mode: z.enum(MATH_SESSION_MODES),
  targetValue: z.number().int().min(1).max(300),
  durationMs: z.number().int().min(0).max(3_600_000),
  attempts: z.array(mathAttemptSchema).min(1).max(200),
});

export type SaveMathSessionInput = z.input<typeof saveMathSessionSchema>;
export type ParsedSaveMathSessionInput = z.output<typeof saveMathSessionSchema>;

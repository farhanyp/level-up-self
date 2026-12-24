import { z } from "zod";
import {
  parseRupiahToNumber,
  parseStringToDecimal,
  parseStringToInt,
  sanitizeDigits,
} from "./formatters";

const MAX_IDR = 1_000_000_000_000;

/**
 * Parses a required Rupiah input (string or number) into a bounded integer.
 */
export function rupiahIntSchema(options?: {
  min?: number;
  max?: number;
  requiredMessage?: string;
  minMessage?: string;
}) {
  const min = options?.min ?? 0;
  const max = options?.max ?? MAX_IDR;

  return z
    .union([z.string(), z.number()])
    .transform((val, ctx) => {
      if (typeof val === "string") {
        const trimmed = val.trim();
        if (!trimmed) {
          if (min === 0) return 0;
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: options?.requiredMessage ?? "Nominal wajib diisi.",
          });
          return z.NEVER;
        }
        const digits = sanitizeDigits(trimmed);
        if (!digits || trimmed.startsWith("-") || trimmed.startsWith("−")) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Nominal Rupiah tidak valid.",
          });
          return z.NEVER;
        }
        return parseRupiahToNumber(trimmed);
      }
      if (!Number.isSafeInteger(val)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Nominal harus berupa bilangan bulat.",
        });
        return z.NEVER;
      }
      return val;
    })
    .pipe(
      z
        .number()
        .int()
        .min(min, options?.minMessage)
        .max(max)
    );
}

/**
 * Parses an optional Rupiah input (empty string / null / undefined -> null).
 */
export function optionalRupiahIntSchema(options?: { min?: number; max?: number }) {
  const min = options?.min ?? 1;
  const max = options?.max ?? MAX_IDR;

  return z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((val, ctx) => {
      if (val === null || val === undefined) return null;
      if (typeof val === "string") {
        const trimmed = val.trim();
        if (!trimmed) return null;
        const digits = sanitizeDigits(trimmed);
        if (!digits) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Nominal Rupiah tidak valid.",
          });
          return z.NEVER;
        }
        const num = parseRupiahToNumber(trimmed);
        if (num < min || num > max) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Nominal harus antara ${min} dan ${max}.`,
          });
          return z.NEVER;
        }
        return num;
      }
      if (!Number.isSafeInteger(val) || val < min || val > max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Nominal harus antara ${min} dan ${max}.`,
        });
        return z.NEVER;
      }
      return val;
    });
}

/**
 * Parses a required integer string (or number) within [min, max].
 */
export function intStringSchema(min: number, max: number, label = "Nilai") {
  return z
    .union([z.string(), z.number()])
    .transform((val, ctx) => {
      const parsed = parseStringToInt(val);
      if (parsed === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} harus berupa bilangan bulat yang valid.`,
        });
        return z.NEVER;
      }
      return parsed;
    })
    .pipe(z.number().int().min(min).max(max));
}

/**
 * Parses a required finite decimal string (or number).
 */
export function decimalStringSchema(label = "Nilai") {
  return z
    .union([z.string(), z.number()])
    .transform((val, ctx) => {
      const parsed = parseStringToDecimal(val);
      if (parsed === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} harus berupa angka yang valid.`,
        });
        return z.NEVER;
      }
      return parsed;
    })
    .pipe(z.number().finite());
}

/**
 * Parses an optional finite decimal string (empty / null / undefined -> null).
 */
export function optionalDecimalStringSchema(label = "Nilai") {
  return z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((val, ctx) => {
      if (val === null || val === undefined) return null;
      if (typeof val === "string" && !val.trim()) return null;
      const parsed = parseStringToDecimal(val);
      if (parsed === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} harus berupa angka yang valid.`,
        });
        return z.NEVER;
      }
      return parsed;
    });
}

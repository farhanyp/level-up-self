import { z } from "zod";
import {
  decimalStringSchema,
  optionalDecimalStringSchema,
} from "./schema-helpers";

export const createGrowthMetricSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    unit: z.string().trim().min(1).max(24),
    description: z.string().trim().max(400).optional(),
    direction: z.enum(["UP", "DOWN"]).default("UP"),
    startValue: optionalDecimalStringSchema("Nilai awal"),
    targetValue: optionalDecimalStringSchema("Nilai target"),
    linkedQuestId: z.string().trim().min(1).nullable().optional(),
    autoLogFocus: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.autoLogFocus && !data.linkedQuestId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["autoLogFocus"],
        message: "Catat otomatis menit fokus memerlukan tugas rutinitas yang ditautkan.",
      });
    }
  });

export const updateGrowthMetricSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().trim().min(1).max(120),
    unit: z.string().trim().min(1).max(24),
    description: z.string().trim().max(400).optional(),
    direction: z.enum(["UP", "DOWN"]).default("UP"),
    startValue: optionalDecimalStringSchema("Nilai awal"),
    targetValue: optionalDecimalStringSchema("Nilai target"),
    linkedQuestId: z.string().trim().min(1).nullable().optional(),
    autoLogFocus: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.autoLogFocus && !data.linkedQuestId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["autoLogFocus"],
        message: "Catat otomatis menit fokus memerlukan tugas rutinitas yang ditautkan.",
      });
    }
  });

export const logGrowthEntrySchema = z.object({
  metricId: z.string().min(1),
  value: decimalStringSchema("Nilai"),
  activeDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  note: z.string().trim().max(200).optional(),
});

export const deleteGrowthLogSchema = z.object({
  logId: z.string().min(1),
});

export type CreateGrowthMetricInput = z.input<typeof createGrowthMetricSchema>;
export type UpdateGrowthMetricInput = z.input<typeof updateGrowthMetricSchema>;
export type LogGrowthEntryInput = z.input<typeof logGrowthEntrySchema>;

export type ParsedCreateGrowthMetricInput = z.output<typeof createGrowthMetricSchema>;
export type ParsedUpdateGrowthMetricInput = z.output<typeof updateGrowthMetricSchema>;
export type ParsedLogGrowthEntryInput = z.output<typeof logGrowthEntrySchema>;

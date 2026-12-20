import { z } from "zod";

const optionalFiniteNumber = z
  .number()
  .finite()
  .nullable()
  .optional();

export const createGrowthMetricSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    unit: z.string().trim().min(1).max(24),
    description: z.string().trim().max(400).optional(),
    direction: z.enum(["UP", "DOWN"]).default("UP"),
    startValue: optionalFiniteNumber,
    targetValue: optionalFiniteNumber,
    linkedQuestId: z.string().trim().min(1).nullable().optional(),
    autoLogFocus: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.autoLogFocus && !data.linkedQuestId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["autoLogFocus"],
        message: "Auto-log focus minutes requires a linked routine quest.",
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
    startValue: optionalFiniteNumber,
    targetValue: optionalFiniteNumber,
    linkedQuestId: z.string().trim().min(1).nullable().optional(),
    autoLogFocus: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.autoLogFocus && !data.linkedQuestId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["autoLogFocus"],
        message: "Auto-log focus minutes requires a linked routine quest.",
      });
    }
  });

export const logGrowthEntrySchema = z.object({
  metricId: z.string().min(1),
  value: z.number().finite(),
  activeDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  note: z.string().trim().max(200).optional(),
});

export const deleteGrowthLogSchema = z.object({
  logId: z.string().min(1),
});

export type CreateGrowthMetricInput = z.infer<typeof createGrowthMetricSchema>;
export type UpdateGrowthMetricInput = z.infer<typeof updateGrowthMetricSchema>;
export type LogGrowthEntryInput = z.infer<typeof logGrowthEntrySchema>;

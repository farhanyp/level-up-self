import { z } from "zod";

export const scheduleConfigSchema = z.union([
  z.object({}).strict(),
  z.object({
    intervalDays: z.number().int().min(1).max(365),
    anchorDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  z.object({
    mode: z.literal("SPECIFIC_DAYS"),
    daysOfWeek: z.array(z.number().int().min(1).max(7)).min(1),
  }),
  z.object({
    mode: z.literal("SPECIFIC_DATE"),
    dayOfMonth: z.number().int().min(1).max(31),
  }),
  z.object({
    mode: z.literal("SPECIFIC_DATE"),
    month: z.number().int().min(1).max(12),
    day: z.number().int().min(1).max(31),
  }),
  z.object({
    mode: z.literal("FLEXIBLE"),
  }),
]);

export const createQuestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional(),
  frequencyType: z.enum([
    "DAILY",
    "EVERY_N_DAYS",
    "WEEKLY",
    "MONTHLY",
    "YEARLY",
  ]),
  scheduleConfig: scheduleConfigSchema,
});

export const updateQuestSchema = createQuestSchema.extend({
  id: z.string().min(1),
});

export const preferencesSchema = z.object({
  timezone: z.string().min(1).max(80),
  dailyResetHour: z.number().int().min(0).max(23),
});

export type CreateQuestInput = z.infer<typeof createQuestSchema>;
export type UpdateQuestInput = z.infer<typeof updateQuestSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;

import { z } from "zod";
import { intStringSchema } from "./schema-helpers";

export const scheduleConfigSchema = z.union([
  z.object({}).strict(),
  z.object({
    intervalDays: intStringSchema(1, 365, "Interval days"),
    anchorDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  z.object({
    mode: z.literal("SPECIFIC_DAYS"),
    daysOfWeek: z.array(intStringSchema(1, 7, "Day of week")).min(1),
  }),
  z.object({
    mode: z.literal("SPECIFIC_DATE"),
    dayOfMonth: intStringSchema(1, 31, "Day of month"),
  }),
  z.object({
    mode: z.literal("SPECIFIC_DATE"),
    month: intStringSchema(1, 12, "Month"),
    day: intStringSchema(1, 31, "Day"),
  }),
  z.object({
    mode: z.literal("FLEXIBLE"),
  }),
]);

export const createQuestSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(400).optional(),
    category: z.enum(["BASELINE", "DISCIPLINE"]).default("DISCIPLINE"),
    frequencyType: z.enum([
      "DAILY",
      "EVERY_N_DAYS",
      "WEEKLY",
      "MONTHLY",
      "YEARLY",
    ]),
    scheduleConfig: scheduleConfigSchema,
  })
  .superRefine((data, ctx) => {
    const cfg = data.scheduleConfig as Record<string, unknown>;
    const fail = (message: string) =>
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduleConfig"],
        message,
      });

    switch (data.frequencyType) {
      case "DAILY":
        if (Object.keys(cfg).length > 0) fail("DAILY schedule must be empty");
        break;
      case "EVERY_N_DAYS":
        if (
          typeof cfg.intervalDays !== "number" ||
          typeof cfg.anchorDate !== "string"
        ) {
          fail("EVERY_N_DAYS requires intervalDays and anchorDate");
        }
        break;
      case "WEEKLY":
        if (cfg.mode !== "FLEXIBLE" && !Array.isArray(cfg.daysOfWeek)) {
          fail("WEEKLY requires FLEXIBLE or SPECIFIC_DAYS with daysOfWeek");
        }
        break;
      case "MONTHLY":
        if (cfg.mode !== "FLEXIBLE" && typeof cfg.dayOfMonth !== "number") {
          fail("MONTHLY requires FLEXIBLE or SPECIFIC_DATE with dayOfMonth");
        }
        break;
      case "YEARLY":
        if (
          cfg.mode !== "FLEXIBLE" &&
          (typeof cfg.month !== "number" || typeof cfg.day !== "number")
        ) {
          fail("YEARLY requires FLEXIBLE or SPECIFIC_DATE with month and day");
        }
        break;
    }
  });

export const updateQuestSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(400).optional(),
    category: z.enum(["BASELINE", "DISCIPLINE"]).default("DISCIPLINE"),
    frequencyType: z.enum([
      "DAILY",
      "EVERY_N_DAYS",
      "WEEKLY",
      "MONTHLY",
      "YEARLY",
    ]),
    scheduleConfig: scheduleConfigSchema,
  })
  .superRefine((data, ctx) => {
    const res = createQuestSchema.safeParse(data);
    if (!res.success) {
      for (const issue of res.error.issues) ctx.addIssue(issue);
    }
  });

export const preferencesSchema = z.object({
  timezone: z.string().min(1).max(80),
  dailyResetHour: intStringSchema(0, 23, "Daily reset hour"),
});

export type CreateQuestInput = z.input<typeof createQuestSchema>;
export type UpdateQuestInput = z.input<typeof updateQuestSchema>;
export type PreferencesInput = z.input<typeof preferencesSchema>;

export type ParsedCreateQuestInput = z.output<typeof createQuestSchema>;
export type ParsedUpdateQuestInput = z.output<typeof updateQuestSchema>;
export type ParsedPreferencesInput = z.output<typeof preferencesSchema>;

import { z } from "zod";
import {
  intStringSchema,
  optionalRupiahIntSchema,
  rupiahIntSchema,
} from "./schema-helpers";

export const LIFETIME_WALLET_ROLES = [
  "ESSENTIAL",
  "OPERATIONAL",
  "SAVINGS",
] as const;

export const updateLifetimeProfileSchema = z.object({
  monthlyIncome: optionalRupiahIntSchema({ min: 1 }),
  monthlyWorkHours: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((val, ctx) => {
      if (val === null || val === undefined) return null;
      if (typeof val === "string" && !val.trim()) return null;
      const num =
        typeof val === "number" ? val : Number(val.trim().replace(/[^\d-]/g, ""));
      if (!Number.isInteger(num) || num < 1 || num > 400) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Work hours must be an integer between 1 and 400.",
        });
        return z.NEVER;
      }
      return num;
    }),
  bigPurchaseDays: intStringSchema(1, 365, "Big purchase threshold"),
});

export const setWalletLifetimeRoleSchema = z.object({
  walletId: z.string().min(1),
  role: z.enum(LIFETIME_WALLET_ROLES).nullable(),
});

const survivalItemFields = {
  name: z.string().trim().min(1, "Name is required.").max(60),
  monthlyAmount: rupiahIntSchema({
    min: 1,
    requiredMessage: "Monthly amount is required.",
    minMessage: "Amount must be at least Rp 1.",
  }),
  categoryId: z.string().min(1).nullable().optional(),
  note: z.string().trim().max(200).optional(),
};

export const createSurvivalItemSchema = z.object(survivalItemFields);

export const updateSurvivalItemSchema = z.object({
  id: z.string().min(1),
  ...survivalItemFields,
});

export type LifetimeWalletRoleValue = (typeof LIFETIME_WALLET_ROLES)[number];

export type UpdateLifetimeProfileInput = z.input<typeof updateLifetimeProfileSchema>;
export type SetWalletLifetimeRoleInput = z.input<typeof setWalletLifetimeRoleSchema>;
export type CreateSurvivalItemInput = z.input<typeof createSurvivalItemSchema>;
export type UpdateSurvivalItemInput = z.input<typeof updateSurvivalItemSchema>;

export type ParsedUpdateLifetimeProfileInput = z.output<typeof updateLifetimeProfileSchema>;
export type ParsedSetWalletLifetimeRoleInput = z.output<typeof setWalletLifetimeRoleSchema>;
export type ParsedCreateSurvivalItemInput = z.output<typeof createSurvivalItemSchema>;
export type ParsedUpdateSurvivalItemInput = z.output<typeof updateSurvivalItemSchema>;

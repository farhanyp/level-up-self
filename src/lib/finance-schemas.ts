import { z } from "zod";
import { optionalRupiahIntSchema, rupiahIntSchema } from "./schema-helpers";

export const WALLET_TYPES = [
  "CASH",
  "BANK",
  "E_WALLET",
  "BUDGET_ENVELOPE",
  "SAVINGS",
] as const;

export const FINANCE_CATEGORY_TYPES = ["INCOME", "EXPENSE"] as const;
export const TRANSACTION_TYPES = ["INCOME", "EXPENSE", "TRANSFER"] as const;
export const DEBT_ENTRY_KINDS = ["ADD", "REPAY"] as const;

const walletFields = {
  name: z.string().trim().min(1, "Nama dompet wajib diisi.").max(60),
  type: z.enum(WALLET_TYPES).default("BUDGET_ENVELOPE"),
  description: z.string().trim().max(200).optional(),
  initialBalance: rupiahIntSchema({ min: 0 }).default("0"),
  minBalance: rupiahIntSchema({ min: 0 }).default("0"),
  monthlyTarget: optionalRupiahIntSchema({ min: 1 }),
  isLocked: z.boolean().default(false),
  includeInTotal: z.boolean().default(true),
};

export const createWalletSchema = z.object(walletFields);

export const updateWalletSchema = z.object({
  id: z.string().min(1),
  ...walletFields,
});

export const createFinanceCategorySchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi.").max(50),
  type: z.enum(FINANCE_CATEGORY_TYPES),
});

export const updateFinanceCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Nama kategori wajib diisi.").max(50),
  type: z.enum(FINANCE_CATEGORY_TYPES),
});

const transactionFields = {
  type: z.enum(TRANSACTION_TYPES),
  amount: rupiahIntSchema({
    min: 1,
    requiredMessage: "Nominal wajib diisi.",
    minMessage: "Nominal minimal Rp 1.",
  }),
  feeAmount: rupiahIntSchema({ min: 0 }).default("0"),
  walletId: z.string().min(1).nullable().optional(),
  targetWalletId: z.string().min(1).nullable().optional(),
  categoryId: z.string().min(1).nullable().optional(),
  title: z.string().trim().max(120).optional(),
  note: z.string().trim().max(300).optional(),
  coverFromWalletId: z.string().min(1).nullable().optional(),
  coverFeeAmount: rupiahIntSchema({ min: 0 }).default("0"),
  debtPartyId: z.string().min(1).nullable().optional(),
  newDebtPartyName: z.string().trim().max(60).optional(),
  debtKind: z.enum(DEBT_ENTRY_KINDS).optional(),
  debtAmount: optionalRupiahIntSchema({ min: 1 }),
  activeDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD).")
    .optional(),
};

function refineTransaction(
  data: {
    type: "INCOME" | "EXPENSE" | "TRANSFER";
    feeAmount: number;
    walletId?: string | null;
    targetWalletId?: string | null;
    categoryId?: string | null;
    title?: string;
    coverFromWalletId?: string | null;
    coverFeeAmount: number;
    debtPartyId?: string | null;
    newDebtPartyName?: string;
    debtKind?: "ADD" | "REPAY";
    debtAmount?: number | null;
  },
  ctx: z.RefinementCtx
) {
  if (data.debtPartyId && data.newDebtPartyName?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["newDebtPartyName"],
      message: "Pilih orang yang sudah ada atau isi nama baru, jangan keduanya.",
    });
  }
  const hasDebtTarget = Boolean(
    data.debtPartyId || data.newDebtPartyName?.trim()
  );
  const resolvedDebtKind = data.debtKind ?? "ADD";
  const allowNoSourceWallet =
    hasDebtTarget &&
    resolvedDebtKind === "ADD" &&
    (data.type === "EXPENSE" || data.type === "TRANSFER");
  const allowNoTargetWallet =
    hasDebtTarget && resolvedDebtKind === "REPAY" && data.type === "TRANSFER";

  if (!data.walletId && !allowNoSourceWallet) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["walletId"],
      message: "Dompet wajib dipilih.",
    });
  }
  if (data.debtAmount != null && !hasDebtTarget) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["debtAmount"],
      message: "Pilih orang terlebih dahulu untuk mencatat nominal utang.",
    });
  }
  if (data.coverFromWalletId && data.type !== "EXPENSE") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["coverFromWalletId"],
      message: "Tutup kekurangan otomatis hanya berlaku untuk pengeluaran.",
    });
  }
  if (data.coverFromWalletId && !data.walletId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["coverFromWalletId"],
      message: "Tutup kekurangan otomatis hanya berlaku saat memakai dompet.",
    });
  }
  if (
    data.coverFromWalletId &&
    data.walletId &&
    data.coverFromWalletId === data.walletId
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["coverFromWalletId"],
      message: "Dompet penutup harus berbeda dari dompet pembayaran.",
    });
  }
  if (data.coverFeeAmount > 0 && !data.coverFromWalletId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["coverFeeAmount"],
      message: "Pilih dompet penutup untuk mengisi biaya transfer.",
    });
  }

  if (data.type === "TRANSFER") {
    if (!data.walletId && data.feeAmount > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["feeAmount"],
        message: "Biaya admin memerlukan dompet asal.",
      });
    }
    if (!data.targetWalletId && !allowNoTargetWallet) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetWalletId"],
        message: "Dompet tujuan wajib dipilih untuk transfer.",
      });
    } else if (
      data.walletId &&
      data.targetWalletId &&
      data.targetWalletId === data.walletId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetWalletId"],
        message: "Dompet tujuan harus berbeda dari dompet asal.",
      });
    }
    return;
  }

  if (!data.categoryId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["categoryId"],
      message: "Kategori wajib dipilih untuk pemasukan dan pengeluaran.",
    });
  }
  if (!data.title || data.title.trim().length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["title"],
      message: "Nama item atau keterangan wajib diisi.",
    });
  }
  if (data.feeAmount > 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["feeAmount"],
      message: "Biaya admin hanya berlaku untuk transfer.",
    });
  }
}

export const createTransactionSchema = z
  .object(transactionFields)
  .superRefine(refineTransaction);

export const updateTransactionSchema = z
  .object({
    id: z.string().min(1),
    ...transactionFields,
  })
  .superRefine(refineTransaction);

export const createDebtPartySchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(60),
  note: z.string().trim().max(200).optional(),
});

export const updateDebtPartySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Nama wajib diisi.").max(60),
  note: z.string().trim().max(200).optional(),
});

export const createDebtEntrySchema = z.object({
  partyId: z.string().min(1, "Orang wajib dipilih."),
  kind: z.enum(DEBT_ENTRY_KINDS),
  amount: rupiahIntSchema({
    min: 1,
    requiredMessage: "Nominal wajib diisi.",
    minMessage: "Nominal minimal Rp 1.",
  }),
  title: z.string().trim().min(1, "Keterangan wajib diisi.").max(120),
  note: z.string().trim().max(300).optional(),
  activeDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD).")
    .optional(),
});

export type WalletTypeValue = (typeof WALLET_TYPES)[number];
export type FinanceCategoryTypeValue = (typeof FINANCE_CATEGORY_TYPES)[number];
export type TransactionTypeValue = (typeof TRANSACTION_TYPES)[number];
export type DebtEntryKindValue = (typeof DEBT_ENTRY_KINDS)[number];

export const WALLET_TYPE_LABELS: Record<WalletTypeValue, string> = {
  CASH: "Tunai",
  BANK: "Bank",
  E_WALLET: "E-Wallet",
  BUDGET_ENVELOPE: "Amplop",
  SAVINGS: "Tabungan",
};

export type CreateWalletInput = z.input<typeof createWalletSchema>;
export type UpdateWalletInput = z.input<typeof updateWalletSchema>;
export type CreateFinanceCategoryInput = z.input<typeof createFinanceCategorySchema>;
export type UpdateFinanceCategoryInput = z.input<typeof updateFinanceCategorySchema>;
export type CreateTransactionInput = z.input<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.input<typeof updateTransactionSchema>;
export type CreateDebtPartyInput = z.input<typeof createDebtPartySchema>;
export type UpdateDebtPartyInput = z.input<typeof updateDebtPartySchema>;
export type CreateDebtEntryInput = z.input<typeof createDebtEntrySchema>;

export type ParsedCreateWalletInput = z.output<typeof createWalletSchema>;
export type ParsedUpdateWalletInput = z.output<typeof updateWalletSchema>;
export type ParsedCreateFinanceCategoryInput = z.output<typeof createFinanceCategorySchema>;
export type ParsedUpdateFinanceCategoryInput = z.output<typeof updateFinanceCategorySchema>;
export type ParsedCreateTransactionInput = z.output<typeof createTransactionSchema>;
export type ParsedUpdateTransactionInput = z.output<typeof updateTransactionSchema>;
export type ParsedCreateDebtPartyInput = z.output<typeof createDebtPartySchema>;
export type ParsedUpdateDebtPartyInput = z.output<typeof updateDebtPartySchema>;
export type ParsedCreateDebtEntryInput = z.output<typeof createDebtEntrySchema>;

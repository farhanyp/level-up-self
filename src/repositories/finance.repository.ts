import type {
  FinanceCategoryType,
  Prisma,
  TransactionType,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { DbClient } from "./user.repository";

export function findActiveWallets(userId: string, db: DbClient = prisma) {
  return db.wallet.findMany({
    where: { userId, isArchived: false },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export function findAllWallets(userId: string, db: DbClient = prisma) {
  return db.wallet.findMany({
    where: { userId },
    orderBy: [{ isArchived: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: { select: { transactions: true, incomingTransfers: true } },
    },
  });
}

export function findWalletByIdForUser(
  walletId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.wallet.findFirstOrThrow({
    where: { id: walletId, userId },
  });
}

export function findWalletsByIdsForUser(
  walletIds: string[],
  userId: string,
  db: DbClient = prisma
) {
  if (walletIds.length === 0) return Promise.resolve([]);
  return db.wallet.findMany({
    where: { userId, id: { in: walletIds } },
  });
}

export function createWalletRecord(
  data: Prisma.WalletUncheckedCreateInput,
  db: DbClient = prisma
) {
  return db.wallet.create({ data });
}

export function updateWalletRecord(
  walletId: string,
  userId: string,
  data: Prisma.WalletUncheckedUpdateManyInput,
  db: DbClient = prisma
) {
  return db.wallet.updateMany({ where: { id: walletId, userId }, data });
}

export async function snapshotWalletNamesOnTransactions(
  userId: string,
  walletId: string,
  walletName: string,
  db: DbClient = prisma
) {
  await Promise.all([
    db.financeTransaction.updateMany({
      where: { userId, walletId },
      data: { walletNameSnapshot: walletName },
    }),
    db.financeTransaction.updateMany({
      where: { userId, targetWalletId: walletId },
      data: { targetWalletNameSnapshot: walletName },
    }),
  ]);
}

export function deleteWalletRecord(
  walletId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.wallet.deleteMany({ where: { id: walletId, userId } });
}

export function findActiveFinanceCategories(
  userId: string,
  db: DbClient = prisma
) {
  return db.financeCategory.findMany({
    where: { userId, isArchived: false },
    orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export function findAllFinanceCategories(
  userId: string,
  db: DbClient = prisma
) {
  return db.financeCategory.findMany({
    where: { userId },
    orderBy: [
      { isArchived: "asc" },
      { type: "asc" },
      { sortOrder: "asc" },
      { createdAt: "asc" },
    ],
    include: { _count: { select: { transactions: true } } },
  });
}

export function findFinanceCategoryByIdForUser(
  categoryId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.financeCategory.findFirstOrThrow({
    where: { id: categoryId, userId },
  });
}

export function createFinanceCategoryRecord(
  data: Prisma.FinanceCategoryUncheckedCreateInput,
  db: DbClient = prisma
) {
  return db.financeCategory.create({ data });
}

export function updateFinanceCategoryRecord(
  categoryId: string,
  userId: string,
  data: {
    name?: string;
    type?: FinanceCategoryType;
    isEssential?: boolean;
    isArchived?: boolean;
  },
  db: DbClient = prisma
) {
  return db.financeCategory.updateMany({
    where: { id: categoryId, userId },
    data,
  });
}

export function snapshotCategoryNameOnTransactions(
  userId: string,
  categoryId: string,
  categoryName: string,
  db: DbClient = prisma
) {
  return db.financeTransaction.updateMany({
    where: { userId, categoryId },
    data: { categoryNameSnapshot: categoryName },
  });
}

export function deleteFinanceCategoryRecord(
  categoryId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.financeCategory.deleteMany({ where: { id: categoryId, userId } });
}

const txInclude = {
  wallet: { select: { id: true, name: true } },
  targetWallet: { select: { id: true, name: true } },
  category: { select: { id: true, name: true, isEssential: true } },
  coverTransfers: {
    include: { wallet: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" as const },
    take: 1,
  },
  debtEntry: {
    include: { party: { select: { id: true, name: true } } },
  },
} satisfies Prisma.FinanceTransactionInclude;

export function findTransactionsInRange(
  userId: string,
  startDate: string,
  endDate: string,
  db: DbClient = prisma
) {
  return db.financeTransaction.findMany({
    where: {
      userId,
      activeDate: { gte: startDate, lte: endDate },
    },
    include: txInclude,
    orderBy: [{ activeDate: "desc" }, { occurredAt: "desc" }, { createdAt: "desc" }],
  });
}

export function findRecentTransactions(
  userId: string,
  limit: number,
  db: DbClient = prisma
) {
  return db.financeTransaction.findMany({
    where: { userId, linkedExpenseId: null },
    include: txInclude,
    orderBy: [{ activeDate: "desc" }, { occurredAt: "desc" }, { createdAt: "desc" }],
    take: limit,
  });
}

export function findTransactionByIdForUser(
  txId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.financeTransaction.findFirstOrThrow({
    where: { id: txId, userId },
    include: { coverTransfers: true, debtEntry: true },
  });
}

export function deleteCoverTransfersForExpense(
  expenseId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.financeTransaction.deleteMany({
    where: { userId, linkedExpenseId: expenseId },
  });
}

export function createTransactionRecord(
  data: Prisma.FinanceTransactionUncheckedCreateInput,
  db: DbClient = prisma
) {
  return db.financeTransaction.create({ data });
}

export function updateTransactionRecord(
  txId: string,
  userId: string,
  data: {
    type: TransactionType;
    amount: bigint;
    feeAmount: bigint;
    walletId: string | null;
    targetWalletId: string | null;
    categoryId: string | null;
    walletNameSnapshot: string | null;
    targetWalletNameSnapshot: string | null;
    categoryNameSnapshot: string | null;
    title: string;
    note: string | null;
    activeDate: string;
  },
  db: DbClient = prisma
) {
  return db.financeTransaction.updateMany({
    where: { id: txId, userId },
    data,
  });
}

export function deleteTransactionForUser(
  txId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.financeTransaction.deleteMany({
    where: { id: txId, userId },
  });
}

export function aggregatePrimaryWalletFlows(
  userId: string,
  walletIds?: string[],
  db: DbClient = prisma
) {
  return db.financeTransaction.groupBy({
    by: ["walletId", "type"],
    where: {
      userId,
      walletId: walletIds ? { in: walletIds } : { not: null },
    },
    _sum: { amount: true, feeAmount: true },
  });
}

export function aggregateIncomingTransferFlows(
  userId: string,
  walletIds?: string[],
  db: DbClient = prisma
) {
  return db.financeTransaction.groupBy({
    by: ["targetWalletId"],
    where: {
      userId,
      type: "TRANSFER",
      targetWalletId: walletIds ? { in: walletIds } : { not: null },
    },
    _sum: { amount: true },
  });
}

export function findActiveDebtParties(userId: string, db: DbClient = prisma) {
  return db.debtParty.findMany({
    where: { userId, isArchived: false },
    orderBy: [{ name: "asc" }],
    select: { id: true, name: true },
  });
}

export function findAllDebtPartiesWithEntries(
  userId: string,
  db: DbClient = prisma
) {
  return db.debtParty.findMany({
    where: { userId },
    orderBy: [{ isArchived: "asc" }, { name: "asc" }],
    include: {
      entries: {
        orderBy: [{ activeDate: "desc" }, { createdAt: "desc" }],
      },
    },
  });
}

export function findDebtPartyByIdForUser(
  partyId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.debtParty.findFirstOrThrow({
    where: { id: partyId, userId },
  });
}

export function findDebtPartyByNameForUser(
  name: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.debtParty.findFirst({
    where: { userId, name: { equals: name, mode: "insensitive" } },
  });
}

export function createDebtPartyRecord(
  data: Prisma.DebtPartyUncheckedCreateInput,
  db: DbClient = prisma
) {
  return db.debtParty.create({ data });
}

export function updateDebtPartyRecord(
  partyId: string,
  userId: string,
  data: Prisma.DebtPartyUncheckedUpdateManyInput,
  db: DbClient = prisma
) {
  return db.debtParty.updateMany({ where: { id: partyId, userId }, data });
}

export function deleteDebtPartyRecord(
  partyId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.debtParty.deleteMany({ where: { id: partyId, userId } });
}

export function createDebtEntryRecord(
  data: Prisma.DebtEntryUncheckedCreateInput,
  db: DbClient = prisma
) {
  return db.debtEntry.create({ data });
}

export function deleteDebtEntryByTransactionId(
  transactionId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.debtEntry.deleteMany({ where: { userId, transactionId } });
}

export function deleteDebtEntryForUser(
  entryId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.debtEntry.deleteMany({ where: { id: entryId, userId } });
}

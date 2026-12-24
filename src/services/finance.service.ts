import type { Prisma } from "@/generated/prisma/client";
import {
  computeAutoCoverShortfall,
  computeCashflowSeries,
  computeCategoryBreakdown,
  computeDebtPartyBalances,
  computeWalletBalances,
  computeWalletMonthlySpend,
  resolveReportDateRange,
  summarizeCashflow,
  type CashflowSeriesPoint,
  type CashflowSummary,
  type CategoryBreakdownItem,
  type FinanceTxInput,
  type IncomingTransferAggregate,
  type ReportDateRange,
  type WalletFlowAggregate,
} from "@/lib/finance-analytics";
import type {
  DebtEntryKindValue,
  FinanceCategoryTypeValue,
  ParsedCreateDebtEntryInput,
  ParsedCreateDebtPartyInput,
  ParsedCreateFinanceCategoryInput,
  ParsedCreateTransactionInput,
  ParsedCreateWalletInput,
  ParsedUpdateDebtPartyInput,
  ParsedUpdateFinanceCategoryInput,
  ParsedUpdateTransactionInput,
  ParsedUpdateWalletInput,
  TransactionTypeValue,
  WalletTypeValue,
} from "@/lib/finance-schemas";
import { formatRupiah } from "@/lib/formatters";
import { prisma } from "@/lib/prisma";
import { getActiveDate } from "@/lib/quest-dates";
import {
  aggregateIncomingTransferFlows,
  aggregatePrimaryWalletFlows,
  createDebtEntryRecord,
  createDebtPartyRecord,
  createFinanceCategoryRecord,
  createTransactionRecord,
  createWalletRecord,
  deleteCoverTransfersForExpense,
  deleteDebtEntryByTransactionId,
  deleteDebtEntryForUser,
  deleteDebtPartyRecord,
  deleteFinanceCategoryRecord,
  deleteTransactionForUser,
  deleteWalletRecord,
  findActiveDebtParties,
  findActiveFinanceCategories,
  findActiveWallets,
  findAllDebtPartiesWithEntries,
  findAllFinanceCategories,
  findAllWallets,
  findDebtPartyByIdForUser,
  findDebtPartyByNameForUser,
  findFinanceCategoryByIdForUser,
  findRecentTransactions,
  findTransactionByIdForUser,
  findTransactionsInRange,
  findWalletByIdForUser,
  findWalletsByIdsForUser,
  snapshotCategoryNameOnTransactions,
  snapshotWalletNamesOnTransactions,
  updateDebtPartyRecord,
  updateFinanceCategoryRecord,
  updateTransactionRecord,
  updateWalletRecord,
} from "@/repositories/finance.repository";
import { findUserProfile } from "@/repositories/user.repository";
import {
  getLifetimeContextForTx,
  type LifetimeSummaryCompactDTO,
} from "@/services/lifetime.service";

export interface WalletDTO {
  id: string;
  name: string;
  type: WalletTypeValue;
  description: string | null;
  initialBalance: number;
  minBalance: number;
  monthlyTarget: number | null;
  currentBalance: number;
  availableBalance: number;
  monthlySpent: number;
  isLocked: boolean;
  includeInTotal: boolean;
  isArchived: boolean;
  sortOrder: number;
  transactionCount: number;
}

export interface FinanceCategoryDTO {
  id: string;
  name: string;
  type: FinanceCategoryTypeValue;
  isEssential: boolean;
  isArchived: boolean;
  sortOrder: number;
  transactionCount: number;
}

export interface CoverTransferDTO {
  id: string;
  fromWalletId: string | null;
  fromWalletName: string;
  fromWalletDeleted: boolean;
  amount: number;
  feeAmount: number;
}

export interface TransactionDebtDTO {
  id: string;
  partyId: string;
  partyName: string;
  kind: DebtEntryKindValue;
  amount: number;
}

export interface DebtPartyOptionDTO {
  id: string;
  name: string;
}

export interface DebtEntryDTO {
  id: string;
  partyId: string;
  transactionId: string | null;
  kind: DebtEntryKindValue;
  amount: number;
  title: string;
  note: string | null;
  activeDate: string;
}

export interface DebtPartyDTO {
  id: string;
  name: string;
  note: string | null;
  isArchived: boolean;
  totalAdded: number;
  totalRepaid: number;
  netBalance: number;
  entryCount: number;
  entries: DebtEntryDTO[];
}

export interface FinanceDebtsPageDTO {
  activeDate: string;
  totalOwedToMe: number;
  totalYouOwe: number;
  openPartiesCount: number;
  parties: DebtPartyDTO[];
}

export interface FinanceTransactionDTO {
  id: string;
  type: TransactionTypeValue;
  amount: number;
  feeAmount: number;
  walletId: string | null;
  walletName: string;
  walletDeleted: boolean;
  targetWalletId: string | null;
  targetWalletName: string | null;
  targetWalletDeleted: boolean;
  categoryId: string | null;
  categoryName: string | null;
  categoryIsEssential: boolean;
  categoryDeleted: boolean;
  linkedExpenseId: string | null;
  coverTransfer: CoverTransferDTO | null;
  debtEntry: TransactionDebtDTO | null;
  title: string;
  note: string | null;
  activeDate: string;
}

export interface FinanceOverviewDTO {
  activeDate: string;
  monthKey: string;
  totalBalance: number;
  totalAvailableBalance: number;
  monthSummary: CashflowSummary;
  wallets: WalletDTO[];
  recentTransactions: FinanceTransactionDTO[];
  lifetime: LifetimeSummaryCompactDTO | null;
}

export interface FinanceWalletsPageDTO {
  activeDate: string;
  monthKey: string;
  totalBalance: number;
  totalAvailableBalance: number;
  wallets: WalletDTO[];
}

export interface FinanceTransactionsPageDTO {
  activeDate: string;
  startDate: string;
  endDate: string;
  wallets: WalletDTO[];
  categories: FinanceCategoryDTO[];
  debtParties: DebtPartyOptionDTO[];
  transactions: FinanceTransactionDTO[];
  lifetime: LifetimeSummaryCompactDTO | null;
}

export interface FinanceCategoriesPageDTO {
  categories: FinanceCategoryDTO[];
}

export interface WalletPeriodFlowDTO {
  walletId: string;
  walletName: string;
  walletType: WalletTypeValue;
  isLocked: boolean;
  inflow: number;
  outflow: number;
  currentBalance: number;
  availableBalance: number;
}

export interface FinanceReportsDTO {
  activeDate: string;
  range: ReportDateRange;
  summary: CashflowSummary;
  series: CashflowSeriesPoint[];
  expenseBreakdown: CategoryBreakdownItem[];
  incomeBreakdown: CategoryBreakdownItem[];
  walletFlows: WalletPeriodFlowDTO[];
}

function mapAggregates(
  primaryRows: Awaited<ReturnType<typeof aggregatePrimaryWalletFlows>>,
  incomingRows: Awaited<ReturnType<typeof aggregateIncomingTransferFlows>>
): {
  primaryFlows: WalletFlowAggregate[];
  incomingFlows: IncomingTransferAggregate[];
} {
  return {
    primaryFlows: primaryRows
      .filter((r): r is typeof r & { walletId: string } => Boolean(r.walletId))
      .map((r) => ({
        walletId: r.walletId,
        type: r.type as TransactionTypeValue,
        amountSum: Number(r._sum.amount ?? BigInt(0)),
        feeSum: Number(r._sum.feeAmount ?? BigInt(0)),
      })),
    incomingFlows: incomingRows
      .filter((r): r is typeof r & { targetWalletId: string } =>
        Boolean(r.targetWalletId)
      )
      .map((r) => ({
        targetWalletId: r.targetWalletId,
        amountSum: Number(r._sum.amount ?? BigInt(0)),
      })),
  };
}

function toTransactionDTO(
  row: Awaited<ReturnType<typeof findTransactionsInRange>>[number]
): FinanceTransactionDTO {
  const isDebtSource = !row.walletId && row.debtEntry?.kind === "ADD";
  const isDebtTarget =
    row.type === "TRANSFER" &&
    !row.targetWalletId &&
    row.debtEntry?.kind === "REPAY";

  const walletName =
    row.wallet?.name ??
    (isDebtSource
      ? `Debt: ${row.debtEntry!.party.name}`
      : row.walletNameSnapshot ?? "Deleted wallet");
  const targetWalletName =
    row.targetWallet?.name ??
    (isDebtTarget
      ? `Debt: ${row.debtEntry!.party.name}`
      : row.targetWalletNameSnapshot ?? null);
  const categoryName =
    row.category?.name ?? row.categoryNameSnapshot ?? null;

  const coverRow = row.coverTransfers[0] ?? null;
  const coverTransfer: CoverTransferDTO | null = coverRow
    ? {
        id: coverRow.id,
        fromWalletId: coverRow.walletId,
        fromWalletName:
          coverRow.wallet?.name ??
          coverRow.walletNameSnapshot ??
          "Deleted wallet",
        fromWalletDeleted: !coverRow.wallet,
        amount: Number(coverRow.amount),
        feeAmount: Number(coverRow.feeAmount),
      }
    : null;

  const debtEntry: TransactionDebtDTO | null = row.debtEntry
    ? {
        id: row.debtEntry.id,
        partyId: row.debtEntry.partyId,
        partyName: row.debtEntry.party.name,
        kind: row.debtEntry.kind as DebtEntryKindValue,
        amount: Number(row.debtEntry.amount),
      }
    : null;

  return {
    id: row.id,
    type: row.type as TransactionTypeValue,
    amount: Number(row.amount),
    feeAmount: Number(row.feeAmount),
    walletId: row.walletId,
    walletName,
    walletDeleted: !row.wallet && !isDebtSource,
    targetWalletId: row.targetWalletId,
    targetWalletName,
    targetWalletDeleted: Boolean(
      row.type === "TRANSFER" &&
        !row.targetWallet &&
        !isDebtTarget &&
        targetWalletName
    ),
    categoryId: row.categoryId,
    categoryName,
    categoryIsEssential: Boolean(row.category?.isEssential),
    categoryDeleted: Boolean(
      row.type !== "TRANSFER" && !row.category && categoryName
    ),
    linkedExpenseId: row.linkedExpenseId,
    coverTransfer,
    debtEntry,
    title: row.title,
    note: row.note,
    activeDate: row.activeDate,
  };
}

function toAnalyticsTx(tx: FinanceTransactionDTO): FinanceTxInput {
  return {
    type: tx.type,
    amount: tx.amount,
    feeAmount: tx.feeAmount,
    walletId: tx.walletId,
    targetWalletId: tx.targetWalletId,
    categoryId: tx.categoryId,
    categoryName: tx.categoryName,
    activeDate: tx.activeDate,
  };
}

type WalletRecordInput = {
  id: string;
  name: string;
  type: string;
  description: string | null;
  initialBalance: bigint;
  minBalance: bigint;
  monthlyTarget: bigint | null;
  isLocked: boolean;
  includeInTotal: boolean;
  isArchived: boolean;
  sortOrder: number;
  _count?: { transactions: number; incomingTransfers: number };
};

async function computeWalletsWithBalances(
  userId: string,
  wallets: WalletRecordInput[],
  monthlySpendMap: Map<string, number> = new Map()
): Promise<{
  walletDTOs: WalletDTO[];
  totalBalance: number;
  totalAvailableBalance: number;
}> {
  if (wallets.length === 0) {
    return { walletDTOs: [], totalBalance: 0, totalAvailableBalance: 0 };
  }

  const [primaryRows, incomingRows] = await Promise.all([
    aggregatePrimaryWalletFlows(userId),
    aggregateIncomingTransferFlows(userId),
  ]);
  const { primaryFlows, incomingFlows } = mapAggregates(
    primaryRows,
    incomingRows
  );

  const balanceResult = computeWalletBalances(
    wallets.map((w) => ({
      id: w.id,
      initialBalance: Number(w.initialBalance),
      minBalance: Number(w.minBalance),
      includeInTotal: w.includeInTotal,
      isArchived: w.isArchived,
    })),
    primaryFlows,
    incomingFlows
  );

  const walletDTOs: WalletDTO[] = wallets.map((w) => {
    const bal = balanceResult.byWalletId.get(w.id) ?? {
      currentBalance: Number(w.initialBalance),
      availableBalance: Math.max(
        0,
        Number(w.initialBalance) - Number(w.minBalance)
      ),
    };
    return {
      id: w.id,
      name: w.name,
      type: w.type as WalletTypeValue,
      description: w.description,
      initialBalance: Number(w.initialBalance),
      minBalance: Number(w.minBalance),
      monthlyTarget: w.monthlyTarget !== null ? Number(w.monthlyTarget) : null,
      currentBalance: bal.currentBalance,
      availableBalance: bal.availableBalance,
      monthlySpent: monthlySpendMap.get(w.id) ?? 0,
      isLocked: w.isLocked,
      includeInTotal: w.includeInTotal,
      isArchived: w.isArchived,
      sortOrder: w.sortOrder,
      transactionCount: w._count
        ? w._count.transactions + w._count.incomingTransfers
        : 0,
    };
  });

  return {
    walletDTOs,
    totalBalance: balanceResult.totalBalance,
    totalAvailableBalance: balanceResult.totalAvailableBalance,
  };
}

/**
 * Reads current balances for the given walletIds inside an active transaction.
 */
async function getWalletBalancesMapTx(
  tx: Prisma.TransactionClient,
  userId: string,
  walletIds: (string | null | undefined)[]
) {
  const uniqueIds = [
    ...new Set(walletIds.filter((id): id is string => Boolean(id))),
  ];
  if (uniqueIds.length === 0) {
    return {
      wallets: [],
      byWalletId: new Map<
        string,
        { currentBalance: number; availableBalance: number }
      >(),
    };
  }

  const [wallets, primaryRows, incomingRows] = await Promise.all([
    findWalletsByIdsForUser(uniqueIds, userId, tx),
    aggregatePrimaryWalletFlows(userId, uniqueIds, tx),
    aggregateIncomingTransferFlows(userId, uniqueIds, tx),
  ]);
  const { primaryFlows, incomingFlows } = mapAggregates(
    primaryRows,
    incomingRows
  );

  const { byWalletId } = computeWalletBalances(
    wallets.map((w) => ({
      id: w.id,
      initialBalance: Number(w.initialBalance),
      minBalance: Number(w.minBalance),
      includeInTotal: w.includeInTotal,
      isArchived: w.isArchived,
    })),
    primaryFlows,
    incomingFlows
  );

  return { wallets, byWalletId };
}

/**
 * Ensures affected wallets never drop below Rp 0, and enforces `minBalance` on
 * outflows or balance-reducing edits/deletes when the wallet already met `minBalance`
 * (or when explicitly required for an outflow).
 */
async function assertWalletsValidAfterMutationTx(
  tx: Prisma.TransactionClient,
  userId: string,
  checks: {
    walletId: string;
    requireMinBalance: boolean;
    prevBalance?: number;
  }[]
): Promise<void> {
  if (checks.length === 0) return;

  const { wallets, byWalletId } = await getWalletBalancesMapTx(
    tx,
    userId,
    checks.map((c) => c.walletId)
  );
  const walletById = new Map(wallets.map((w) => [w.id, w]));

  for (const check of checks) {
    const w = walletById.get(check.walletId);
    const bal = byWalletId.get(check.walletId);
    if (!w || !bal) continue;

    if (bal.currentBalance < 0) {
      const deficit = Math.abs(bal.currentBalance);
      const before = check.prevBalance ?? bal.currentBalance + deficit;
      throw new Error(
        `Saldo dompet "${w.name}" tidak boleh negatif (saldo ${formatRupiah(
          Math.max(0, before)
        )}, kurang ${formatRupiah(deficit)}).`
      );
    }

    const min = Number(w.minBalance);
    if (check.requireMinBalance && bal.currentBalance < min) {
      const deficit = min - bal.currentBalance;
      const beforeAvailable =
        check.prevBalance !== undefined
          ? Math.max(0, check.prevBalance - min)
          : Math.max(0, bal.currentBalance + deficit - min);
      throw new Error(
        `Saldo dompet "${w.name}" tidak mencukupi (tersedia ${formatRupiah(
          beforeAvailable
        )}, minimum ${formatRupiah(min)}, kurang ${formatRupiah(deficit)}).`
      );
    }
  }
}

export async function createWallet(
  userId: string,
  data: ParsedCreateWalletInput
) {
  return prisma.$transaction(async (tx) => {
    return createWalletRecord(
      {
        userId,
        name: data.name,
        type: data.type,
        description: data.description || null,
        initialBalance: BigInt(data.initialBalance),
        minBalance: BigInt(data.minBalance),
        monthlyTarget:
          data.monthlyTarget != null ? BigInt(data.monthlyTarget) : null,
        isLocked: data.isLocked,
        includeInTotal: data.includeInTotal,
      },
      tx
    );
  });
}

export async function updateWallet(
  userId: string,
  data: ParsedUpdateWalletInput
) {
  return prisma.$transaction(async (tx) => {
    const existing = await findWalletByIdForUser(data.id, userId, tx);
    const { byWalletId: beforeMap } = await getWalletBalancesMapTx(tx, userId, [
      data.id,
    ]);
    const prevBalance = beforeMap.get(data.id)?.currentBalance ?? 0;

    await updateWalletRecord(
      data.id,
      userId,
      {
        name: data.name,
        type: data.type,
        description: data.description || null,
        initialBalance: BigInt(data.initialBalance),
        minBalance: BigInt(data.minBalance),
        monthlyTarget:
          data.monthlyTarget != null ? BigInt(data.monthlyTarget) : null,
        isLocked: data.isLocked,
        includeInTotal: data.includeInTotal,
      },
      tx
    );

    if (data.name !== existing.name) {
      await snapshotWalletNamesOnTransactions(userId, data.id, data.name, tx);
    }

    const initialLowered =
      data.initialBalance < Number(existing.initialBalance);
    const wasAboveMin = prevBalance >= Number(existing.minBalance);

    await assertWalletsValidAfterMutationTx(tx, userId, [
      {
        walletId: data.id,
        requireMinBalance: initialLowered && wasAboveMin,
        prevBalance,
      },
    ]);
  });
}

export async function toggleWalletLock(userId: string, walletId: string) {
  return prisma.$transaction(async (tx) => {
    const wallet = await findWalletByIdForUser(walletId, userId, tx);
    await updateWalletRecord(
      walletId,
      userId,
      { isLocked: !wallet.isLocked },
      tx
    );
  });
}

export async function archiveWallet(userId: string, walletId: string) {
  await findWalletByIdForUser(walletId, userId);
  return updateWalletRecord(walletId, userId, { isArchived: true });
}

export async function restoreWallet(userId: string, walletId: string) {
  await findWalletByIdForUser(walletId, userId);
  return updateWalletRecord(walletId, userId, { isArchived: false });
}

/**
 * Deletes a wallet while preserving all related transactions and their historical
 * wallet name snapshots (`ON DELETE SET NULL` in PostgreSQL).
 */
export async function deleteWallet(userId: string, walletId: string) {
  return prisma.$transaction(async (tx) => {
    const wallet = await findWalletByIdForUser(walletId, userId, tx);
    await snapshotWalletNamesOnTransactions(userId, walletId, wallet.name, tx);
    await deleteWalletRecord(walletId, userId, tx);
  });
}

function handleCategoryUniqueError(err: unknown, name: string): never {
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2002"
  ) {
    throw new Error(`Kategori "${name}" sudah ada.`);
  }
  throw err;
}

export async function createFinanceCategory(
  userId: string,
  data: ParsedCreateFinanceCategoryInput
) {
  try {
    return await createFinanceCategoryRecord({
      userId,
      name: data.name,
      type: data.type,
      isEssential: data.type === "EXPENSE" ? data.isEssential : false,
    });
  } catch (err) {
    handleCategoryUniqueError(err, data.name);
  }
}

export async function updateFinanceCategory(
  userId: string,
  data: ParsedUpdateFinanceCategoryInput
) {
  return prisma.$transaction(async (tx) => {
    const existing = await findFinanceCategoryByIdForUser(data.id, userId, tx);
    try {
      await updateFinanceCategoryRecord(
        data.id,
        userId,
        {
          name: data.name,
          type: data.type,
          isEssential: data.type === "EXPENSE" ? data.isEssential : false,
        },
        tx
      );
      if (data.name !== existing.name) {
        await snapshotCategoryNameOnTransactions(
          userId,
          data.id,
          data.name,
          tx
        );
      }
    } catch (err) {
      handleCategoryUniqueError(err, data.name);
    }
  });
}

export async function archiveFinanceCategory(
  userId: string,
  categoryId: string
) {
  await findFinanceCategoryByIdForUser(categoryId, userId);
  return updateFinanceCategoryRecord(categoryId, userId, { isArchived: true });
}

export async function restoreFinanceCategory(
  userId: string,
  categoryId: string
) {
  await findFinanceCategoryByIdForUser(categoryId, userId);
  return updateFinanceCategoryRecord(categoryId, userId, { isArchived: false });
}

/**
 * Deletes a category while keeping all related transactions intact with their
 * historical category name snapshot (`ON DELETE SET NULL` in PostgreSQL).
 */
export async function deleteFinanceCategory(
  userId: string,
  categoryId: string
) {
  return prisma.$transaction(async (tx) => {
    const category = await findFinanceCategoryByIdForUser(
      categoryId,
      userId,
      tx
    );
    await snapshotCategoryNameOnTransactions(
      userId,
      categoryId,
      category.name,
      tx
    );
    await deleteFinanceCategoryRecord(categoryId, userId, tx);
  });
}

/**
 * Creates, updates, or removes the DebtEntry linked to a FinanceTransaction
 * inside an active database transaction. Tracks your own debt (payable):
 * `ADD` increases what you owe them (default); `REPAY` reduces it.
 */
async function syncTransactionDebtTx(
  tx: Prisma.TransactionClient,
  input: {
    userId: string;
    transactionId: string;
    txAmount: number;
    title: string;
    note: string | null;
    activeDate: string;
    debtPartyId?: string | null;
    newDebtPartyName?: string;
    debtKind?: DebtEntryKindValue;
    debtAmount?: number | null;
  }
) {
  const newName = input.newDebtPartyName?.trim() ?? "";
  if (!input.debtPartyId && !newName) {
    await deleteDebtEntryByTransactionId(input.transactionId, input.userId, tx);
    return;
  }

  let partyId: string;
  if (input.debtPartyId) {
    const party = await findDebtPartyByIdForUser(
      input.debtPartyId,
      input.userId,
      tx
    );
    partyId = party.id;
  } else {
    const existing = await findDebtPartyByNameForUser(newName, input.userId, tx);
    if (existing) {
      partyId = existing.id;
    } else {
      const created = await createDebtPartyRecord(
        { userId: input.userId, name: newName },
        tx
      );
      partyId = created.id;
    }
  }

  const kind: DebtEntryKindValue = input.debtKind ?? "ADD";
  const amount = BigInt(input.debtAmount ?? input.txAmount);

  await deleteDebtEntryByTransactionId(input.transactionId, input.userId, tx);
  await createDebtEntryRecord(
    {
      userId: input.userId,
      partyId,
      transactionId: input.transactionId,
      kind,
      amount,
      title: input.title,
      note: input.note,
      activeDate: input.activeDate,
    },
    tx
  );
}

async function resolveDebtPartyLabelTx(
  tx: Prisma.TransactionClient,
  userId: string,
  debtPartyId?: string | null,
  newDebtPartyName?: string
): Promise<string | null> {
  if (debtPartyId) {
    const party = await findDebtPartyByIdForUser(debtPartyId, userId, tx);
    return party.name;
  }
  const trimmed = newDebtPartyName?.trim() ?? "";
  return trimmed || null;
}

export async function createTransaction(
  userId: string,
  data: ParsedCreateTransactionInput
) {
  return prisma.$transaction(async (tx) => {
    const [user, sourceWallet] = await Promise.all([
      findUserProfile(userId, tx),
      data.walletId
        ? findWalletByIdForUser(data.walletId, userId, tx)
        : Promise.resolve(null),
    ]);

    if (sourceWallet?.isArchived) {
      throw new Error(`Dompet "${sourceWallet.name}" sedang diarsipkan.`);
    }
    if (sourceWallet && data.type !== "INCOME" && sourceWallet.isLocked) {
      throw new Error(
        `Dompet "${sourceWallet.name}" sedang dikunci untuk dana keluar.`
      );
    }

    let targetWalletId: string | null = null;
    let targetWalletNameSnapshot: string | null = null;
    let categoryId: string | null = null;
    let categoryNameSnapshot: string | null = null;
    let title = data.title?.trim() ?? "";

    if (data.type === "TRANSFER") {
      const targetWallet = data.targetWalletId
        ? await findWalletByIdForUser(data.targetWalletId, userId, tx)
        : null;
      if (targetWallet?.isArchived) {
        throw new Error(
          `Dompet tujuan "${targetWallet.name}" sedang diarsipkan.`
        );
      }
      targetWalletId = targetWallet?.id ?? null;
      targetWalletNameSnapshot = targetWallet?.name ?? null;
      if (!title) {
        const debtLabel = await resolveDebtPartyLabelTx(
          tx,
          userId,
          data.debtPartyId,
          data.newDebtPartyName
        );
        const fromLabel = sourceWallet?.name ?? debtLabel ?? "Debt";
        const toLabel = targetWallet?.name ?? debtLabel ?? "Debt";
        title = `Transfer: ${fromLabel} → ${toLabel}`;
      }
    } else {
      if (!data.categoryId) throw new Error("Kategori wajib dipilih.");
      const category = await findFinanceCategoryByIdForUser(
        data.categoryId,
        userId,
        tx
      );
      if (category.isArchived) {
        throw new Error(`Kategori "${category.name}" sedang diarsipkan.`);
      }
      if (category.type !== data.type) {
        throw new Error(
          `Kategori "${category.name}" bukan kategori ${data.type.toLowerCase()}.`
        );
      }
      categoryId = category.id;
      categoryNameSnapshot = category.name;
    }

    const activeDate =
      data.activeDate ??
      getActiveDate(new Date(), user.timezone, user.dailyResetHour);

    const { byWalletId: beforeMap } = await getWalletBalancesMapTx(tx, userId, [
      sourceWallet?.id,
      data.coverFromWalletId,
    ]);
    const prevBalance = sourceWallet
      ? beforeMap.get(sourceWallet.id)?.currentBalance ?? 0
      : 0;

    const record = await createTransactionRecord(
      {
        userId,
        type: data.type,
        amount: BigInt(data.amount),
        feeAmount: BigInt(
          data.type === "TRANSFER" && sourceWallet ? data.feeAmount : 0
        ),
        walletId: sourceWallet?.id ?? null,
        targetWalletId,
        categoryId,
        walletNameSnapshot: sourceWallet?.name ?? null,
        targetWalletNameSnapshot,
        categoryNameSnapshot,
        title,
        note: data.note?.trim() || null,
        activeDate,
      },
      tx
    );

    const checks: {
      walletId: string;
      requireMinBalance: boolean;
      prevBalance?: number;
    }[] = [];

    if (sourceWallet && data.type === "EXPENSE" && data.coverFromWalletId) {
      const shortfall = computeAutoCoverShortfall({
        expenseAmount: data.amount,
        currentBalance: prevBalance,
        minBalance: Number(sourceWallet.minBalance),
      });

      if (shortfall > 0) {
        const coverWallet = await findWalletByIdForUser(
          data.coverFromWalletId,
          userId,
          tx
        );
        if (coverWallet.isArchived) {
          throw new Error(
            `Dompet penutup "${coverWallet.name}" sedang diarsipkan.`
          );
        }
        if (coverWallet.isLocked) {
          throw new Error(
            `Dompet penutup "${coverWallet.name}" sedang dikunci untuk dana keluar.`
          );
        }

        await createTransactionRecord(
          {
            userId,
            type: "TRANSFER",
            amount: BigInt(shortfall),
            feeAmount: BigInt(data.coverFeeAmount),
            walletId: coverWallet.id,
            targetWalletId: sourceWallet.id,
            categoryId: null,
            walletNameSnapshot: coverWallet.name,
            targetWalletNameSnapshot: sourceWallet.name,
            categoryNameSnapshot: null,
            linkedExpenseId: record.id,
            title: `Auto-cover: ${title}`,
            note: `Tutup kekurangan dari ${coverWallet.name} ke ${sourceWallet.name}`,
            activeDate,
          },
          tx
        );

        checks.push({
          walletId: coverWallet.id,
          requireMinBalance: true,
          prevBalance: beforeMap.get(coverWallet.id)?.currentBalance ?? 0,
        });
      }
    }

    if (sourceWallet && data.type !== "INCOME") {
      checks.push({
        walletId: sourceWallet.id,
        requireMinBalance: true,
        prevBalance,
      });
    }

    await assertWalletsValidAfterMutationTx(tx, userId, checks);
    await syncTransactionDebtTx(tx, {
      userId,
      transactionId: record.id,
      txAmount: data.amount,
      title,
      note: data.note?.trim() || null,
      activeDate,
      debtPartyId: data.debtPartyId,
      newDebtPartyName: data.newDebtPartyName,
      debtKind: data.debtKind,
      debtAmount: data.debtAmount,
    });
    return record;
  });
}

export async function updateTransaction(
  userId: string,
  data: ParsedUpdateTransactionInput
) {
  return prisma.$transaction(async (tx) => {
    const [existing, user, sourceWallet] = await Promise.all([
      findTransactionByIdForUser(data.id, userId, tx),
      findUserProfile(userId, tx),
      data.walletId
        ? findWalletByIdForUser(data.walletId, userId, tx)
        : Promise.resolve(null),
    ]);

    if (sourceWallet) {
      const oldOutflow =
        existing.walletId === sourceWallet.id && existing.type !== "INCOME"
          ? Number(existing.amount) +
            (existing.type === "TRANSFER" ? Number(existing.feeAmount) : 0)
          : 0;
      const newOutflow =
        data.type !== "INCOME"
          ? data.amount + (data.type === "TRANSFER" ? data.feeAmount : 0)
          : 0;

      if (sourceWallet.isLocked && newOutflow > oldOutflow) {
        throw new Error(
          `Dompet "${sourceWallet.name}" sedang dikunci untuk dana keluar.`
        );
      }
    }

    let targetWalletId: string | null = null;
    let targetWalletNameSnapshot: string | null = null;
    let categoryId: string | null = null;
    let categoryNameSnapshot: string | null = null;
    let title = data.title?.trim() ?? "";

    if (data.type === "TRANSFER") {
      const targetWallet = data.targetWalletId
        ? await findWalletByIdForUser(data.targetWalletId, userId, tx)
        : null;
      targetWalletId = targetWallet?.id ?? null;
      targetWalletNameSnapshot = targetWallet?.name ?? null;
      if (!title) {
        const debtLabel = await resolveDebtPartyLabelTx(
          tx,
          userId,
          data.debtPartyId,
          data.newDebtPartyName
        );
        const fromLabel = sourceWallet?.name ?? debtLabel ?? "Debt";
        const toLabel = targetWallet?.name ?? debtLabel ?? "Debt";
        title = `Transfer: ${fromLabel} → ${toLabel}`;
      }
    } else {
      if (!data.categoryId) throw new Error("Kategori wajib dipilih.");
      const category = await findFinanceCategoryByIdForUser(
        data.categoryId,
        userId,
        tx
      );
      if (category.type !== data.type) {
        throw new Error(
          `Kategori "${category.name}" bukan kategori ${data.type.toLowerCase()}.`
        );
      }
      categoryId = category.id;
      categoryNameSnapshot = category.name;
    }

    const activeDate =
      data.activeDate ??
      existing.activeDate ??
      getActiveDate(new Date(), user.timezone, user.dailyResetHour);

    const oldCoverIds = existing.coverTransfers.flatMap((c) => [
      c.walletId,
      c.targetWalletId,
    ]);
    const affectedIds = [
      ...new Set(
        [
          existing.walletId,
          existing.targetWalletId,
          ...oldCoverIds,
          sourceWallet?.id,
          targetWalletId,
          data.coverFromWalletId,
        ].filter((id): id is string => Boolean(id))
      ),
    ];
    const { wallets: beforeWallets, byWalletId: beforeMap } =
      await getWalletBalancesMapTx(tx, userId, affectedIds);
    const beforeMinMap = new Map(
      beforeWallets.map((w) => [w.id, Number(w.minBalance)])
    );

    if (existing.coverTransfers.length > 0) {
      await deleteCoverTransfersForExpense(data.id, userId, tx);
    }

    await updateTransactionRecord(
      data.id,
      userId,
      {
        type: data.type,
        amount: BigInt(data.amount),
        feeAmount: BigInt(
          data.type === "TRANSFER" && sourceWallet ? data.feeAmount : 0
        ),
        walletId: sourceWallet?.id ?? null,
        targetWalletId,
        categoryId,
        walletNameSnapshot: sourceWallet?.name ?? null,
        targetWalletNameSnapshot,
        categoryNameSnapshot,
        title,
        note: data.note?.trim() || null,
        activeDate,
      },
      tx
    );

    let createdCoverWalletId: string | null = null;
    if (sourceWallet && data.type === "EXPENSE" && data.coverFromWalletId) {
      const { byWalletId: midMap } = await getWalletBalancesMapTx(tx, userId, [
        sourceWallet.id,
      ]);
      const sourceBalanceAfterExpense =
        midMap.get(sourceWallet.id)?.currentBalance ?? 0;
      const shortfall = Math.max(
        0,
        Number(sourceWallet.minBalance) - sourceBalanceAfterExpense
      );

      if (shortfall > 0) {
        const coverWallet = await findWalletByIdForUser(
          data.coverFromWalletId,
          userId,
          tx
        );
        if (coverWallet.isArchived) {
          throw new Error(
            `Dompet penutup "${coverWallet.name}" sedang diarsipkan.`
          );
        }
        const prevCoverOutflow = existing.coverTransfers
          .filter((c) => c.walletId === coverWallet.id)
          .reduce(
            (sum, c) => sum + Number(c.amount) + Number(c.feeAmount),
            0
          );
        const newCoverOutflow = shortfall + data.coverFeeAmount;
        if (coverWallet.isLocked && newCoverOutflow > prevCoverOutflow) {
          throw new Error(
            `Dompet penutup "${coverWallet.name}" sedang dikunci untuk dana keluar.`
          );
        }

        await createTransactionRecord(
          {
            userId,
            type: "TRANSFER",
            amount: BigInt(shortfall),
            feeAmount: BigInt(data.coverFeeAmount),
            walletId: coverWallet.id,
            targetWalletId: sourceWallet.id,
            categoryId: null,
            walletNameSnapshot: coverWallet.name,
            targetWalletNameSnapshot: sourceWallet.name,
            categoryNameSnapshot: null,
            linkedExpenseId: data.id,
            title: `Auto-cover: ${title}`,
            note: `Tutup kekurangan dari ${coverWallet.name} ke ${sourceWallet.name}`,
            activeDate,
          },
          tx
        );
        createdCoverWalletId = coverWallet.id;
      }
    }

    const { byWalletId: afterMap } = await getWalletBalancesMapTx(
      tx,
      userId,
      affectedIds
    );

    await assertWalletsValidAfterMutationTx(
      tx,
      userId,
      affectedIds.map((id) => {
        const prev = beforeMap.get(id)?.currentBalance ?? 0;
        const next = afterMap.get(id)?.currentBalance ?? 0;
        const min = beforeMinMap.get(id) ?? 0;
        const isOutflowSource =
          (sourceWallet !== null &&
            id === sourceWallet.id &&
            data.type !== "INCOME") ||
          id === createdCoverWalletId;
        const droppedBelowMin = next < prev && prev >= min;
        return {
          walletId: id,
          requireMinBalance: isOutflowSource || droppedBelowMin,
          prevBalance: prev,
        };
      })
    );

    await syncTransactionDebtTx(tx, {
      userId,
      transactionId: data.id,
      txAmount: data.amount,
      title,
      note: data.note?.trim() || null,
      activeDate,
      debtPartyId: data.debtPartyId,
      newDebtPartyName: data.newDebtPartyName,
      debtKind: data.debtKind,
      debtAmount: data.debtAmount,
    });
  });
}

export async function deleteTransaction(userId: string, txId: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await findTransactionByIdForUser(txId, userId, tx);
    const oldCoverIds = existing.coverTransfers.flatMap((c) => [
      c.walletId,
      c.targetWalletId,
    ]);
    const affectedIds = [
      ...new Set(
        [existing.walletId, existing.targetWalletId, ...oldCoverIds].filter(
          (id): id is string => Boolean(id)
        )
      ),
    ];
    const { wallets: beforeWallets, byWalletId: beforeMap } =
      await getWalletBalancesMapTx(tx, userId, affectedIds);
    const beforeMinMap = new Map(
      beforeWallets.map((w) => [w.id, Number(w.minBalance)])
    );

    await deleteTransactionForUser(txId, userId, tx);

    const { byWalletId: afterMap } = await getWalletBalancesMapTx(
      tx,
      userId,
      affectedIds
    );

    await assertWalletsValidAfterMutationTx(
      tx,
      userId,
      affectedIds.map((id) => {
        const prev = beforeMap.get(id)?.currentBalance ?? 0;
        const next = afterMap.get(id)?.currentBalance ?? 0;
        const min = beforeMinMap.get(id) ?? 0;
        return {
          walletId: id,
          requireMinBalance: next < prev && prev >= min,
          prevBalance: prev,
        };
      })
    );
  });
}

export async function getFinanceOverviewData(
  userId: string,
  activeDate: string
): Promise<FinanceOverviewDTO> {
  const monthKey = activeDate.slice(0, 7);
  const monthRange = resolveReportDateRange(
    { mode: "MONTH", month: monthKey },
    activeDate
  );

  const [activeWallets, monthTxRows, recentRows, lifetime] = await Promise.all([
    findActiveWallets(userId),
    findTransactionsInRange(userId, monthRange.startDate, monthRange.endDate),
    findRecentTransactions(userId, 5),
    getLifetimeContextForTx(userId, activeDate),
  ]);

  const monthTxs = monthTxRows.map(toTransactionDTO);
  const analyticsTxs = monthTxs.map(toAnalyticsTx);
  const monthlySpendMap = computeWalletMonthlySpend(analyticsTxs, monthKey);

  const { walletDTOs, totalBalance, totalAvailableBalance } =
    await computeWalletsWithBalances(userId, activeWallets, monthlySpendMap);

  return {
    activeDate,
    monthKey,
    totalBalance,
    totalAvailableBalance,
    monthSummary: summarizeCashflow(analyticsTxs),
    wallets: walletDTOs,
    recentTransactions: recentRows.map(toTransactionDTO),
    lifetime,
  };
}

export async function getFinanceWalletsData(
  userId: string,
  activeDate: string
): Promise<FinanceWalletsPageDTO> {
  const monthKey = activeDate.slice(0, 7);
  const monthRange = resolveReportDateRange(
    { mode: "MONTH", month: monthKey },
    activeDate
  );

  const [allWallets, monthTxRows] = await Promise.all([
    findAllWallets(userId),
    findTransactionsInRange(userId, monthRange.startDate, monthRange.endDate),
  ]);

  const monthTxs = monthTxRows.map(toTransactionDTO);
  const monthlySpendMap = computeWalletMonthlySpend(
    monthTxs.map(toAnalyticsTx),
    monthKey
  );

  const { walletDTOs, totalBalance, totalAvailableBalance } =
    await computeWalletsWithBalances(userId, allWallets, monthlySpendMap);

  return {
    activeDate,
    monthKey,
    totalBalance,
    totalAvailableBalance,
    wallets: walletDTOs,
  };
}

export async function getFinanceTransactionsData(
  userId: string,
  activeDate: string,
  startDate: string,
  endDate: string
): Promise<FinanceTransactionsPageDTO> {
  const [activeWallets, activeCategories, activeDebtParties, txRows, lifetime] =
    await Promise.all([
      findActiveWallets(userId),
      findActiveFinanceCategories(userId),
      findActiveDebtParties(userId),
      findTransactionsInRange(userId, startDate, endDate),
      getLifetimeContextForTx(userId, activeDate),
    ]);

  const { walletDTOs } = await computeWalletsWithBalances(userId, activeWallets);

  return {
    activeDate,
    startDate,
    endDate,
    wallets: walletDTOs,
    categories: activeCategories.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type as FinanceCategoryTypeValue,
      isEssential: c.isEssential,
      isArchived: c.isArchived,
      sortOrder: c.sortOrder,
      transactionCount: 0,
    })),
    debtParties: activeDebtParties,
    transactions: txRows.map(toTransactionDTO),
    lifetime,
  };
}

export async function getFinanceCategoriesData(
  userId: string
): Promise<FinanceCategoriesPageDTO> {
  const categories = await findAllFinanceCategories(userId);
  return {
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type as FinanceCategoryTypeValue,
      isEssential: c.isEssential,
      isArchived: c.isArchived,
      sortOrder: c.sortOrder,
      transactionCount: c._count.transactions,
    })),
  };
}

export async function getFinanceReportsData(
  userId: string,
  activeDate: string,
  params: {
    mode?: string;
    month?: string;
    year?: string;
    from?: string;
    to?: string;
  }
): Promise<FinanceReportsDTO> {
  const range = resolveReportDateRange(params, activeDate);
  const [allWallets, txRows] = await Promise.all([
    findAllWallets(userId),
    findTransactionsInRange(userId, range.startDate, range.endDate),
  ]);

  const txs = txRows.map(toTransactionDTO);
  const analyticsTxs = txs.map(toAnalyticsTx);
  const { walletDTOs } = await computeWalletsWithBalances(userId, allWallets);

  const flowMap = new Map<string, { inflow: number; outflow: number }>();
  for (const w of walletDTOs) {
    flowMap.set(w.id, { inflow: 0, outflow: 0 });
  }
  for (const tx of txs) {
    if (tx.walletId) {
      const src = flowMap.get(tx.walletId);
      if (src) {
        if (tx.type === "INCOME") src.inflow += tx.amount;
        else if (tx.type === "EXPENSE") src.outflow += tx.amount;
        else if (tx.type === "TRANSFER") src.outflow += tx.amount + tx.feeAmount;
      }
    }
    if (tx.type === "TRANSFER" && tx.targetWalletId) {
      const dst = flowMap.get(tx.targetWalletId);
      if (dst) dst.inflow += tx.amount;
    }
  }

  const walletFlows: WalletPeriodFlowDTO[] = walletDTOs
    .filter((w) => {
      const f = flowMap.get(w.id);
      return !w.isArchived || (f && (f.inflow > 0 || f.outflow > 0));
    })
    .map((w) => {
      const f = flowMap.get(w.id) ?? { inflow: 0, outflow: 0 };
      return {
        walletId: w.id,
        walletName: w.name,
        walletType: w.type,
        isLocked: w.isLocked,
        inflow: f.inflow,
        outflow: f.outflow,
        currentBalance: w.currentBalance,
        availableBalance: w.availableBalance,
      };
    });

  return {
    activeDate,
    range,
    summary: summarizeCashflow(analyticsTxs),
    series: computeCashflowSeries(
      analyticsTxs,
      range.startDate,
      range.endDate,
      range.granularity
    ),
    expenseBreakdown: computeCategoryBreakdown(analyticsTxs, "EXPENSE"),
    incomeBreakdown: computeCategoryBreakdown(analyticsTxs, "INCOME"),
    walletFlows,
  };
}

export async function createDebtParty(
  userId: string,
  data: ParsedCreateDebtPartyInput
) {
  const existing = await findDebtPartyByNameForUser(data.name, userId);
  if (existing) {
    throw new Error(`Nama "${data.name}" sudah ada di daftar hutang.`);
  }
  return createDebtPartyRecord({
    userId,
    name: data.name,
    note: data.note || null,
  });
}

export async function updateDebtParty(
  userId: string,
  data: ParsedUpdateDebtPartyInput
) {
  await findDebtPartyByIdForUser(data.id, userId);
  const conflict = await findDebtPartyByNameForUser(data.name, userId);
  if (conflict && conflict.id !== data.id) {
    throw new Error(`Nama "${data.name}" sudah digunakan.`);
  }
  return updateDebtPartyRecord(data.id, userId, {
    name: data.name,
    note: data.note || null,
  });
}

export async function archiveDebtParty(userId: string, partyId: string) {
  await findDebtPartyByIdForUser(partyId, userId);
  return updateDebtPartyRecord(partyId, userId, { isArchived: true });
}

export async function restoreDebtParty(userId: string, partyId: string) {
  await findDebtPartyByIdForUser(partyId, userId);
  return updateDebtPartyRecord(partyId, userId, { isArchived: false });
}

export async function deleteDebtParty(userId: string, partyId: string) {
  await findDebtPartyByIdForUser(partyId, userId);
  return deleteDebtPartyRecord(partyId, userId);
}

export async function createDebtEntry(
  userId: string,
  data: ParsedCreateDebtEntryInput
) {
  const [party, user] = await Promise.all([
    findDebtPartyByIdForUser(data.partyId, userId),
    findUserProfile(userId),
  ]);
  const activeDate =
    data.activeDate ??
    getActiveDate(new Date(), user.timezone, user.dailyResetHour);
  return createDebtEntryRecord({
    userId,
    partyId: party.id,
    transactionId: null,
    kind: data.kind,
    amount: BigInt(data.amount),
    title: data.title,
    note: data.note || null,
    activeDate,
  });
}

export async function deleteDebtEntry(userId: string, entryId: string) {
  return deleteDebtEntryForUser(entryId, userId);
}

export async function getFinanceDebtsData(
  userId: string,
  activeDate: string
): Promise<FinanceDebtsPageDTO> {
  const rows = await findAllDebtPartiesWithEntries(userId);
  const flatEntries = rows.flatMap((p) =>
    p.entries.map((e) => ({
      partyId: p.id,
      kind: e.kind as DebtEntryKindValue,
      amount: Number(e.amount),
      isArchivedParty: p.isArchived,
    }))
  );
  const balances = computeDebtPartyBalances(
    rows.map((p) => p.id),
    flatEntries
  );

  const parties: DebtPartyDTO[] = rows.map((p) => {
    const summary = balances.byPartyId.get(p.id) ?? {
      totalAdded: 0,
      totalRepaid: 0,
      netBalance: 0,
    };
    return {
      id: p.id,
      name: p.name,
      note: p.note,
      isArchived: p.isArchived,
      totalAdded: summary.totalAdded,
      totalRepaid: summary.totalRepaid,
      netBalance: summary.netBalance,
      entryCount: p.entries.length,
      entries: p.entries.map((e) => ({
        id: e.id,
        partyId: e.partyId,
        transactionId: e.transactionId,
        kind: e.kind as DebtEntryKindValue,
        amount: Number(e.amount),
        title: e.title,
        note: e.note,
        activeDate: e.activeDate,
      })),
    };
  });

  return {
    activeDate,
    totalOwedToMe: balances.totalOwedToMe,
    totalYouOwe: balances.totalYouOwe,
    openPartiesCount: balances.openPartiesCount,
    parties,
  };
}

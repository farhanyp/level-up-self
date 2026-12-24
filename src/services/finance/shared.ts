import type { Prisma } from "@/generated/prisma/client";
import {
  computeWalletBalances,
  type FinanceTxInput,
  type IncomingTransferAggregate,
  type WalletBalanceInput,
  type WalletBalanceResult,
  type WalletFlowAggregate,
} from "@/lib/finance-analytics";
import type {
  DebtEntryKindValue,
  FinanceCategoryTypeValue,
  TransactionTypeValue,
  WalletTypeValue,
} from "@/lib/finance-schemas";
import { formatRupiah } from "@/lib/formatters";
import {
  aggregateIncomingTransferFlows,
  aggregatePrimaryWalletFlows,
  findTransactionsInRange,
  findWalletsByIdsForUser,
} from "@/repositories/finance.repository";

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

export type WalletRecordInput = {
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

export function mapFlowAggregates(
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

export function deriveWalletBalancesFromRows(
  wallets: {
    id: string;
    initialBalance: bigint;
    minBalance: bigint;
    includeInTotal: boolean;
    isArchived: boolean;
  }[],
  primaryRows: Awaited<ReturnType<typeof aggregatePrimaryWalletFlows>>,
  incomingRows: Awaited<ReturnType<typeof aggregateIncomingTransferFlows>>
): {
  byWalletId: Map<string, WalletBalanceResult>;
  totalBalance: number;
  totalAvailableBalance: number;
} {
  const { primaryFlows, incomingFlows } = mapFlowAggregates(
    primaryRows,
    incomingRows
  );
  const balanceInputs: WalletBalanceInput[] = wallets.map((w) => ({
    id: w.id,
    initialBalance: Number(w.initialBalance),
    minBalance: Number(w.minBalance),
    includeInTotal: w.includeInTotal,
    isArchived: w.isArchived,
  }));
  return computeWalletBalances(balanceInputs, primaryFlows, incomingFlows);
}

export function fallbackWalletBalance(wallet: {
  initialBalance: bigint;
  minBalance: bigint;
}): WalletBalanceResult {
  const currentBalance = Number(wallet.initialBalance);
  return {
    currentBalance,
    availableBalance: Math.max(0, currentBalance - Number(wallet.minBalance)),
  };
}

export async function computeWalletsWithBalances(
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
  const balanceResult = deriveWalletBalancesFromRows(
    wallets,
    primaryRows,
    incomingRows
  );

  const walletDTOs: WalletDTO[] = wallets.map((w) => {
    const bal =
      balanceResult.byWalletId.get(w.id) ?? fallbackWalletBalance(w);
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
export async function getWalletBalancesMapTx(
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
      byWalletId: new Map<string, WalletBalanceResult>(),
    };
  }

  const [wallets, primaryRows, incomingRows] = await Promise.all([
    findWalletsByIdsForUser(uniqueIds, userId, tx),
    aggregatePrimaryWalletFlows(userId, uniqueIds, tx),
    aggregateIncomingTransferFlows(userId, uniqueIds, tx),
  ]);
  const { byWalletId } = deriveWalletBalancesFromRows(
    wallets,
    primaryRows,
    incomingRows
  );

  return { wallets, byWalletId };
}

/**
 * Ensures affected wallets never drop below Rp 0, and enforces `minBalance` on
 * outflows or balance-reducing edits/deletes when the wallet already met `minBalance`
 * (or when explicitly required for an outflow).
 */
export async function assertWalletsValidAfterMutationTx(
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

export function toTransactionDTO(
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

export function toAnalyticsTx(tx: FinanceTransactionDTO): FinanceTxInput {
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

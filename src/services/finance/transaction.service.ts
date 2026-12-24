import type { Prisma } from "@/generated/prisma/client";
import {
  computeAutoCoverShortfall,
  computeCashflowSeries,
  computeCategoryBreakdown,
  computeWalletMonthlySpend,
  resolveReportDateRange,
  summarizeCashflow,
  type CashflowSeriesPoint,
  type CashflowSummary,
  type CategoryBreakdownItem,
  type ReportDateRange,
} from "@/lib/finance-analytics";
import type {
  FinanceCategoryTypeValue,
  ParsedCreateTransactionInput,
  ParsedUpdateTransactionInput,
  WalletTypeValue,
} from "@/lib/finance-schemas";
import { prisma } from "@/lib/prisma";
import { getActiveDate } from "@/lib/quest-dates";
import {
  createTransactionRecord,
  deleteCoverTransfersForExpense,
  deleteTransactionForUser,
  findActiveDebtParties,
  findActiveFinanceCategories,
  findActiveWallets,
  findAllWallets,
  findFinanceCategoryByIdForUser,
  findRecentTransactions,
  findTransactionByIdForUser,
  findTransactionsInRange,
  findWalletByIdForUser,
  updateTransactionRecord,
} from "@/repositories/finance.repository";
import { findUserProfile } from "@/repositories/user.repository";
import {
  getLifetimeContextForTx,
  type LifetimeSummaryCompactDTO,
} from "@/services/lifetime.service";
import {
  resolveDebtPartyLabelTx,
  syncTransactionDebtTx,
  type DebtPartyOptionDTO,
} from "./debt.service";
import {
  assertWalletsValidAfterMutationTx,
  computeWalletsWithBalances,
  getWalletBalancesMapTx,
  toAnalyticsTx,
  toTransactionDTO,
  type FinanceCategoryDTO,
  type FinanceTransactionDTO,
  type WalletDTO,
} from "./shared";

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

async function resolveTransactionDestinationTx(
  tx: Prisma.TransactionClient,
  input: {
    userId: string;
    data: ParsedCreateTransactionInput;
    sourceWalletName: string | null;
    rejectArchived: boolean;
  }
) {
  const { userId, data, sourceWalletName, rejectArchived } = input;
  let targetWalletId: string | null = null;
  let targetWalletNameSnapshot: string | null = null;
  let categoryId: string | null = null;
  let categoryNameSnapshot: string | null = null;
  let title = data.title?.trim() ?? "";

  if (data.type === "TRANSFER") {
    const targetWallet = data.targetWalletId
      ? await findWalletByIdForUser(data.targetWalletId, userId, tx)
      : null;
    if (rejectArchived && targetWallet?.isArchived) {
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
      const fromLabel = sourceWalletName ?? debtLabel ?? "Debt";
      const toLabel = targetWallet?.name ?? debtLabel ?? "Debt";
      title = `Transfer: ${fromLabel} → ${toLabel}`;
    }
    return {
      targetWalletId,
      targetWalletNameSnapshot,
      categoryId,
      categoryNameSnapshot,
      title,
    };
  }

  if (!data.categoryId) throw new Error("Kategori wajib dipilih.");
  const category = await findFinanceCategoryByIdForUser(
    data.categoryId,
    userId,
    tx
  );
  if (rejectArchived && category.isArchived) {
    throw new Error(`Kategori "${category.name}" sedang diarsipkan.`);
  }
  if (category.type !== data.type) {
    throw new Error(
      `Kategori "${category.name}" bukan kategori ${data.type.toLowerCase()}.`
    );
  }
  categoryId = category.id;
  categoryNameSnapshot = category.name;
  return {
    targetWalletId,
    targetWalletNameSnapshot,
    categoryId,
    categoryNameSnapshot,
    title,
  };
}

async function createAutoCoverTransferTx(
  tx: Prisma.TransactionClient,
  input: {
    userId: string;
    expenseId: string;
    sourceWallet: { id: string; name: string };
    coverFromWalletId: string;
    shortfall: number;
    coverFeeAmount: number;
    prevCoverOutflow: number;
    title: string;
    activeDate: string;
  }
): Promise<string> {
  const coverWallet = await findWalletByIdForUser(
    input.coverFromWalletId,
    input.userId,
    tx
  );
  if (coverWallet.isArchived) {
    throw new Error(`Dompet penutup "${coverWallet.name}" sedang diarsipkan.`);
  }
  const newCoverOutflow = input.shortfall + input.coverFeeAmount;
  if (coverWallet.isLocked && newCoverOutflow > input.prevCoverOutflow) {
    throw new Error(
      `Dompet penutup "${coverWallet.name}" sedang dikunci untuk dana keluar.`
    );
  }

  await createTransactionRecord(
    {
      userId: input.userId,
      type: "TRANSFER",
      amount: BigInt(input.shortfall),
      feeAmount: BigInt(input.coverFeeAmount),
      walletId: coverWallet.id,
      targetWalletId: input.sourceWallet.id,
      categoryId: null,
      walletNameSnapshot: coverWallet.name,
      targetWalletNameSnapshot: input.sourceWallet.name,
      categoryNameSnapshot: null,
      linkedExpenseId: input.expenseId,
      title: `Auto-cover: ${input.title}`,
      note: `Tutup kekurangan dari ${coverWallet.name} ke ${input.sourceWallet.name}`,
      activeDate: input.activeDate,
    },
    tx
  );

  return coverWallet.id;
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

    const {
      targetWalletId,
      targetWalletNameSnapshot,
      categoryId,
      categoryNameSnapshot,
      title,
    } = await resolveTransactionDestinationTx(tx, {
      userId,
      data,
      sourceWalletName: sourceWallet?.name ?? null,
      rejectArchived: true,
    });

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
        const coverWalletId = await createAutoCoverTransferTx(tx, {
          userId,
          expenseId: record.id,
          sourceWallet,
          coverFromWalletId: data.coverFromWalletId,
          shortfall,
          coverFeeAmount: data.coverFeeAmount,
          prevCoverOutflow: -1, // reject any locked cover wallet on create
          title,
          activeDate,
        });
        checks.push({
          walletId: coverWalletId,
          requireMinBalance: true,
          prevBalance: beforeMap.get(coverWalletId)?.currentBalance ?? 0,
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

    const {
      targetWalletId,
      targetWalletNameSnapshot,
      categoryId,
      categoryNameSnapshot,
      title,
    } = await resolveTransactionDestinationTx(tx, {
      userId,
      data,
      sourceWalletName: sourceWallet?.name ?? null,
      rejectArchived: false,
    });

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
        const prevCoverOutflow = existing.coverTransfers
          .filter((c) => c.walletId === data.coverFromWalletId)
          .reduce(
            (sum, c) => sum + Number(c.amount) + Number(c.feeAmount),
            0
          );
        createdCoverWalletId = await createAutoCoverTransferTx(tx, {
          userId,
          expenseId: data.id,
          sourceWallet,
          coverFromWalletId: data.coverFromWalletId,
          shortfall,
          coverFeeAmount: data.coverFeeAmount,
          prevCoverOutflow,
          title,
          activeDate,
        });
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

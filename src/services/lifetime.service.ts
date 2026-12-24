import { format, parseISO, subDays } from "date-fns";
import {
  computeDebtPartyBalances,
  computeWalletBalances,
  resolveReportDateRange,
} from "@/lib/finance-analytics";
import type { DebtEntryKindValue, WalletTypeValue } from "@/lib/finance-schemas";
import {
  computeNonEssentialReflection,
  computeSurvivalItemPaidAmount,
  computeSurvivalRunway,
  type NonEssentialReflectionResult,
  type SurvivalRunwayResult,
} from "@/lib/lifetime-analytics";
import type {
  LifetimeWalletRoleValue,
  ParsedCreateSurvivalItemInput,
  ParsedUpdateLifetimeProfileInput,
  ParsedUpdateSurvivalItemInput,
} from "@/lib/lifetime-schemas";
import {
  aggregateIncomingTransferFlows,
  aggregatePrimaryWalletFlows,
  findActiveFinanceCategories,
  findActiveWallets,
  findAllDebtPartiesWithEntries,
  findTransactionsInRange,
  findWalletByIdForUser,
} from "@/repositories/finance.repository";
import {
  createSurvivalItemRecord,
  deleteLifetimeWalletRole,
  deleteSurvivalItemRecord,
  findLifetimeProfile,
  findLifetimeWalletRoles,
  findSurvivalItemByIdForUser,
  findSurvivalItems,
  updateSurvivalItemRecord,
  upsertLifetimeProfile,
  upsertLifetimeWalletRole,
} from "@/repositories/lifetime.repository";

export interface LifetimeProfileDTO {
  monthlyIncome: number | null;
  monthlyWorkHours: number | null;
  bigPurchaseDays: number;
}

export interface SurvivalItemDTO {
  id: string;
  name: string;
  monthlyAmount: number;
  categoryId: string | null;
  categoryName: string | null;
  lastPaidMonth: string | null;
  paidAmountThisMonth: number;
  isPaidManually: boolean;
  isPaidThisMonth: boolean;
  note: string | null;
}

export interface LifetimeWalletRowDTO {
  id: string;
  name: string;
  type: WalletTypeValue;
  currentBalance: number;
  availableBalance: number;
  isLocked: boolean;
  role: LifetimeWalletRoleValue | null;
}

export interface LifetimeDebtBreakdownDTO {
  partyId: string;
  partyName: string;
  amount: number;
  daysCost: number;
}

export interface LifetimeSummaryCompactDTO {
  effectiveDailyBurn: number;
  usingActualBurn: boolean;
  totalFuel: number;
  totalDays: number;
  surviveUntilDate: string | null;
  hourlyWage: number | null;
  bigPurchaseDays: number;
  month1Secured: boolean;
  month1Shortfall: number;
}

export interface FinanceLifetimePageDTO {
  activeDate: string;
  monthKey: string;
  profile: LifetimeProfileDTO;
  runway: SurvivalRunwayResult;
  reflection: NonEssentialReflectionResult;
  survivalItems: SurvivalItemDTO[];
  wallets: LifetimeWalletRowDTO[];
  expenseCategories: { id: string; name: string; isEssential: boolean }[];
  totalYouOwe: number;
  debtBreakdowns: LifetimeDebtBreakdownDTO[];
}

async function computeLifetimeSnapshot(userId: string, activeDate: string) {
  const monthKey = activeDate.slice(0, 7);
  const monthRange = resolveReportDateRange(
    { mode: "MONTH", month: monthKey },
    activeDate
  );
  const start30 = format(subDays(parseISO(activeDate), 29), "yyyy-MM-dd");
  const queryStart =
    start30 < monthRange.startDate ? start30 : monthRange.startDate;
  const queryEnd =
    activeDate > monthRange.endDate ? activeDate : monthRange.endDate;

  const [
    profileRow,
    roleRows,
    itemRows,
    activeWallets,
    primaryRows,
    incomingRows,
    categories,
    txRows,
    debtPartyRows,
  ] = await Promise.all([
    findLifetimeProfile(userId),
    findLifetimeWalletRoles(userId),
    findSurvivalItems(userId),
    findActiveWallets(userId),
    aggregatePrimaryWalletFlows(userId),
    aggregateIncomingTransferFlows(userId),
    findActiveFinanceCategories(userId),
    findTransactionsInRange(userId, queryStart, queryEnd),
    findAllDebtPartiesWithEntries(userId),
  ]);

  const roleByWalletId = new Map<string, LifetimeWalletRoleValue>(
    roleRows.map((r) => [r.walletId, r.role as LifetimeWalletRoleValue])
  );

  const balanceResult = computeWalletBalances(
    activeWallets.map((w) => ({
      id: w.id,
      initialBalance: Number(w.initialBalance),
      minBalance: Number(w.minBalance),
      includeInTotal: w.includeInTotal,
      isArchived: w.isArchived,
    })),
    primaryRows
      .filter((r): r is typeof r & { walletId: string } => Boolean(r.walletId))
      .map((r) => ({
        walletId: r.walletId,
        type: r.type,
        amountSum: Number(r._sum.amount ?? BigInt(0)),
        feeSum: Number(r._sum.feeAmount ?? BigInt(0)),
      })),
    incomingRows
      .filter((r): r is typeof r & { targetWalletId: string } =>
        Boolean(r.targetWalletId)
      )
      .map((r) => ({
        targetWalletId: r.targetWalletId,
        amountSum: Number(r._sum.amount ?? BigInt(0)),
      }))
  );

  let essentialWalletBalance = 0;
  let operationalWalletBalance = 0;
  let savingsWalletBalance = 0;

  const wallets: LifetimeWalletRowDTO[] = activeWallets.map((w) => {
    const bal = balanceResult.byWalletId.get(w.id) ?? {
      currentBalance: Number(w.initialBalance),
      availableBalance: Math.max(
        0,
        Number(w.initialBalance) - Number(w.minBalance)
      ),
    };
    const role = roleByWalletId.get(w.id) ?? null;
    if (role === "ESSENTIAL") essentialWalletBalance += bal.currentBalance;
    else if (role === "OPERATIONAL")
      operationalWalletBalance += bal.currentBalance;
    else if (role === "SAVINGS") savingsWalletBalance += bal.currentBalance;

    return {
      id: w.id,
      name: w.name,
      type: w.type as WalletTypeValue,
      currentBalance: bal.currentBalance,
      availableBalance: bal.availableBalance,
      isLocked: w.isLocked,
      role,
    };
  });

  let actualEssential30d = 0;
  const paidByCategoryThisMonth = new Map<string, number>();

  for (const tx of txRows) {
    if (tx.type !== "EXPENSE") continue;
    const amt = Number(tx.amount);
    if (
      tx.category?.isEssential &&
      tx.activeDate >= start30 &&
      tx.activeDate <= activeDate
    ) {
      actualEssential30d += amt;
    }
    if (tx.categoryId && tx.activeDate.startsWith(monthKey)) {
      paidByCategoryThisMonth.set(
        tx.categoryId,
        (paidByCategoryThisMonth.get(tx.categoryId) ?? 0) + amt
      );
    }
  }

  const debtBalances = computeDebtPartyBalances(
    debtPartyRows.map((p) => p.id),
    debtPartyRows.flatMap((p) =>
      p.entries.map((e) => ({
        partyId: p.id,
        kind: e.kind as DebtEntryKindValue,
        amount: Number(e.amount),
        isArchivedParty: p.isArchived,
      }))
    )
  );

  const profile: LifetimeProfileDTO = {
    monthlyIncome:
      profileRow?.monthlyIncome != null
        ? Number(profileRow.monthlyIncome)
        : null,
    monthlyWorkHours: profileRow?.monthlyWorkHours ?? null,
    bigPurchaseDays: profileRow?.bigPurchaseDays ?? 3,
  };

  const runway = computeSurvivalRunway({
    activeDate,
    monthKey,
    survivalItems: itemRows.map((i) => ({
      id: i.id,
      monthlyAmount: Number(i.monthlyAmount),
      categoryId: i.categoryId,
      lastPaidMonth: i.lastPaidMonth,
    })),
    essentialWalletBalance,
    operationalWalletBalance,
    savingsWalletBalance,
    actualEssential30d,
    paidByCategoryThisMonth,
    totalYouOwe: debtBalances.totalYouOwe,
    monthlyIncome: profile.monthlyIncome,
    monthlyWorkHours: profile.monthlyWorkHours,
  });

  const reflection = computeNonEssentialReflection(
    txRows.map((tx) => ({
      type: tx.type,
      amount: Number(tx.amount),
      categoryId: tx.categoryId,
      categoryName: tx.category?.name ?? tx.categoryNameSnapshot ?? null,
      categoryIsEssential: Boolean(tx.category?.isEssential),
      activeDate: tx.activeDate,
    })),
    runway.effectiveDailyBurn,
    activeDate
  );

  const survivalItems: SurvivalItemDTO[] = itemRows.map((item) => {
    const monthlyAmount = Number(item.monthlyAmount);
    const paidAmountThisMonth = computeSurvivalItemPaidAmount(
      {
        id: item.id,
        monthlyAmount,
        categoryId: item.categoryId,
        lastPaidMonth: item.lastPaidMonth,
      },
      monthKey,
      paidByCategoryThisMonth
    );
    return {
      id: item.id,
      name: item.name,
      monthlyAmount,
      categoryId: item.categoryId,
      categoryName: item.category?.name ?? null,
      lastPaidMonth: item.lastPaidMonth,
      paidAmountThisMonth,
      isPaidManually: item.lastPaidMonth === monthKey,
      isPaidThisMonth: paidAmountThisMonth >= monthlyAmount,
      note: item.note,
    };
  });

  const debtBreakdowns: LifetimeDebtBreakdownDTO[] = debtPartyRows
    .filter((p) => !p.isArchived)
    .map((p) => {
      const amount = debtBalances.byPartyId.get(p.id)?.netBalance ?? 0;
      return {
        partyId: p.id,
        partyName: p.name,
        amount,
        daysCost:
          runway.effectiveDailyBurn > 0
            ? amount / runway.effectiveDailyBurn
            : 0,
      };
    })
    .filter((d) => d.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  return {
    activeDate,
    monthKey,
    profile,
    runway,
    reflection,
    survivalItems,
    wallets,
    expenseCategories: categories
      .filter((c) => c.type === "EXPENSE")
      .map((c) => ({
        id: c.id,
        name: c.name,
        isEssential: c.isEssential,
      })),
    totalYouOwe: debtBalances.totalYouOwe,
    debtBreakdowns,
  };
}

export async function getFinanceLifetimeData(
  userId: string,
  activeDate: string
): Promise<FinanceLifetimePageDTO> {
  return computeLifetimeSnapshot(userId, activeDate);
}

/**
 * Lightweight Life-Time summary for /finance Overview, /finance/transactions,
 * and TransactionFormModal inline time-cost awareness.
 */
export async function getLifetimeContextForTx(
  userId: string,
  activeDate: string
): Promise<LifetimeSummaryCompactDTO | null> {
  const data = await computeLifetimeSnapshot(userId, activeDate);
  if (
    data.runway.effectiveDailyBurn <= 0 &&
    data.wallets.every((w) => w.role === null)
  ) {
    return null;
  }
  return {
    effectiveDailyBurn: data.runway.effectiveDailyBurn,
    usingActualBurn: data.runway.usingActualBurn,
    totalFuel: data.runway.totalFuel,
    totalDays: data.runway.totalDays,
    surviveUntilDate: data.runway.surviveUntilDate,
    hourlyWage: data.runway.hourlyWage,
    bigPurchaseDays: data.profile.bigPurchaseDays,
    month1Secured: data.runway.month1Secured,
    month1Shortfall: data.runway.month1Shortfall,
  };
}

export async function updateLifetimeProfile(
  userId: string,
  data: ParsedUpdateLifetimeProfileInput
) {
  return upsertLifetimeProfile(userId, {
    monthlyIncome:
      data.monthlyIncome != null ? BigInt(data.monthlyIncome) : null,
    monthlyWorkHours: data.monthlyWorkHours ?? null,
    bigPurchaseDays: data.bigPurchaseDays,
  });
}

export async function setWalletLifetimeRole(
  userId: string,
  walletId: string,
  role: LifetimeWalletRoleValue | null
) {
  await findWalletByIdForUser(walletId, userId);
  if (!role) {
    await deleteLifetimeWalletRole(userId, walletId);
    return;
  }
  await upsertLifetimeWalletRole(userId, walletId, role);
}

export async function createSurvivalItem(
  userId: string,
  data: ParsedCreateSurvivalItemInput
) {
  return createSurvivalItemRecord({
    userId,
    name: data.name,
    monthlyAmount: BigInt(data.monthlyAmount),
    categoryId: data.categoryId || null,
    note: data.note || null,
  });
}

export async function updateSurvivalItem(
  userId: string,
  data: ParsedUpdateSurvivalItemInput
) {
  await findSurvivalItemByIdForUser(data.id, userId);
  return updateSurvivalItemRecord(data.id, userId, {
    name: data.name,
    monthlyAmount: BigInt(data.monthlyAmount),
    categoryId: data.categoryId || null,
    note: data.note || null,
  });
}

export async function toggleSurvivalItemPaid(
  userId: string,
  itemId: string,
  monthKey: string
) {
  const existing = await findSurvivalItemByIdForUser(itemId, userId);
  const nextMonth = existing.lastPaidMonth === monthKey ? null : monthKey;
  return updateSurvivalItemRecord(itemId, userId, {
    lastPaidMonth: nextMonth,
  });
}

export async function deleteSurvivalItem(userId: string, itemId: string) {
  await findSurvivalItemByIdForUser(itemId, userId);
  return deleteSurvivalItemRecord(itemId, userId);
}

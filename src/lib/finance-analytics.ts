import {
  differenceInCalendarDays,
  eachDayOfInterval,
  eachMonthOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
  subDays,
} from "date-fns";
import type {
  FinanceCategoryTypeValue,
  TransactionTypeValue,
} from "./finance-schemas";

export type ReportPeriodMode = "MONTH" | "7D" | "30D" | "YEAR" | "CUSTOM";
export type SeriesGranularity = "DAY" | "MONTH";

export interface WalletFlowAggregate {
  walletId: string;
  type: TransactionTypeValue;
  amountSum: number;
  feeSum: number;
}

export interface IncomingTransferAggregate {
  targetWalletId: string;
  amountSum: number;
}

export interface WalletBalanceInput {
  id: string;
  initialBalance: number;
  minBalance: number;
  includeInTotal: boolean;
  isArchived: boolean;
}

export interface WalletBalanceResult {
  currentBalance: number;
  availableBalance: number;
}

export interface FinanceTxInput {
  type: TransactionTypeValue;
  amount: number;
  feeAmount: number;
  walletId: string | null;
  targetWalletId: string | null;
  categoryId: string | null;
  categoryName: string | null;
  activeDate: string;
}

export interface CashflowSummary {
  totalIncome: number;
  totalExpense: number;
  totalTransferFee: number;
  totalTransferVolume: number;
  netCashflow: number;
  savingsRate: number | null;
  transactionCount: number;
}

export interface CategoryBreakdownItem {
  categoryId: string | null;
  categoryName: string;
  totalAmount: number;
  count: number;
  sharePct: number;
  isTransferFee?: boolean;
}

export interface CashflowSeriesPoint {
  key: string;
  label: string;
  income: number;
  expense: number;
  net: number;
}

export interface ReportDateRange {
  mode: ReportPeriodMode;
  startDate: string;
  endDate: string;
  label: string;
  granularity: SeriesGranularity;
}

/**
 * Computes derived current & available balances per wallet from initialBalance +
 * aggregated transaction flows. Avoids stored-balance drift on edits/deletes.
 */
export function computeWalletBalances(
  wallets: WalletBalanceInput[],
  primaryFlows: WalletFlowAggregate[],
  incomingFlows: IncomingTransferAggregate[]
): {
  byWalletId: Map<string, WalletBalanceResult>;
  totalBalance: number;
  totalAvailableBalance: number;
} {
  const deltaByWallet = new Map<string, number>();

  for (const flow of primaryFlows) {
    const prev = deltaByWallet.get(flow.walletId) ?? 0;
    if (flow.type === "INCOME") {
      deltaByWallet.set(flow.walletId, prev + flow.amountSum);
    } else if (flow.type === "EXPENSE") {
      deltaByWallet.set(flow.walletId, prev - flow.amountSum);
    } else if (flow.type === "TRANSFER") {
      deltaByWallet.set(flow.walletId, prev - flow.amountSum - flow.feeSum);
    }
  }

  for (const inc of incomingFlows) {
    const prev = deltaByWallet.get(inc.targetWalletId) ?? 0;
    deltaByWallet.set(inc.targetWalletId, prev + inc.amountSum);
  }

  const byWalletId = new Map<string, WalletBalanceResult>();
  let totalBalance = 0;
  let totalAvailableBalance = 0;

  for (const w of wallets) {
    const currentBalance = w.initialBalance + (deltaByWallet.get(w.id) ?? 0);
    const availableBalance = Math.max(0, currentBalance - w.minBalance);
    byWalletId.set(w.id, { currentBalance, availableBalance });

    if (!w.isArchived && w.includeInTotal) {
      totalBalance += currentBalance;
      totalAvailableBalance += availableBalance;
    }
  }

  return { byWalletId, totalBalance, totalAvailableBalance };
}

/**
 * Resolves a report period preset or custom date range into bounded YYYY-MM-DD dates.
 */
export function resolveReportDateRange(
  params: {
    mode?: string;
    month?: string;
    year?: string;
    from?: string;
    to?: string;
  },
  activeDate: string
): ReportDateRange {
  const today = parseISO(activeDate);
  const rawMode = params.mode?.toUpperCase();

  if (rawMode === "7D") {
    const start = format(subDays(today, 6), "yyyy-MM-dd");
    return {
      mode: "7D",
      startDate: start,
      endDate: activeDate,
      label: "Last 7 days",
      granularity: "DAY",
    };
  }

  if (rawMode === "30D") {
    const start = format(subDays(today, 29), "yyyy-MM-dd");
    return {
      mode: "30D",
      startDate: start,
      endDate: activeDate,
      label: "Last 30 days",
      granularity: "DAY",
    };
  }

  if (rawMode === "YEAR") {
    const validYear = /^\d{4}$/.test(params.year ?? "")
      ? params.year!
      : activeDate.slice(0, 4);
    return {
      mode: "YEAR",
      startDate: `${validYear}-01-01`,
      endDate: `${validYear}-12-31`,
      label: validYear,
      granularity: "MONTH",
    };
  }

  if (
    rawMode === "CUSTOM" &&
    params.from &&
    params.to &&
    /^\d{4}-\d{2}-\d{2}$/.test(params.from) &&
    /^\d{4}-\d{2}-\d{2}$/.test(params.to)
  ) {
    const startDate = params.from <= params.to ? params.from : params.to;
    const endDate = params.from <= params.to ? params.to : params.from;
    const span = differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1;
    const boundedStart =
      span > 730 ? format(subDays(parseISO(endDate), 729), "yyyy-MM-dd") : startDate;
    return {
      mode: "CUSTOM",
      startDate: boundedStart,
      endDate,
      label: `${boundedStart} – ${endDate}`,
      granularity: span > 62 ? "MONTH" : "DAY",
    };
  }

  const validMonth = /^\d{4}-\d{2}$/.test(params.month ?? "")
    ? params.month!
    : activeDate.slice(0, 7);
  const monthAnchor = parseISO(`${validMonth}-01`);
  return {
    mode: "MONTH",
    startDate: format(startOfMonth(monthAnchor), "yyyy-MM-dd"),
    endDate: format(endOfMonth(monthAnchor), "yyyy-MM-dd"),
    label: format(monthAnchor, "MMM yyyy"),
    granularity: "DAY",
  };
}

/**
 * Summarizes income, expense (including transfer admin fees), transfer volume, and savings rate.
 */
export function summarizeCashflow(transactions: FinanceTxInput[]): CashflowSummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let totalTransferFee = 0;
  let totalTransferVolume = 0;

  for (const tx of transactions) {
    if (tx.type === "INCOME") {
      totalIncome += tx.amount;
    } else if (tx.type === "EXPENSE") {
      totalExpense += tx.amount;
    } else if (tx.type === "TRANSFER") {
      totalTransferVolume += tx.amount;
      totalTransferFee += tx.feeAmount;
      totalExpense += tx.feeAmount;
    }
  }

  const netCashflow = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : null;

  return {
    totalIncome,
    totalExpense,
    totalTransferFee,
    totalTransferVolume,
    netCashflow,
    savingsRate,
    transactionCount: transactions.length,
  };
}

/**
 * Groups INCOME or EXPENSE transactions by category, sorted largest first.
 * Includes transfer admin fees under a dedicated "Biaya Admin Transfer" row on EXPENSE.
 */
export function computeCategoryBreakdown(
  transactions: FinanceTxInput[],
  type: FinanceCategoryTypeValue
): CategoryBreakdownItem[] {
  const buckets = new Map<
    string,
    { categoryId: string | null; categoryName: string; totalAmount: number; count: number; isTransferFee?: boolean }
  >();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type === type) {
      const label = tx.categoryName ?? "Tanpa Kategori";
      const key = tx.categoryId ?? `snapshot:${label}`;
      const existing = buckets.get(key) ?? {
        categoryId: tx.categoryId,
        categoryName: label,
        totalAmount: 0,
        count: 0,
      };
      existing.totalAmount += tx.amount;
      existing.count += 1;
      buckets.set(key, existing);
      grandTotal += tx.amount;
    } else if (type === "EXPENSE" && tx.type === "TRANSFER" && tx.feeAmount > 0) {
      const key = "__transfer_fee__";
      const existing = buckets.get(key) ?? {
        categoryId: null,
        categoryName: "Biaya Admin Transfer",
        totalAmount: 0,
        count: 0,
        isTransferFee: true,
      };
      existing.totalAmount += tx.feeAmount;
      existing.count += 1;
      buckets.set(key, existing);
      grandTotal += tx.feeAmount;
    }
  }

  return [...buckets.values()]
    .map((b) => ({
      ...b,
      sharePct: grandTotal > 0 ? Math.round((b.totalAmount / grandTotal) * 100) : 0,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);
}

/**
 * Builds daily or monthly income/expense series for CashflowChart.
 */
export function computeCashflowSeries(
  transactions: FinanceTxInput[],
  startDate: string,
  endDate: string,
  granularity: SeriesGranularity
): CashflowSeriesPoint[] {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [];
  }

  const buckets = new Map<string, { income: number; expense: number }>();

  for (const tx of transactions) {
    const key = granularity === "MONTH" ? tx.activeDate.slice(0, 7) : tx.activeDate;
    const entry = buckets.get(key) ?? { income: 0, expense: 0 };
    if (tx.type === "INCOME") {
      entry.income += tx.amount;
    } else if (tx.type === "EXPENSE") {
      entry.expense += tx.amount;
    } else if (tx.type === "TRANSFER" && tx.feeAmount > 0) {
      entry.expense += tx.feeAmount;
    }
    buckets.set(key, entry);
  }

  if (granularity === "MONTH") {
    return eachMonthOfInterval({ start, end }).map((d) => {
      const key = format(d, "yyyy-MM");
      const entry = buckets.get(key) ?? { income: 0, expense: 0 };
      return {
        key,
        label: format(d, "MMM"),
        income: entry.income,
        expense: entry.expense,
        net: entry.income - entry.expense,
      };
    });
  }

  return eachDayOfInterval({ start, end }).map((d) => {
    const key = format(d, "yyyy-MM-dd");
    const entry = buckets.get(key) ?? { income: 0, expense: 0 };
    return {
      key,
      label: key.slice(5),
      income: entry.income,
      expense: entry.expense,
      net: entry.income - entry.expense,
    };
  });
}

/**
 * Computes monthly EXPENSE spend per wallet (activeDate starting with YYYY-MM).
 */
export function computeWalletMonthlySpend(
  transactions: Pick<FinanceTxInput, "type" | "amount" | "feeAmount" | "walletId" | "activeDate">[],
  monthKey: string
): Map<string, number> {
  const spend = new Map<string, number>();
  for (const tx of transactions) {
    if (!tx.walletId || !tx.activeDate.startsWith(monthKey)) continue;
    if (tx.type === "EXPENSE") {
      spend.set(tx.walletId, (spend.get(tx.walletId) ?? 0) + tx.amount);
    } else if (tx.type === "TRANSFER" && tx.feeAmount > 0) {
      spend.set(tx.walletId, (spend.get(tx.walletId) ?? 0) + tx.feeAmount);
    }
  }
  return spend;
}

/**
 * Computes the exact auto-cover transfer amount needed so `currentBalance + transfer - expenseAmount >= minBalance`.
 */
export function computeAutoCoverShortfall(input: {
  expenseAmount: number;
  currentBalance: number;
  minBalance: number;
}): number {
  if (input.expenseAmount <= 0) return 0;
  const needed = input.minBalance + input.expenseAmount;
  return Math.max(0, needed - input.currentBalance);
}

export interface DebtPartySummary {
  totalAdded: number;
  totalRepaid: number;
  netBalance: number;
}

/**
 * Computes derived debt balances per party from ADD and REPAY entries.
 * Positive `netBalance` means you owe them; negative means overpaid / they owe you.
 */
export function computeDebtPartyBalances(
  partyIds: string[],
  entries: { partyId: string; kind: "ADD" | "REPAY"; amount: number; isArchivedParty?: boolean }[]
): {
  byPartyId: Map<string, DebtPartySummary>;
  totalYouOwe: number;
  totalOwedToMe: number;
  openPartiesCount: number;
} {
  const byPartyId = new Map<string, DebtPartySummary>();
  const archivedSet = new Set<string>();

  for (const id of partyIds) {
    byPartyId.set(id, { totalAdded: 0, totalRepaid: 0, netBalance: 0 });
  }

  for (const entry of entries) {
    if (entry.isArchivedParty) archivedSet.add(entry.partyId);
    const cur = byPartyId.get(entry.partyId) ?? {
      totalAdded: 0,
      totalRepaid: 0,
      netBalance: 0,
    };
    if (entry.kind === "ADD") {
      cur.totalAdded += entry.amount;
    } else {
      cur.totalRepaid += entry.amount;
    }
    cur.netBalance = cur.totalAdded - cur.totalRepaid;
    byPartyId.set(entry.partyId, cur);
  }

  let totalYouOwe = 0;
  let totalOwedToMe = 0;
  let openPartiesCount = 0;

  for (const [id, summary] of byPartyId.entries()) {
    if (archivedSet.has(id)) continue;
    if (summary.netBalance > 0) {
      totalYouOwe += summary.netBalance;
      openPartiesCount += 1;
    } else if (summary.netBalance < 0) {
      totalOwedToMe += Math.abs(summary.netBalance);
      openPartiesCount += 1;
    }
  }

  return { byPartyId, totalYouOwe, totalOwedToMe, openPartiesCount };
}

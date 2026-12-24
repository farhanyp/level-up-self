import { cacheTag } from "next/cache";
import {
  getFinanceCategoriesData,
  getFinanceDebtsData,
  getFinanceOverviewData,
  getFinanceReportsData,
  getFinanceTransactionsData,
  getFinanceWalletsData,
  type DebtEntryDTO,
  type DebtPartyDTO,
  type DebtPartyOptionDTO,
  type FinanceCategoriesPageDTO,
  type FinanceCategoryDTO,
  type FinanceDebtsPageDTO,
  type FinanceOverviewDTO,
  type FinanceReportsDTO,
  type FinanceTransactionDTO,
  type FinanceTransactionsPageDTO,
  type FinanceWalletsPageDTO,
  type TransactionDebtDTO,
  type WalletDTO,
  type WalletPeriodFlowDTO,
} from "@/services/finance.service";
import {
  getFinanceLifetimeData,
  type FinanceLifetimePageDTO,
  type LifetimeDebtBreakdownDTO,
  type LifetimeProfileDTO,
  type LifetimeSummaryCompactDTO,
  type LifetimeWalletRowDTO,
  type SurvivalItemDTO,
} from "@/services/lifetime.service";
import { getGrowthMetricsWithStats, type GrowthMetricDTO } from "@/services/growth.service";
import {
  getManageQuestsData,
  getQuestBoardData,
  getSummaryAnalyticsData,
  type DashboardGrowthMetricDTO,
  type QuestDTO,
  type SummaryAnalyticsDTO,
} from "@/services/summary.service";

export type {
  DashboardGrowthMetricDTO,
  DebtEntryDTO,
  DebtPartyDTO,
  DebtPartyOptionDTO,
  FinanceCategoriesPageDTO,
  FinanceCategoryDTO,
  FinanceDebtsPageDTO,
  FinanceLifetimePageDTO,
  FinanceOverviewDTO,
  FinanceReportsDTO,
  FinanceTransactionDTO,
  FinanceTransactionsPageDTO,
  FinanceWalletsPageDTO,
  GrowthMetricDTO,
  LifetimeDebtBreakdownDTO,
  LifetimeProfileDTO,
  LifetimeSummaryCompactDTO,
  LifetimeWalletRowDTO,
  QuestDTO,
  SummaryAnalyticsDTO,
  SurvivalItemDTO,
  TransactionDebtDTO,
  WalletDTO,
  WalletPeriodFlowDTO,
};

export async function getCachedQuestBoard(userId: string, activeDate: string) {
  "use cache";
  cacheTag(`quests-${userId}`);
  cacheTag(`summary-${userId}`);
  cacheTag(`growth-${userId}`);
  return getQuestBoardData(userId, activeDate);
}

export async function getCachedManageQuests(userId: string, activeDate: string) {
  "use cache";
  cacheTag(`quests-${userId}`);
  cacheTag(`growth-${userId}`);
  return getManageQuestsData(userId, activeDate);
}

export async function getCachedGrowthMetrics(userId: string, activeDate: string) {
  "use cache";
  cacheTag(`growth-${userId}`);
  cacheTag(`quests-${userId}`);
  return getGrowthMetricsWithStats(userId, activeDate, { lookbackDays: 90 });
}

export async function getCachedSummaryAnalytics(
  userId: string,
  activeDate: string
) {
  "use cache";
  cacheTag(`summary-${userId}`);
  cacheTag(`quests-${userId}`);
  cacheTag(`growth-${userId}`);
  return getSummaryAnalyticsData(userId, activeDate);
}

export async function getCachedFinanceOverview(
  userId: string,
  activeDate: string
) {
  "use cache";
  cacheTag(`finance-${userId}`);
  return getFinanceOverviewData(userId, activeDate);
}

export async function getCachedFinanceWallets(
  userId: string,
  activeDate: string
) {
  "use cache";
  cacheTag(`finance-${userId}`);
  return getFinanceWalletsData(userId, activeDate);
}

export async function getCachedFinanceTransactions(
  userId: string,
  activeDate: string,
  startDate: string,
  endDate: string
) {
  "use cache";
  cacheTag(`finance-${userId}`);
  return getFinanceTransactionsData(userId, activeDate, startDate, endDate);
}

export async function getCachedFinanceCategories(userId: string) {
  "use cache";
  cacheTag(`finance-${userId}`);
  return getFinanceCategoriesData(userId);
}

export async function getCachedFinanceDebts(
  userId: string,
  activeDate: string
) {
  "use cache";
  cacheTag(`finance-${userId}`);
  return getFinanceDebtsData(userId, activeDate);
}

export async function getCachedFinanceLifetime(
  userId: string,
  activeDate: string
) {
  "use cache";
  cacheTag(`finance-${userId}`);
  return getFinanceLifetimeData(userId, activeDate);
}

export async function getCachedFinanceReports(
  userId: string,
  activeDate: string,
  mode: string,
  month: string,
  year: string,
  from: string,
  to: string
) {
  "use cache";
  cacheTag(`finance-${userId}`);
  return getFinanceReportsData(userId, activeDate, {
    mode: mode || undefined,
    month: month || undefined,
    year: year || undefined,
    from: from || undefined,
    to: to || undefined,
  });
}


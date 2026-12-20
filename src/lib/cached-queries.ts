import { cacheTag } from "next/cache";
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
  GrowthMetricDTO,
  QuestDTO,
  SummaryAnalyticsDTO,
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


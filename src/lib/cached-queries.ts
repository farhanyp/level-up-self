import { cacheTag } from "next/cache";
import {
  getManageQuestsData,
  getQuestBoardData,
  getSummaryAnalyticsData,
  type QuestDTO,
} from "@/services/summary.service";

export type { QuestDTO };

export async function getCachedQuestBoard(userId: string, activeDate: string) {
  "use cache";
  cacheTag(`quests-${userId}`);
  cacheTag(`summary-${userId}`);
  return getQuestBoardData(userId, activeDate);
}

export async function getCachedManageQuests(userId: string, activeDate: string) {
  "use cache";
  cacheTag(`quests-${userId}`);
  return getManageQuestsData(userId, activeDate);
}

export async function getCachedSummaryAnalytics(
  userId: string,
  activeDate: string
) {
  "use cache";
  cacheTag(`summary-${userId}`);
  cacheTag(`quests-${userId}`);
  return getSummaryAnalyticsData(userId, activeDate);
}

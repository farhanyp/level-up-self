import type { Prisma } from "@/generated/prisma/client";
import { computeStreaks } from "@/lib/analytics";
import { prisma } from "@/lib/prisma";
import {
  FrequencyType,
  ScheduleConfig,
  getActiveDate,
  getPeriodKey,
  isQuestDueOnDate,
} from "@/lib/quest-dates";
import type {
  ParsedCreateQuestInput,
  ParsedUpdateQuestInput,
} from "@/lib/quest-schemas";
import {
  createQuestLog,
  createQuestRecord,
  deleteQuestLog,
  deleteQuestRecord,
  findActiveQuests,
  findQuestByIdForUser,
  findQuestLogUnique,
  findQuestLogsByPeriods,
  snapshotQuestReferences,
  updateQuestRecord,
} from "@/repositories/quest.repository";
import {
  findDailySummary,
  findRecentSummaries,
  upsertDailySummary,
} from "@/repositories/summary.repository";
import {
  findUserProfile,
  updateUserPreferences,
  updateUserStreak,
} from "@/repositories/user.repository";

export interface TodaySummaryDTO {
  activeDate: string;
  dueCount: number;
  completedCount: number;
  focusMinutes: number;
  isDailyClear: boolean;
  isRestDay: boolean;
  currentStreak: number;
  longestStreak: number;
}

export async function recomputeDailySummaryTx(
  tx: Prisma.TransactionClient,
  userId: string,
  activeDate: string
): Promise<TodaySummaryDTO> {
  const [quests, logs, existingSummary] = await Promise.all([
    findActiveQuests(userId, tx),
    findQuestLogsByPeriods(userId, [activeDate], tx),
    findDailySummary(userId, activeDate, tx),
  ]);

  const dueQuestIds = new Set(
    quests
      .filter((q) =>
        isQuestDueOnDate(
          q.frequencyType as FrequencyType,
          q.scheduleConfig as unknown as ScheduleConfig,
          activeDate
        )
      )
      .map((q) => q.id)
  );

  const dueCount = dueQuestIds.size;
  const completedCount = logs.filter((l) => dueQuestIds.has(l.questId)).length;
  const isRestDay = existingSummary?.isRestDay ?? false;
  const isDailyClear = dueCount > 0 && completedCount >= dueCount;

  const summary = await upsertDailySummary(
    userId,
    activeDate,
    {
      dueCount,
      completedCount,
      focusMinutes: existingSummary?.focusMinutes ?? 0,
      isDailyClear,
      isRestDay,
    },
    { dueCount, completedCount, isDailyClear },
    tx
  );

  const recentSummaries = await findRecentSummaries(userId, activeDate, 400, tx);
  const { currentStreak, longestStreak } = computeStreaks(
    recentSummaries,
    activeDate
  );
  const todayQualified = summary.isDailyClear || summary.isRestDay;

  await updateUserStreak(
    userId,
    {
      currentStreak,
      longestStreak,
      lastClearDate: todayQualified ? activeDate : undefined,
    },
    tx
  );

  return {
    activeDate: summary.activeDate,
    dueCount: summary.dueCount,
    completedCount: summary.completedCount,
    focusMinutes: summary.focusMinutes,
    isDailyClear: summary.isDailyClear,
    isRestDay: summary.isRestDay,
    currentStreak,
    longestStreak,
  };
}

export async function createQuest(
  userId: string,
  data: ParsedCreateQuestInput
) {
  return prisma.$transaction(async (tx) => {
    const quest = await createQuestRecord(
      {
        userId,
        title: data.title,
        description: data.description || null,
        category: data.category,
        frequencyType: data.frequencyType,
        scheduleConfig: data.scheduleConfig,
      },
      tx
    );
    const user = await findUserProfile(userId, tx);
    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    const todaySummary = await recomputeDailySummaryTx(tx, userId, activeDate);
    return { quest, todaySummary };
  });
}

export async function updateQuest(
  userId: string,
  data: ParsedUpdateQuestInput
) {
  return prisma.$transaction(async (tx) => {
    await updateQuestRecord(
      data.id,
      userId,
      {
        title: data.title,
        description: data.description || null,
        category: data.category,
        frequencyType: data.frequencyType,
        scheduleConfig: data.scheduleConfig,
      },
      tx
    );
    const user = await findUserProfile(userId, tx);
    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    return recomputeDailySummaryTx(tx, userId, activeDate);
  });
}

export async function archiveQuest(userId: string, questId: string) {
  return prisma.$transaction(async (tx) => {
    await updateQuestRecord(questId, userId, { isArchived: true }, tx);
    const user = await findUserProfile(userId, tx);
    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    return recomputeDailySummaryTx(tx, userId, activeDate);
  });
}

export async function restoreQuest(userId: string, questId: string) {
  return prisma.$transaction(async (tx) => {
    await updateQuestRecord(questId, userId, { isArchived: false }, tx);
    const user = await findUserProfile(userId, tx);
    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    return recomputeDailySummaryTx(tx, userId, activeDate);
  });
}

/**
 * Deletes a quest while preserving all related completion logs, focus sessions,
 * and linked growth metrics (snapshots titles before ON DELETE SET NULL).
 */
export async function deleteQuest(userId: string, questId: string) {
  return prisma.$transaction(async (tx) => {
    const quest = await findQuestByIdForUser(questId, userId, tx);
    await snapshotQuestReferences(userId, questId, quest.title, tx);
    await deleteQuestRecord(questId, userId, tx);
    const user = await findUserProfile(userId, tx);
    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    return recomputeDailySummaryTx(tx, userId, activeDate);
  });
}

export async function toggleQuestCompletion(userId: string, questId: string) {
  return prisma.$transaction(async (tx) => {
    const [user, quest] = await Promise.all([
      findUserProfile(userId, tx),
      findQuestByIdForUser(questId, userId, tx),
    ]);

    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    const periodKey = getPeriodKey(
      quest.frequencyType as FrequencyType,
      quest.scheduleConfig as unknown as ScheduleConfig,
      activeDate
    );

    const existing = await findQuestLogUnique(questId, periodKey, tx);
    let completed: boolean;
    if (existing) {
      await deleteQuestLog(existing.id, tx);
      completed = false;
    } else {
      await createQuestLog({ questId, userId, periodKey }, tx);
      completed = true;
    }

    const todaySummary = await recomputeDailySummaryTx(tx, userId, activeDate);
    return { questId, periodKey, completed, todaySummary };
  });
}

export async function toggleRestDay(userId: string): Promise<TodaySummaryDTO> {
  return prisma.$transaction(async (tx) => {
    const user = await findUserProfile(userId, tx);
    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    const existing = await findDailySummary(userId, activeDate, tx);
    const nextRestDay = !(existing?.isRestDay ?? false);

    await upsertDailySummary(
      userId,
      activeDate,
      { isRestDay: nextRestDay },
      { isRestDay: nextRestDay },
      tx
    );
    return recomputeDailySummaryTx(tx, userId, activeDate);
  });
}

export async function getTodaySummaryForUser(
  userId: string
): Promise<TodaySummaryDTO> {
  return prisma.$transaction(async (tx) => {
    const user = await findUserProfile(userId, tx);
    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    return recomputeDailySummaryTx(tx, userId, activeDate);
  });
}

export async function saveUserPreferences(
  userId: string,
  data: { timezone: string; dailyResetHour: number }
) {
  return updateUserPreferences(userId, data);
}

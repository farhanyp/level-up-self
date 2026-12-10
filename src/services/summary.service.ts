import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subWeeks,
} from "date-fns";
import {
  FrequencyType,
  ScheduleConfig,
  getIsoWeekKey,
  getPeriodKey,
  isFlexibleQuest,
  isQuestDueOnDate,
} from "@/lib/quest-dates";
import {
  findActiveQuests,
  findAllQuests,
  findQuestLogsByPeriods,
} from "@/repositories/quest.repository";
import { findRecentFocusSessions } from "@/repositories/focus.repository";
import {
  findDailySummary,
  findSummariesInRange,
} from "@/repositories/summary.repository";
import { findUserProfile } from "@/repositories/user.repository";

export interface QuestDTO {
  id: string;
  title: string;
  description: string | null;
  frequencyType: FrequencyType;
  scheduleConfig: ScheduleConfig;
  isArchived: boolean;
  sortOrder: number;
  periodKey: string;
  isDueToday: boolean;
  isFlexible: boolean;
  completed: boolean;
}

export async function getQuestBoardData(userId: string, activeDate: string) {
  const [user, quests, logs, summary] = await Promise.all([
    findUserProfile(userId),
    findActiveQuests(userId),
    findQuestLogsByPeriods(userId, [
      activeDate,
      getIsoWeekKey(activeDate),
      activeDate.slice(0, 7),
      activeDate.slice(0, 4),
    ]),
    findDailySummary(userId, activeDate),
  ]);

  const logSet = new Set(logs.map((l) => `${l.questId}:${l.periodKey}`));

  const questDTOs: QuestDTO[] = quests.map((q) => {
    const freq = q.frequencyType as FrequencyType;
    const cfg = q.scheduleConfig as unknown as ScheduleConfig;
    const periodKey = getPeriodKey(freq, cfg, activeDate);
    return {
      id: q.id,
      title: q.title,
      description: q.description,
      frequencyType: freq,
      scheduleConfig: cfg,
      isArchived: q.isArchived,
      sortOrder: q.sortOrder,
      periodKey,
      isDueToday: isQuestDueOnDate(freq, cfg, activeDate),
      isFlexible: isFlexibleQuest(freq, cfg),
      completed: logSet.has(`${q.id}:${periodKey}`),
    };
  });

  const dueToday = questDTOs.filter((q) => q.isDueToday);
  const completedToday = dueToday.filter((q) => q.completed).length;

  return {
    user,
    activeDate,
    quests: questDTOs,
    todaySummary: {
      activeDate,
      dueCount: summary?.dueCount ?? dueToday.length,
      completedCount: summary?.completedCount ?? completedToday,
      focusMinutes: summary?.focusMinutes ?? 0,
      isDailyClear:
        summary?.isDailyClear ??
        (dueToday.length > 0 && completedToday >= dueToday.length),
      isRestDay: summary?.isRestDay ?? false,
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
    },
  };
}

export async function getManageQuestsData(
  userId: string,
  activeDate: string
): Promise<{ activeDate: string; quests: QuestDTO[] }> {
  const quests = await findAllQuests(userId);
  const questDTOs: QuestDTO[] = quests.map((q) => {
    const freq = q.frequencyType as FrequencyType;
    const cfg = q.scheduleConfig as unknown as ScheduleConfig;
    return {
      id: q.id,
      title: q.title,
      description: q.description,
      frequencyType: freq,
      scheduleConfig: cfg,
      isArchived: q.isArchived,
      sortOrder: q.sortOrder,
      periodKey: getPeriodKey(freq, cfg, activeDate),
      isDueToday: isQuestDueOnDate(freq, cfg, activeDate),
      isFlexible: isFlexibleQuest(freq, cfg),
      completed: false,
    };
  });

  return { activeDate, quests: questDTOs };
}

export async function getSummaryAnalyticsData(
  userId: string,
  activeDate: string
) {
  const today = parseISO(activeDate);
  const yearStart = format(subDays(today, 364), "yyyy-MM-dd");
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
  const prevWeekStart = subWeeks(weekStart, 1);
  const prevWeekEnd = subDays(weekStart, 1);
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);

  const weekKey = getIsoWeekKey(activeDate);
  const monthKey = activeDate.slice(0, 7);
  const yearKey = activeDate.slice(0, 4);

  const [user, summaries, quests, periodLogs, recentSessions] = await Promise.all([
    findUserProfile(userId),
    findSummariesInRange(userId, yearStart, activeDate),
    findActiveQuests(userId),
    findQuestLogsByPeriods(userId, [weekKey, monthKey, yearKey]),
    findRecentFocusSessions(userId, 8),
  ]);

  const summaryMap = new Map(summaries.map((s) => [s.activeDate, s]));

  const calcRangeRate = (start: Date, end: Date) => {
    const days = eachDayOfInterval({ start, end }).map((d) =>
      format(d, "yyyy-MM-dd")
    );
    let due = 0;
    let completed = 0;
    let focusMin = 0;
    for (const d of days) {
      const s = summaryMap.get(d);
      if (s) {
        due += s.dueCount;
        completed += s.completedCount;
        focusMin += s.focusMinutes;
      }
    }
    const rate = due > 0 ? Math.round((completed / due) * 100) : 0;
    return { due, completed, focusMin, rate };
  };

  const thisWeek = calcRangeRate(weekStart, today < weekEnd ? today : weekEnd);
  const lastWeek = calcRangeRate(prevWeekStart, prevWeekEnd);
  const thisMonth = calcRangeRate(
    monthStart,
    today < monthEnd ? today : monthEnd
  );

  const heatmapYear = eachDayOfInterval({
    start: subDays(today, 364),
    end: today,
  }).map((d) => {
    const dateStr = format(d, "yyyy-MM-dd");
    const s = summaryMap.get(dateStr);
    const pct =
      s && s.dueCount > 0 ? Math.round((s.completedCount / s.dueCount) * 100) : 0;
    return {
      date: dateStr,
      pct,
      isDailyClear: s?.isDailyClear ?? false,
      isRestDay: s?.isRestDay ?? false,
      focusMinutes: s?.focusMinutes ?? 0,
    };
  });

  const productiveDays = summaries.filter(
    (s) => s.isDailyClear || s.completedCount > 0
  ).length;
  const totalFocusYear = summaries.reduce((acc, s) => acc + s.focusMinutes, 0);

  const logSet = new Set(periodLogs.map((l) => `${l.questId}:${l.periodKey}`));
  const byFlex = (freq: FrequencyType, key: string) =>
    quests
      .filter(
        (q) =>
          q.frequencyType === freq &&
          (q.scheduleConfig as { mode?: string }).mode === "FLEXIBLE"
      )
      .map((q) => ({
        id: q.id,
        title: q.title,
        completed: logSet.has(`${q.id}:${key}`),
      }));

  return {
    activeDate,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    productiveDays,
    totalFocusYear,
    thisWeek,
    lastWeek,
    thisMonth,
    heatmapYear,
    flexibleStatus: {
      weekly: byFlex("WEEKLY", weekKey),
      monthly: byFlex("MONTHLY", monthKey),
      yearly: byFlex("YEARLY", yearKey),
    },
    recentFocusSessions: recentSessions.map((s) => ({
      id: s.id,
      label: s.label,
      questTitle: s.quest?.title ?? null,
      durationMin: Math.max(1, Math.round(s.durationSec / 60)),
      completedAt: s.completedAt ? s.completedAt.toISOString() : null,
    })),
  };
}

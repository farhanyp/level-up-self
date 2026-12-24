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
  computeDailyCompletionPoint,
  computeQuestConsistency,
  countScheduledQuestsOnDate,
  summarizePeriodRates,
  type DailyCompletionPoint,
  type PeriodRateSummary,
  type QuestCategory,
  type QuestConsistencyItem,
} from "@/lib/analytics";
import {
  FrequencyType,
  ScheduleConfig,
  getActiveDate,
  getIsoWeekKey,
  getPeriodKey,
  isFlexibleQuest,
  isQuestDueOnDate,
} from "@/lib/quest-dates";
import {
  findFocusMinutesByQuestSince,
  findRecentFocusSessions,
} from "@/repositories/focus.repository";
import { findPreservedGrowthLogs } from "@/repositories/growth.repository";
import {
  findActiveQuests,
  findAllQuests,
  findPreservedQuestLogs,
  findQuestLogsByPeriods,
  findQuestLogsInDateRange,
} from "@/repositories/quest.repository";
import {
  findDailySummary,
  findSummariesInRange,
} from "@/repositories/summary.repository";
import { findUserProfile } from "@/repositories/user.repository";
import {
  getGrowthMetricsWithStats,
  type GrowthMetricDTO,
} from "./growth.service";

export interface QuestDTO {
  id: string;
  title: string;
  description: string | null;
  category: QuestCategory;
  frequencyType: FrequencyType;
  scheduleConfig: ScheduleConfig;
  isArchived: boolean;
  sortOrder: number;
  periodKey: string;
  isDueToday: boolean;
  isFlexible: boolean;
  completed: boolean;
  logCount?: number;
  focusCount?: number;
  linkedMetricsCount?: number;
}

export interface DashboardGrowthMetricDTO extends GrowthMetricDTO {
  linkedRoutine: {
    questId: string;
    title: string;
    rate7d: number | null;
    rate30d: number | null;
  } | null;
}

export interface SummaryAnalyticsDTO {
  activeDate: string;
  currentStreak: number;
  longestStreak: number;
  productiveDays: number;
  totalFocusYear: number;
  thisWeek: PeriodRateSummary;
  lastWeek: PeriodRateSummary;
  thisMonth: PeriodRateSummary;
  dailySeries30d: DailyCompletionPoint[];
  disciplineStats: {
    thisWeek: PeriodRateSummary;
    lastWeek: PeriodRateSummary;
    thisMonth: PeriodRateSummary;
    dailySeries30d: DailyCompletionPoint[];
  };
  heatmapYear: DailyCompletionPoint[];
  questBreakdown7d: QuestConsistencyItem[];
  questBreakdown30d: QuestConsistencyItem[];
  growthMetrics: DashboardGrowthMetricDTO[];
  flexibleStatus: {
    weekly: { id: string; title: string; completed: boolean }[];
    monthly: { id: string; title: string; completed: boolean }[];
    yearly: { id: string; title: string; completed: boolean }[];
  };
  recentFocusSessions: {
    id: string;
    label: string | null;
    questTitle: string | null;
    durationMin: number;
    completedAt: string | null;
  }[];
}

function toQuestDTO(
  q: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    frequencyType: string;
    scheduleConfig: unknown;
    isArchived: boolean;
    sortOrder: number;
  },
  activeDate: string,
  logSet?: Set<string>
): QuestDTO {
  const freq = q.frequencyType as FrequencyType;
  const cfg = q.scheduleConfig as ScheduleConfig;
  const periodKey = getPeriodKey(freq, cfg, activeDate);
  return {
    id: q.id,
    title: q.title,
    description: q.description,
    category: (q.category === "BASELINE" ? "BASELINE" : "DISCIPLINE") as QuestCategory,
    frequencyType: freq,
    scheduleConfig: cfg,
    isArchived: q.isArchived,
    sortOrder: q.sortOrder,
    periodKey,
    isDueToday: isQuestDueOnDate(freq, cfg, activeDate),
    isFlexible: isFlexibleQuest(freq, cfg),
    completed: logSet ? logSet.has(`${q.id}:${periodKey}`) : false,
  };
}

export async function getQuestBoardData(userId: string, activeDate: string) {
  const [user, quests, logs, summary, growthMetrics] = await Promise.all([
    findUserProfile(userId),
    findActiveQuests(userId),
    findQuestLogsByPeriods(userId, [
      activeDate,
      getIsoWeekKey(activeDate),
      activeDate.slice(0, 7),
      activeDate.slice(0, 4),
    ]),
    findDailySummary(userId, activeDate),
    getGrowthMetricsWithStats(userId, activeDate, { lookbackDays: 30 }),
  ]);

  const logSet = new Set(logs.map((l) => `${l.questId}:${l.periodKey}`));
  const questDTOs = quests.map((q) => toQuestDTO(q, activeDate, logSet));
  const dueToday = questDTOs.filter((q) => q.isDueToday);
  const completedToday = dueToday.filter((q) => q.completed).length;

  return {
    user,
    activeDate,
    quests: questDTOs,
    growthMetrics,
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
): Promise<{
  activeDate: string;
  quests: QuestDTO[];
  growthMetrics: GrowthMetricDTO[];
  preservedQuestLogs: {
    id: string;
    questTitle: string;
    periodKey: string;
  }[];
  preservedGrowthLogs: {
    id: string;
    metricTitle: string;
    metricUnit: string;
    activeDate: string;
    value: number;
    note: string | null;
  }[];
}> {
  const [quests, growthMetrics, preservedQuestRows, preservedGrowthRows] =
    await Promise.all([
      findAllQuests(userId),
      getGrowthMetricsWithStats(userId, activeDate, {
        includeArchived: true,
        lookbackDays: 90,
      }),
      findPreservedQuestLogs(userId, 50),
      findPreservedGrowthLogs(userId, 50),
    ]);

  return {
    activeDate,
    quests: quests.map((q) => ({
      ...toQuestDTO(q, activeDate),
      logCount: q._count.logs,
      focusCount: q._count.focusSessions,
      linkedMetricsCount: q._count.growthMetrics,
    })),
    growthMetrics,
    preservedQuestLogs: preservedQuestRows.map((l) => ({
      id: l.id,
      questTitle: l.questTitleSnapshot ?? "Deleted quest",
      periodKey: l.periodKey,
    })),
    preservedGrowthLogs: preservedGrowthRows.map((l) => ({
      id: l.id,
      metricTitle: l.metricTitleSnapshot ?? "Deleted metric",
      metricUnit: l.metricUnitSnapshot ?? "",
      activeDate: l.activeDate,
      value: l.value,
      note: l.note,
    })),
  };
}

export async function getSummaryAnalyticsData(
  userId: string,
  activeDate: string
): Promise<SummaryAnalyticsDTO> {
  const today = parseISO(activeDate);
  const yearStart = format(subDays(today, 364), "yyyy-MM-dd");
  const thirtyStartDate = subDays(today, 29);
  const thirtyStart = format(thirtyStartDate, "yyyy-MM-dd");
  const sevenStart = format(subDays(today, 6), "yyyy-MM-dd");
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
  const prevWeekStart = subWeeks(weekStart, 1);
  const prevWeekEnd = subDays(weekStart, 1);
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const earliestRangeDate = format(
    prevWeekStart < thirtyStartDate ? prevWeekStart : thirtyStartDate,
    "yyyy-MM-dd"
  );

  const weekKey = getIsoWeekKey(activeDate);
  const monthKey = activeDate.slice(0, 7);
  const yearKey = activeDate.slice(0, 4);

  const [
    user,
    summaries,
    quests,
    periodLogs,
    rangeLogs,
    focusByQuestRows,
    recentSessions,
    growthMetrics,
  ] = await Promise.all([
    findUserProfile(userId),
    findSummariesInRange(userId, yearStart, activeDate),
    findActiveQuests(userId),
    findQuestLogsByPeriods(userId, [weekKey, monthKey, yearKey]),
    findQuestLogsInDateRange(userId, earliestRangeDate, activeDate),
    findFocusMinutesByQuestSince(userId, thirtyStartDate),
    findRecentFocusSessions(userId, 8),
    getGrowthMetricsWithStats(userId, activeDate, { lookbackDays: 90 }),
  ]);

  const summaryMap = new Map(summaries.map((s) => [s.activeDate, s]));
  const rangeLogSet = new Set(
    rangeLogs.map((l) => `${l.questId}:${l.periodKey}`)
  );
  const periodLogSet = new Set(
    periodLogs.map((l) => `${l.questId}:${l.periodKey}`)
  );

  const questSchedules = quests.map((q) => ({
    id: q.id,
    title: q.title,
    category: (q.category === "BASELINE" ? "BASELINE" : "DISCIPLINE") as QuestCategory,
    frequencyType: q.frequencyType as FrequencyType,
    scheduleConfig: q.scheduleConfig as unknown as ScheduleConfig,
    createdDate: getActiveDate(q.createdAt, user.timezone, user.dailyResetHour),
  }));
  const disciplineSchedules = questSchedules.filter(
    (q) => q.category === "DISCIPLINE"
  );

  const buildDailyPoint = (
    dateStr: string,
    subset: typeof questSchedules,
    useLiveScheduleWhenMissing: boolean
  ): DailyCompletionPoint => {
    const s = summaryMap.get(dateStr);
    const isRestDay = s?.isRestDay ?? false;
    const focusMinutes = s?.focusMinutes ?? 0;

    if (subset === questSchedules && s) {
      return computeDailyCompletionPoint({
        date: dateStr,
        dueCount: s.dueCount,
        completedCount: s.completedCount,
        isRestDay,
        isDailyClear: s.isDailyClear,
        focusMinutes,
      });
    }

    if (useLiveScheduleWhenMissing || subset !== questSchedules) {
      const live = countScheduledQuestsOnDate(subset, dateStr, rangeLogSet);
      return computeDailyCompletionPoint({
        date: dateStr,
        dueCount: live.dueCount,
        completedCount: live.completedCount,
        isRestDay,
        focusMinutes,
      });
    }

    return computeDailyCompletionPoint({
      date: dateStr,
      dueCount: 0,
      completedCount: 0,
      isRestDay,
      focusMinutes,
    });
  };

  const makeRangePoints = (
    start: Date,
    end: Date,
    subset: typeof questSchedules
  ) =>
    eachDayOfInterval({ start, end }).map((d) =>
      buildDailyPoint(format(d, "yyyy-MM-dd"), subset, true)
    );

  const thisWeek = summarizePeriodRates(
    makeRangePoints(weekStart, today < weekEnd ? today : weekEnd, questSchedules)
  );
  const lastWeek = summarizePeriodRates(
    makeRangePoints(prevWeekStart, prevWeekEnd, questSchedules)
  );
  const thisMonth = summarizePeriodRates(
    makeRangePoints(
      monthStart,
      today < monthEnd ? today : monthEnd,
      questSchedules
    )
  );
  const dailySeries30d = makeRangePoints(thirtyStartDate, today, questSchedules);

  const disciplineStats = {
    thisWeek: summarizePeriodRates(
      makeRangePoints(
        weekStart,
        today < weekEnd ? today : weekEnd,
        disciplineSchedules
      )
    ),
    lastWeek: summarizePeriodRates(
      makeRangePoints(prevWeekStart, prevWeekEnd, disciplineSchedules)
    ),
    thisMonth: summarizePeriodRates(
      makeRangePoints(
        monthStart,
        today < monthEnd ? today : monthEnd,
        disciplineSchedules
      )
    ),
    dailySeries30d: makeRangePoints(thirtyStartDate, today, disciplineSchedules),
  };

  const heatmapYear = eachDayOfInterval({
    start: subDays(today, 364),
    end: today,
  }).map((d) => {
    const dateStr = format(d, "yyyy-MM-dd");
    const isRecent = dateStr >= earliestRangeDate;
    return buildDailyPoint(dateStr, questSchedules, isRecent);
  });

  // Focus minutes per quest (7d & 30d)
  const focus7d = new Map<string, number>();
  const focus30d = new Map<string, number>();
  for (const row of focusByQuestRows) {
    if (!row.questId) continue;
    const mins = Math.max(1, Math.round(row.durationSec / 60));
    const completedDay = row.completedAt
      ? getActiveDate(row.completedAt, user.timezone, user.dailyResetHour)
      : "";
    if (completedDay >= thirtyStart && completedDay <= activeDate) {
      focus30d.set(row.questId, (focus30d.get(row.questId) ?? 0) + mins);
    }
    if (completedDay >= sevenStart && completedDay <= activeDate) {
      focus7d.set(row.questId, (focus7d.get(row.questId) ?? 0) + mins);
    }
  }

  const dates30d = dailySeries30d.map((d) => d.date);
  const dates7d = dates30d.slice(-7);
  const restDates = new Set(
    summaries.filter((s) => s.isRestDay).map((s) => s.activeDate)
  );

  const questBreakdown7d = computeQuestConsistency({
    quests: questSchedules,
    dates: dates7d,
    restDates,
    logSet: rangeLogSet,
    focusByQuest: focus7d,
  });
  const questBreakdown30d = computeQuestConsistency({
    quests: questSchedules,
    dates: dates30d,
    restDates,
    logSet: rangeLogSet,
    focusByQuest: focus30d,
  });

  const breakdown7Map = new Map(questBreakdown7d.map((q) => [q.id, q.rate]));
  const breakdown30Map = new Map(questBreakdown30d.map((q) => [q.id, q.rate]));

  const dashboardGrowthMetrics: DashboardGrowthMetricDTO[] = growthMetrics.map(
    (m) => ({
      ...m,
      linkedRoutine:
        m.linkedQuestId && m.linkedQuestTitle
          ? {
              questId: m.linkedQuestId,
              title: m.linkedQuestTitle,
              rate7d: breakdown7Map.get(m.linkedQuestId) ?? null,
              rate30d: breakdown30Map.get(m.linkedQuestId) ?? null,
            }
          : null,
    })
  );

  const productiveDays = summaries.filter(
    (s) => s.isDailyClear || s.completedCount > 0
  ).length;
  const totalFocusYear = summaries.reduce((acc, s) => acc + s.focusMinutes, 0);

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
        completed: periodLogSet.has(`${q.id}:${key}`),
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
    dailySeries30d,
    disciplineStats,
    heatmapYear,
    questBreakdown7d,
    questBreakdown30d,
    growthMetrics: dashboardGrowthMetrics,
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

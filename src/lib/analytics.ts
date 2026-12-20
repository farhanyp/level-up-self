import {
  FrequencyType,
  ScheduleConfig,
  getIsoWeekKey,
  getPreviousDate,
  isFlexibleQuest,
  isQuestDueOnDate,
} from "./quest-dates";

export type QuestCategory = "BASELINE" | "DISCIPLINE";
export type GrowthDirection = "UP" | "DOWN";
export type DailyStatus = "REST" | "NO_QUESTS" | "COMPLETE" | "PARTIAL" | "MISSED";
export type GrowthTrendStatus =
  | "IMPROVING"
  | "PLATEAU"
  | "REGRESSING"
  | "INSUFFICIENT";

export interface DailyCompletionPoint {
  date: string;
  dueCount: number;
  completedCount: number;
  missedCount: number;
  rate: number | null;
  status: DailyStatus;
  isDailyClear: boolean;
  isRestDay: boolean;
  focusMinutes: number;
}

export interface PeriodRateSummary {
  due: number;
  completed: number;
  missed: number;
  focusMin: number;
  aggregateRate: number | null;
  avgDailyRate: number | null;
  activeDays: number;
  restDays: number;
  clearDays: number;
}

export interface QuestConsistencyItem {
  id: string;
  title: string;
  category: QuestCategory;
  dueDays: number;
  completedDays: number;
  missedDays: number;
  rate: number | null;
  focusMinutes: number;
}

export interface GrowthMetricStats {
  latestValue: number | null;
  latestDate: string | null;
  baselineValue: number | null;
  delta: number | null;
  isImproving: boolean | null;
  progressPct: number | null;
  trendStatus: GrowthTrendStatus;
  stepCount: number;
}

export function computeDailyCompletionPoint(input: {
  date: string;
  dueCount: number;
  completedCount: number;
  isRestDay: boolean;
  isDailyClear?: boolean;
  focusMinutes?: number;
}): DailyCompletionPoint {
  const due = Math.max(0, Math.round(input.dueCount));
  const completed = Math.max(0, Math.min(due || Math.round(input.completedCount), Math.round(input.completedCount)));
  const missed = Math.max(0, due - completed);
  const rate = due > 0 ? Math.round((completed / due) * 100) : null;
  const isDailyClear = input.isDailyClear ?? (due > 0 && completed >= due);

  let status: DailyStatus;
  if (input.isRestDay) {
    status = "REST";
  } else if (due === 0) {
    status = "NO_QUESTS";
  } else if (completed >= due) {
    status = "COMPLETE";
  } else if (completed > 0) {
    status = "PARTIAL";
  } else {
    status = "MISSED";
  }

  return {
    date: input.date,
    dueCount: due,
    completedCount: completed,
    missedCount: missed,
    rate,
    status,
    isDailyClear,
    isRestDay: input.isRestDay,
    focusMinutes: Math.max(0, Math.round(input.focusMinutes ?? 0)),
  };
}

/**
 * Summarizes a range of daily completion points using both:
 * - `avgDailyRate`: equal weight per scheduled non-rest day (5/10 and 10/20 both count as 50%)
 * - `aggregateRate`: total completed / total due across the period
 */
export function summarizePeriodRates(
  points: DailyCompletionPoint[]
): PeriodRateSummary {
  let due = 0;
  let completed = 0;
  let focusMin = 0;
  let rateSum = 0;
  let activeDays = 0;
  let restDays = 0;
  let clearDays = 0;

  for (const p of points) {
    focusMin += p.focusMinutes;
    if (p.isRestDay) {
      restDays += 1;
      continue;
    }
    if (p.dueCount === 0 || p.rate === null) {
      continue;
    }
    due += p.dueCount;
    completed += p.completedCount;
    rateSum += p.rate;
    activeDays += 1;
    if (p.isDailyClear) clearDays += 1;
  }

  const missed = Math.max(0, due - completed);
  return {
    due,
    completed,
    missed,
    focusMin,
    aggregateRate: due > 0 ? Math.round((completed / due) * 100) : null,
    avgDailyRate: activeDays > 0 ? Math.round(rateSum / activeDays) : null,
    activeDays,
    restDays,
    clearDays,
  };
}

/**
 * Computes current streak (ending on activeDate or yesterday if today isn't cleared)
 * and longest streak across sorted/unsorted summary history.
 */
export function computeStreaks(
  summaries: { activeDate: string; isDailyClear: boolean; isRestDay: boolean }[],
  activeDate: string
): { currentStreak: number; longestStreak: number } {
  const qualifiedDates = new Set(
    summaries
      .filter((s) => s.isDailyClear || s.isRestDay)
      .map((s) => s.activeDate)
  );

  let cursor = qualifiedDates.has(activeDate)
    ? activeDate
    : getPreviousDate(activeDate);
  let currentStreak = 0;
  while (qualifiedDates.has(cursor)) {
    currentStreak += 1;
    cursor = getPreviousDate(cursor);
  }

  const sorted = [...qualifiedDates].sort();
  let longestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    if (prev && getPreviousDate(d) === prev) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  return { currentStreak, longestStreak };
}

/**
 * Computes per-quest consistency across a list of YYYY-MM-DD dates, excluding
 * rest days and dates prior to the quest's creation date. Sorted weakest first.
 */
export function computeQuestConsistency(params: {
  quests: {
    id: string;
    title: string;
    category: QuestCategory;
    frequencyType: FrequencyType;
    scheduleConfig: ScheduleConfig;
    createdDate: string;
  }[];
  dates: string[];
  restDates: Set<string>;
  logSet: Set<string>;
  focusByQuest: Map<string, number>;
}): QuestConsistencyItem[] {
  const { quests, dates, restDates, logSet, focusByQuest } = params;

  const items: QuestConsistencyItem[] = quests
    .filter((q) => !isFlexibleQuest(q.frequencyType, q.scheduleConfig))
    .map((q) => {
      let dueDays = 0;
      let completedDays = 0;
      for (const date of dates) {
        if (restDates.has(date)) continue;
        if (date < q.createdDate) continue;
        if (!isQuestDueOnDate(q.frequencyType, q.scheduleConfig, date)) continue;
        dueDays += 1;
        if (logSet.has(`${q.id}:${date}`)) completedDays += 1;
      }
      const missedDays = Math.max(0, dueDays - completedDays);
      return {
        id: q.id,
        title: q.title,
        category: q.category,
        dueDays,
        completedDays,
        missedDays,
        rate: dueDays > 0 ? Math.round((completedDays / dueDays) * 100) : null,
        focusMinutes: focusByQuest.get(q.id) ?? 0,
      };
    });

  return items.sort((a, b) => {
    if (a.rate === null && b.rate === null) return a.title.localeCompare(b.title);
    if (a.rate === null) return 1;
    if (b.rate === null) return -1;
    if (a.rate !== b.rate) return a.rate - b.rate;
    return b.dueDays - a.dueDays;
  });
}

/**
 * Evaluates a subset of quests on a single date, returning due/completed counts
 * so Dashboard category filters (e.g. DISCIPLINE only) match live schedules.
 */
export function countScheduledQuestsOnDate(
  quests: {
    id: string;
    frequencyType: FrequencyType;
    scheduleConfig: ScheduleConfig;
    createdDate: string;
  }[],
  date: string,
  logSet: Set<string>
): { dueCount: number; completedCount: number } {
  let dueCount = 0;
  let completedCount = 0;
  for (const q of quests) {
    if (date < q.createdDate) continue;
    if (!isQuestDueOnDate(q.frequencyType, q.scheduleConfig, date)) continue;
    dueCount += 1;
    const key = q.frequencyType === "WEEKLY" &&
      (q.scheduleConfig as { mode?: string }).mode === "FLEXIBLE"
      ? getIsoWeekKey(date)
      : date;
    if (logSet.has(`${q.id}:${key}`)) completedCount += 1;
  }
  return { dueCount, completedCount };
}

/**
 * Computes trend, delta, progress-to-target, and upward/downward step count
 * for a GrowthMetric given chronologically ordered (or unsorted) logs.
 */
export function computeGrowthStats(
  metric: {
    direction: GrowthDirection;
    startValue: number | null;
    targetValue: number | null;
  },
  logs: { activeDate: string; value: number }[]
): GrowthMetricStats {
  const sorted = [...logs].sort((a, b) =>
    a.activeDate.localeCompare(b.activeDate)
  );

  if (sorted.length === 0) {
    return {
      latestValue: null,
      latestDate: null,
      baselineValue: metric.startValue,
      delta: null,
      isImproving: null,
      progressPct: null,
      trendStatus: "INSUFFICIENT",
      stepCount: 0,
    };
  }

  const latest = sorted[sorted.length - 1];
  const baseline = metric.startValue ?? sorted[0].value;
  const delta = Number((latest.value - baseline).toFixed(4));
  const improvedDir = metric.direction === "UP" ? 1 : -1;

  let stepCount = 0;
  for (let i = 1; i < sorted.length; i++) {
    const diff = sorted[i].value - sorted[i - 1].value;
    if (diff * improvedDir > 0) stepCount += 1;
  }

  let progressPct: number | null = null;
  const targetSpan =
    metric.targetValue !== null
      ? Number((metric.targetValue - baseline).toFixed(4))
      : 0;
  if (metric.targetValue !== null && targetSpan !== 0) {
    const raw = (delta / targetSpan) * 100;
    progressPct = Math.max(0, Math.min(100, Math.round(raw)));
  }

  const hasComparison = sorted.length >= 2 || metric.startValue !== null;
  if (!hasComparison) {
    return {
      latestValue: latest.value,
      latestDate: latest.activeDate,
      baselineValue: baseline,
      delta: 0,
      isImproving: null,
      progressPct,
      trendStatus: "INSUFFICIENT",
      stepCount,
    };
  }

  const epsilon = 1e-6;
  let trendStatus: GrowthTrendStatus;
  let isImproving: boolean | null;
  if (Math.abs(delta) <= epsilon) {
    trendStatus = "PLATEAU";
    isImproving = null;
  } else if (delta * improvedDir > 0) {
    trendStatus = "IMPROVING";
    isImproving = true;
  } else {
    trendStatus = "REGRESSING";
    isImproving = false;
  }

  return {
    latestValue: latest.value,
    latestDate: latest.activeDate,
    baselineValue: baseline,
    delta,
    isImproving,
    progressPct,
    trendStatus,
    stepCount,
  };
}

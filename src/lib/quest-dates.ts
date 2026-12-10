import { TZDate } from "@date-fns/tz";
import {
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  getDaysInMonth,
  getISODay,
  getISOWeek,
  getISOWeekYear,
  parseISO,
  subDays,
} from "date-fns";

export type FrequencyType =
  | "DAILY"
  | "EVERY_N_DAYS"
  | "WEEKLY"
  | "MONTHLY"
  | "YEARLY";

export type DailyScheduleConfig = Record<string, never>;

export interface EveryNDaysScheduleConfig {
  intervalDays: number;
  anchorDate: string; // YYYY-MM-DD
}

export type WeeklyScheduleConfig =
  | { mode: "SPECIFIC_DAYS"; daysOfWeek: number[] } // 1 (Mon) .. 7 (Sun)
  | { mode: "FLEXIBLE" };

export type MonthlyScheduleConfig =
  | { mode: "SPECIFIC_DATE"; dayOfMonth: number } // 1..31
  | { mode: "FLEXIBLE" };

export type YearlyScheduleConfig =
  | { mode: "SPECIFIC_DATE"; month: number; day: number } // month 1..12, day 1..31
  | { mode: "FLEXIBLE" };

export type ScheduleConfig =
  | DailyScheduleConfig
  | EveryNDaysScheduleConfig
  | WeeklyScheduleConfig
  | MonthlyScheduleConfig
  | YearlyScheduleConfig;

/**
 * Computes the user's active logical date (YYYY-MM-DD) taking timezone and
 * dailyResetHour (0-23) into account. Hours before dailyResetHour belong to
 * the previous calendar day.
 */
export function getActiveDate(
  now: Date,
  timezone = "Asia/Jakarta",
  dailyResetHour = 4
): string {
  const tzNow = new TZDate(now, timezone);
  const effective =
    tzNow.getHours() < dailyResetHour ? subDays(tzNow, 1) : tzNow;
  return format(effective, "yyyy-MM-dd");
}

/**
 * Returns ISO week key in YYYY-Www format for a given YYYY-MM-DD date.
 */
export function getIsoWeekKey(activeDate: string): string {
  const date = parseISO(activeDate);
  const year = getISOWeekYear(date);
  const week = String(getISOWeek(date)).padStart(2, "0");
  return `${year}-W${week}`;
}

/**
 * Resolves the unique periodKey used in quest_logs for any quest frequency.
 */
export function getPeriodKey(
  frequencyType: FrequencyType,
  scheduleConfig: ScheduleConfig,
  activeDate: string
): string {
  if (frequencyType === "WEEKLY") {
    const cfg = scheduleConfig as WeeklyScheduleConfig;
    if (cfg.mode === "FLEXIBLE") {
      return getIsoWeekKey(activeDate);
    }
  }

  if (frequencyType === "MONTHLY") {
    const cfg = scheduleConfig as MonthlyScheduleConfig;
    if (cfg.mode === "FLEXIBLE") {
      return activeDate.slice(0, 7); // YYYY-MM
    }
  }

  if (frequencyType === "YEARLY") {
    const cfg = scheduleConfig as YearlyScheduleConfig;
    if (cfg.mode === "FLEXIBLE") {
      return activeDate.slice(0, 4); // YYYY
    }
  }

  return activeDate;
}

/**
 * Returns true if the quest is specifically scheduled/due on activeDate
 * (counts toward Daily Clear & Daily Streak).
 * Flexible Weekly/Monthly/Yearly quests return false here because they are
 * tracked within their respective period summaries.
 */
export function isQuestDueOnDate(
  frequencyType: FrequencyType,
  scheduleConfig: ScheduleConfig,
  activeDate: string
): boolean {
  const target = parseISO(activeDate);

  switch (frequencyType) {
    case "DAILY":
      return true;

    case "EVERY_N_DAYS": {
      const cfg = scheduleConfig as EveryNDaysScheduleConfig;
      if (!cfg.anchorDate || !cfg.intervalDays || cfg.intervalDays < 1) {
        return false;
      }
      const anchor = parseISO(cfg.anchorDate);
      const diff = differenceInCalendarDays(target, anchor);
      return diff >= 0 && diff % cfg.intervalDays === 0;
    }

    case "WEEKLY": {
      const cfg = scheduleConfig as WeeklyScheduleConfig;
      if (cfg.mode !== "SPECIFIC_DAYS") return false;
      const isoDay = getISODay(target);
      return Array.isArray(cfg.daysOfWeek) && cfg.daysOfWeek.includes(isoDay);
    }

    case "MONTHLY": {
      const cfg = scheduleConfig as MonthlyScheduleConfig;
      if (cfg.mode !== "SPECIFIC_DATE") return false;
      const maxDay = getDaysInMonth(target);
      const effectiveDay = Math.min(cfg.dayOfMonth, maxDay);
      return target.getDate() === effectiveDay;
    }

    case "YEARLY": {
      const cfg = scheduleConfig as YearlyScheduleConfig;
      if (cfg.mode !== "SPECIFIC_DATE") return false;
      const month = target.getMonth() + 1;
      if (month !== cfg.month) return false;
      const maxDay = getDaysInMonth(target);
      const effectiveDay = Math.min(cfg.day, maxDay);
      return target.getDate() === effectiveDay;
    }

    default:
      return false;
  }
}

/**
 * Returns true if the quest is a flexible (once-per-period) quest.
 */
export function isFlexibleQuest(
  frequencyType: FrequencyType,
  scheduleConfig: ScheduleConfig
): boolean {
  if (
    frequencyType === "WEEKLY" ||
    frequencyType === "MONTHLY" ||
    frequencyType === "YEARLY"
  ) {
    return (scheduleConfig as { mode?: string }).mode === "FLEXIBLE";
  }
  return false;
}

/**
 * Returns the previous YYYY-MM-DD calendar date.
 */
export function getPreviousDate(activeDate: string): string {
  return format(subDays(parseISO(activeDate), 1), "yyyy-MM-dd");
}

/**
 * Returns all YYYY-MM-DD dates in [startDate, endDate] (capped at 31 days)
 * on which the quest is specifically due.
 */
export function getDueDatesInRange(
  frequencyType: FrequencyType,
  scheduleConfig: ScheduleConfig,
  startDate: string,
  endDate: string
): string[] {
  if (!startDate || !endDate || startDate > endDate) return [];
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];
  const spanDays = differenceInCalendarDays(end, start) + 1;
  if (spanDays < 1 || spanDays > 31) return [];

  return eachDayOfInterval({ start, end })
    .map((d) => format(d, "yyyy-MM-dd"))
    .filter((d) => isQuestDueOnDate(frequencyType, scheduleConfig, d));
}

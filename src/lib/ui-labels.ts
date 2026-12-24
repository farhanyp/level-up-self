import { parseISO } from "date-fns";
import type { FrequencyType, ScheduleConfig } from "./quest-dates";

const monthYearFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  year: "numeric",
});

/**
 * Indonesian frequency badge label for UI display.
 */
export function formatFrequencyId(
  frequencyType: FrequencyType,
  scheduleConfig: ScheduleConfig
): string {
  const flexible =
    (scheduleConfig as { mode?: string }).mode === "FLEXIBLE";

  switch (frequencyType) {
    case "DAILY":
      return "Harian";
    case "EVERY_N_DAYS": {
      const n = (scheduleConfig as { intervalDays?: number }).intervalDays ?? 1;
      return `Tiap ${n} hari`;
    }
    case "WEEKLY":
      return flexible ? "Mingguan · Fleksibel" : "Mingguan";
    case "MONTHLY":
      return flexible ? "Bulanan · Fleksibel" : "Bulanan";
    case "YEARLY":
      return flexible ? "Tahunan · Fleksibel" : "Tahunan";
  }
}

/**
 * Indonesian focus duration formatter for UI display (e.g. "45 mnt", "1 jam 35 mnt").
 */
export function formatFocusMinutesId(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe} mnt`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m === 0 ? `${h} jam` : `${h} jam ${m} mnt`;
}

/**
 * Formats a `YYYY-MM` month key into Indonesian short month-year (e.g. "Des 2026").
 */
export function formatMonthYearId(monthKey: string): string {
  const parsed = parseISO(`${monthKey}-01`);
  if (Number.isNaN(parsed.getTime())) return monthKey;
  return monthYearFormatter.format(parsed);
}

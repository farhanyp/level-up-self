import type { FrequencyType, ScheduleConfig } from "./quest-dates";

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatFocusMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe}m`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatFrequencyLabel(
  frequencyType: FrequencyType,
  scheduleConfig: ScheduleConfig
): string {
  switch (frequencyType) {
    case "DAILY":
      return "Daily";
    case "EVERY_N_DAYS": {
      const n = (scheduleConfig as { intervalDays?: number }).intervalDays ?? 1;
      return `Every ${n}d`;
    }
    case "WEEKLY":
      return (scheduleConfig as { mode?: string }).mode === "FLEXIBLE"
        ? "Weekly · Flexible"
        : "Weekly";
    case "MONTHLY":
      return (scheduleConfig as { mode?: string }).mode === "FLEXIBLE"
        ? "Monthly · Flexible"
        : "Monthly";
    case "YEARLY":
      return (scheduleConfig as { mode?: string }).mode === "FLEXIBLE"
        ? "Yearly · Flexible"
        : "Yearly";
  }
}

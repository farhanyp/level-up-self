import type { FrequencyType, ScheduleConfig } from "./quest-dates";

/**
 * Computes remaining whole seconds until `endsAt`, compensating for client-server
 * clock skew via `clockOffsetMs` (`serverNowMs - clientNowMs`).
 */
export function getRemainingSeconds(
  endsAt: string | Date,
  clockOffsetMs = 0,
  nowMs = Date.now()
): number {
  const endsAtMs =
    endsAt instanceof Date ? endsAt.getTime() : new Date(endsAt).getTime();
  if (!Number.isFinite(endsAtMs)) return 0;
  return Math.max(0, Math.ceil((endsAtMs - (nowMs + clockOffsetMs)) / 1000));
}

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

export function formatMetricNumber(value: number): string {
  const rounded = Number(value.toFixed(2));
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function formatMetricValue(value: number, unit: string): string {
  const cleanUnit = unit.trim();
  const upper = cleanUnit.toUpperCase();
  if (upper === "RP" || upper === "IDR") {
    return formatRupiah(value);
  }
  return cleanUnit
    ? `${formatMetricNumber(value)} ${cleanUnit}`
    : formatMetricNumber(value);
}

export function formatSignedDelta(delta: number, unit: string): string {
  const cleanUnit = unit.trim();
  const upper = cleanUnit.toUpperCase();
  if (upper === "RP" || upper === "IDR") {
    return formatSignedRupiah(delta);
  }
  const rounded = Number(delta.toFixed(2));
  const prefix = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  const formatted = formatMetricNumber(Math.abs(rounded));
  return cleanUnit ? `${prefix}${formatted} ${cleanUnit}` : `${prefix}${formatted}`;
}

/* -------------------------------------------------------------------------- */
/*  String-to-Number & Rupiah (IDR) Reusable Helpers                          */
/* -------------------------------------------------------------------------- */

const idrNumberFormat = new Intl.NumberFormat("id-ID");

/**
 * Strips all non-digit characters from a string (safe for numeric/IDR inputs).
 */
export function sanitizeDigits(raw: string): string {
  return raw.replace(/[^\d]/g, "");
}

/**
 * Alias of sanitizeDigits for general non-negative integer text inputs.
 */
export function sanitizeIntInput(raw: string): string {
  return sanitizeDigits(raw);
}

/**
 * Normalizes decimal string input (allows optional leading `-` and single `.`).
 */
export function sanitizeDecimalInput(raw: string): string {
  const normalized = raw.replace(",", ".").replace(/[^\d.-]/g, "");
  let result = "";
  let hasDot = false;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === "-") {
      if (i === 0) result += ch;
    } else if (ch === ".") {
      if (!hasDot) {
        hasDot = true;
        result += ch;
      }
    } else {
      result += ch;
    }
  }
  return result;
}

/**
 * Parses a string (or number) into a finite integer, returning null if empty/invalid.
 */
export function parseStringToInt(raw: string | number): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? Math.trunc(raw) : null;
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const cleaned = trimmed.replace(/[.\s]/g, "");
  if (!/^-?\d+$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isSafeInteger(num) ? num : null;
}

/**
 * Parses a string (or number) into a finite decimal number, returning null if empty/invalid.
 */
export function parseStringToDecimal(raw: string | number): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : null;
  }
  const trimmed = raw.trim().replace(",", ".");
  if (!trimmed || trimmed === "-" || trimmed === "." || trimmed === "-.") {
    return null;
  }
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

/**
 * Parses a formatted or raw Rupiah string (e.g. "Rp 1.250.000", "500.000") into an integer number.
 * Returns 0 when empty.
 */
export function parseRupiahToNumber(raw: string | number): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? Math.round(raw) : 0;
  }
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const isNegative = trimmed.startsWith("-") || trimmed.startsWith("−");
  const digits = sanitizeDigits(trimmed);
  if (!digits) return 0;
  const value = Number(digits);
  if (!Number.isSafeInteger(value)) return 0;
  return isNegative && value > 0 ? -value : value;
}

/**
 * Formats a raw string or number into Indonesian thousand-separated digits for live inputs
 * (e.g. "1250000" -> "1.250.000", "" -> "").
 */
export function formatRupiahInput(raw: string | number): string {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return "";
    return idrNumberFormat.format(Math.max(0, Math.round(raw)));
  }
  const digits = sanitizeDigits(raw);
  if (!digits) return "";
  return idrNumberFormat.format(Number(digits));
}

/**
 * Formats a number or numeric string as Indonesian Rupiah (e.g. "Rp 1.250.000").
 */
export function formatRupiah(amount: number | string): string {
  const numeric =
    typeof amount === "string" ? parseRupiahToNumber(amount) : amount;
  const rounded = Math.round(numeric);
  const absFormatted = idrNumberFormat.format(Math.abs(rounded));
  return rounded < 0 ? `−Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

/**
 * Formats a signed cashflow amount as Indonesian Rupiah (e.g. "+Rp 500.000", "−Rp 75.000", "Rp 0").
 */
export function formatSignedRupiah(amount: number | string): string {
  const numeric =
    typeof amount === "string" ? parseRupiahToNumber(amount) : amount;
  const rounded = Math.round(numeric);
  if (rounded === 0) return "Rp 0";
  const prefix = rounded > 0 ? "+" : "−";
  return `${prefix}Rp ${idrNumberFormat.format(Math.abs(rounded))}`;
}

/**
 * Formats a Rupiah amount compactly for chart axis ticks (e.g. "1,5 jt", "450 rb").
 */
export function formatCompactRupiah(amount: number | string): string {
  const numeric =
    typeof amount === "string" ? parseRupiahToNumber(amount) : amount;
  const abs = Math.abs(Math.round(numeric));
  const sign = numeric < 0 ? "−" : "";
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000)
      .toFixed(1)
      .replace(/\.0$/, "")
      .replace(".", ",");
    return `${sign}${val} M`;
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000)
      .toFixed(1)
      .replace(/\.0$/, "")
      .replace(".", ",");
    return `${sign}${val} jt`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}${val} rb`;
  }
  return `${sign}${abs}`;
}

export const formatIdr = formatRupiah;
export const formatSignedIdr = formatSignedRupiah;
export const formatCompactIdr = formatCompactRupiah;

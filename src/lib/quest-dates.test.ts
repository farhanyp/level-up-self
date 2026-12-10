import { describe, expect, it } from "vitest";
import {
  getActiveDate,
  getDueDatesInRange,
  getPeriodKey,
  isQuestDueOnDate,
} from "./quest-dates";

describe("getActiveDate", () => {
  it("keeps previous day when local hour is before dailyResetHour", () => {
    // 2026-11-29 02:30 WIB (UTC+7) -> 2026-11-28T19:30:00Z
    const now = new Date("2026-11-28T19:30:00.000Z");
    expect(getActiveDate(now, "Asia/Jakarta", 4)).toBe("2026-11-28");
  });

  it("advances to current day at or after dailyResetHour", () => {
    // 2026-11-29 04:00 WIB (UTC+7) -> 2026-11-28T21:00:00Z
    const now = new Date("2026-11-28T21:00:00.000Z");
    expect(getActiveDate(now, "Asia/Jakarta", 4)).toBe("2026-11-29");
  });
});

describe("getPeriodKey", () => {
  it("returns activeDate for daily and specific-day quests", () => {
    expect(getPeriodKey("DAILY", {}, "2026-11-28")).toBe("2026-11-28");
    expect(
      getPeriodKey("WEEKLY", { mode: "SPECIFIC_DAYS", daysOfWeek: [6] }, "2026-11-28")
    ).toBe("2026-11-28");
  });

  it("returns ISO week, month, and year for flexible quests", () => {
    expect(getPeriodKey("WEEKLY", { mode: "FLEXIBLE" }, "2026-11-28")).toBe(
      "2026-W48"
    );
    expect(getPeriodKey("MONTHLY", { mode: "FLEXIBLE" }, "2026-11-28")).toBe(
      "2026-11"
    );
    expect(getPeriodKey("YEARLY", { mode: "FLEXIBLE" }, "2026-11-28")).toBe(
      "2026"
    );
  });
});

describe("isQuestDueOnDate", () => {
  it("evaluates EVERY_N_DAYS from anchorDate", () => {
    const cfg = { intervalDays: 3, anchorDate: "2026-11-20" };
    expect(isQuestDueOnDate("EVERY_N_DAYS", cfg, "2026-11-17")).toBe(false);
    expect(isQuestDueOnDate("EVERY_N_DAYS", cfg, "2026-11-20")).toBe(true);
    expect(isQuestDueOnDate("EVERY_N_DAYS", cfg, "2026-11-22")).toBe(false);
    expect(isQuestDueOnDate("EVERY_N_DAYS", cfg, "2026-11-23")).toBe(true);
  });

  it("evaluates WEEKLY specific days (ISO 1=Mon..7=Sun)", () => {
    // 2026-11-28 is Saturday (6)
    expect(
      isQuestDueOnDate("WEEKLY", { mode: "SPECIFIC_DAYS", daysOfWeek: [1, 6] }, "2026-11-28")
    ).toBe(true);
    expect(
      isQuestDueOnDate("WEEKLY", { mode: "SPECIFIC_DAYS", daysOfWeek: [1, 3, 5] }, "2026-11-28")
    ).toBe(false);
    expect(
      isQuestDueOnDate("WEEKLY", { mode: "FLEXIBLE" }, "2026-11-28")
    ).toBe(false);
  });

  it("clamps MONTHLY specific date to month length", () => {
    expect(
      isQuestDueOnDate("MONTHLY", { mode: "SPECIFIC_DATE", dayOfMonth: 31 }, "2026-02-28")
    ).toBe(true);
  });

  it("evaluates YEARLY specific date", () => {
    expect(
      isQuestDueOnDate("YEARLY", { mode: "SPECIFIC_DATE", month: 8, day: 15 }, "2026-08-15")
    ).toBe(true);
    expect(
      isQuestDueOnDate("YEARLY", { mode: "SPECIFIC_DATE", month: 8, day: 15 }, "2026-08-16")
    ).toBe(false);
  });
});

describe("getDueDatesInRange", () => {
  it("lists matching due dates inside a valid range and guards invalid ranges", () => {
    expect(
      getDueDatesInRange(
        "EVERY_N_DAYS",
        { intervalDays: 3, anchorDate: "2026-11-20" },
        "2026-11-20",
        "2026-11-26"
      )
    ).toEqual(["2026-11-20", "2026-11-23", "2026-11-26"]);

    expect(
      getDueDatesInRange("DAILY", {}, "2026-11-26", "2026-11-20")
    ).toEqual([]);
    expect(
      getDueDatesInRange("DAILY", {}, "2026-11-01", "2026-12-05")
    ).toEqual([]);
  });
});

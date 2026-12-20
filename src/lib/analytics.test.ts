import { describe, expect, it } from "vitest";
import {
  computeDailyCompletionPoint,
  computeGrowthStats,
  computeQuestConsistency,
  computeStreaks,
  summarizePeriodRates,
} from "./analytics";

describe("normalized completion rate", () => {
  it("treats 5/10 on Monday and 10/20 on Tuesday identically at 50%", () => {
    const mon = computeDailyCompletionPoint({
      date: "2026-12-14",
      dueCount: 10,
      completedCount: 5,
      isRestDay: false,
    });
    const tue = computeDailyCompletionPoint({
      date: "2026-12-15",
      dueCount: 20,
      completedCount: 10,
      isRestDay: false,
    });

    expect(mon.rate).toBe(50);
    expect(tue.rate).toBe(50);
    expect(mon.missedCount).toBe(5);
    expect(tue.missedCount).toBe(10);
    expect(mon.status).toBe("PARTIAL");
    expect(tue.status).toBe("PARTIAL");
  });

  it("distinguishes avgDailyRate from aggregateRate and excludes rest / empty days", () => {
    const mon = computeDailyCompletionPoint({
      date: "2026-12-14",
      dueCount: 1,
      completedCount: 1,
      isRestDay: false,
    });
    const tue = computeDailyCompletionPoint({
      date: "2026-12-15",
      dueCount: 9,
      completedCount: 0,
      isRestDay: false,
    });
    const wedRest = computeDailyCompletionPoint({
      date: "2026-12-16",
      dueCount: 5,
      completedCount: 0,
      isRestDay: true,
    });
    const thuEmpty = computeDailyCompletionPoint({
      date: "2026-12-17",
      dueCount: 0,
      completedCount: 0,
      isRestDay: false,
    });

    expect(thuEmpty.rate).toBeNull();
    expect(thuEmpty.status).toBe("NO_QUESTS");
    expect(wedRest.status).toBe("REST");

    const summary = summarizePeriodRates([mon, tue, wedRest, thuEmpty]);
    expect(summary.avgDailyRate).toBe(50);
    expect(summary.aggregateRate).toBe(10);
    expect(summary.due).toBe(10);
    expect(summary.completed).toBe(1);
    expect(summary.missed).toBe(9);
    expect(summary.restDays).toBe(1);
    expect(summary.activeDays).toBe(2);
  });
});

describe("computeStreaks", () => {
  it("recomputes both current and longest streak from history", () => {
    const result = computeStreaks(
      [
        { activeDate: "2026-12-10", isDailyClear: true, isRestDay: false },
        { activeDate: "2026-12-11", isDailyClear: false, isRestDay: true },
        { activeDate: "2026-12-12", isDailyClear: true, isRestDay: false },
        { activeDate: "2026-12-15", isDailyClear: true, isRestDay: false },
        { activeDate: "2026-12-16", isDailyClear: true, isRestDay: false },
      ],
      "2026-12-16"
    );

    expect(result).toEqual({ currentStreak: 2, longestStreak: 3 });
  });
});

describe("computeQuestConsistency", () => {
  it("orders quests weakest first and excludes rest and pre-creation days", () => {
    const items = computeQuestConsistency({
      quests: [
        {
          id: "q-wake",
          title: "Wake up",
          category: "BASELINE",
          frequencyType: "DAILY",
          scheduleConfig: {},
          createdDate: "2026-12-14",
        },
        {
          id: "q-read",
          title: "Read book",
          category: "DISCIPLINE",
          frequencyType: "DAILY",
          scheduleConfig: {},
          createdDate: "2026-12-15",
        },
      ],
      dates: ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17"],
      restDates: new Set(["2026-12-16"]),
      logSet: new Set([
        "q-wake:2026-12-14",
        "q-wake:2026-12-15",
        "q-wake:2026-12-17",
        "q-read:2026-12-17",
      ]),
      focusByQuest: new Map([["q-read", 45]]),
    });

    expect(items[0].id).toBe("q-read");
    expect(items[0].dueDays).toBe(2); // 12-15, 12-17 (12-16 rest, 12-14 before creation)
    expect(items[0].completedDays).toBe(1);
    expect(items[0].rate).toBe(50);
    expect(items[0].focusMinutes).toBe(45);
    expect(items[1].id).toBe("q-wake");
    expect(items[1].rate).toBe(100);
  });
});

describe("computeGrowthStats", () => {
  it("tracks UP step progression (e.g. reading 15 -> 15 -> 20 -> 30)", () => {
    const stats = computeGrowthStats(
      { direction: "UP", startValue: null, targetValue: 30 },
      [
        { activeDate: "2026-12-01", value: 15 },
        { activeDate: "2026-12-02", value: 15 },
        { activeDate: "2026-12-03", value: 20 },
        { activeDate: "2026-12-04", value: 30 },
      ]
    );

    expect(stats.latestValue).toBe(30);
    expect(stats.delta).toBe(15);
    expect(stats.isImproving).toBe(true);
    expect(stats.progressPct).toBe(100);
    expect(stats.trendStatus).toBe("IMPROVING");
    expect(stats.stepCount).toBe(2);
  });

  it("tracks DOWN outcome (e.g. weight 78 -> 76.2 toward 70) and detects plateau", () => {
    const down = computeGrowthStats(
      { direction: "DOWN", startValue: 78, targetValue: 70 },
      [
        { activeDate: "2026-12-01", value: 77 },
        { activeDate: "2026-12-08", value: 76.2 },
      ]
    );
    expect(down.delta).toBe(-1.8);
    expect(down.isImproving).toBe(true);
    expect(down.trendStatus).toBe("IMPROVING");
    expect(down.progressPct).toBe(23);

    const plateau = computeGrowthStats(
      { direction: "DOWN", startValue: 78, targetValue: 70 },
      [
        { activeDate: "2026-12-01", value: 78 },
        { activeDate: "2026-12-08", value: 78 },
      ]
    );
    expect(plateau.trendStatus).toBe("PLATEAU");
    expect(plateau.isImproving).toBeNull();
  });
});

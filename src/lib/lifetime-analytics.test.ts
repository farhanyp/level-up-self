import { describe, expect, it } from "vitest";
import {
  computeNonEssentialReflection,
  computeSurvivalRunway,
  computeTimeCost,
  formatLifeDuration,
  simulatePurchaseOrCredit,
} from "./lifetime-analytics";
import {
  createSurvivalItemSchema,
  setWalletLifetimeRoleSchema,
  updateLifetimeProfileSchema,
} from "./lifetime-schemas";

describe("lifetime-analytics", () => {
  it("computes 2-stage survival runway without fake drops on paid essential items", () => {
    const baseItems = [
      { id: "pln", monthlyAmount: 150_000, categoryId: null, lastPaidMonth: null },
      { id: "kos", monthlyAmount: 400_000, categoryId: null, lastPaidMonth: null },
      { id: "makan", monthlyAmount: 450_000, categoryId: null, lastPaidMonth: null },
    ];

    // Start of month: 1M essential + 500k ops + 1.5M savings = 3M -> 90 days
    const start = computeSurvivalRunway({
      activeDate: "2026-12-01",
      monthKey: "2026-12",
      survivalItems: baseItems,
      essentialWalletBalance: 1_000_000,
      operationalWalletBalance: 500_000,
      savingsWalletBalance: 1_500_000,
      actualEssential30d: 0,
      paidByCategoryThisMonth: new Map(),
      totalYouOwe: 300_000,
      monthlyIncome: 2_000_000,
      monthlyWorkHours: 160,
    });

    expect(start.estimatedMonthlyCost).toBe(1_000_000);
    expect(Math.round(start.effectiveDailyBurn)).toBe(33_333);
    expect(start.month1Secured).toBe(true);
    expect(Math.round(start.totalDays)).toBe(90);
    expect(start.surviveUntilDate).toBe("2027-03-01");
    expect(start.levelInfo.level).toBe(3); // Fortified (90-179d)
    // Debt is cash-first: totalDays stays 90; debtDaysCost projects -9d
    expect(Math.round(start.debtDaysCost)).toBe(9);
    expect(Math.round(start.daysAfterDebt)).toBe(81);
    expect(start.hourlyWage).toBe(12_500);

    // After paying electricity 150k: wallet drops to 850k, item marked paid -> still 90d!
    const afterPln = computeSurvivalRunway({
      activeDate: "2026-12-05",
      monthKey: "2026-12",
      survivalItems: [
        { ...baseItems[0], lastPaidMonth: "2026-12" },
        baseItems[1],
        baseItems[2],
      ],
      essentialWalletBalance: 850_000,
      operationalWalletBalance: 500_000,
      savingsWalletBalance: 1_500_000,
      actualEssential30d: 150_000,
      paidByCategoryThisMonth: new Map(),
      totalYouOwe: 300_000,
    });

    expect(afterPln.month1Secured).toBe(true);
    expect(afterPln.essentialCovered).toBe(1_000_000);
    expect(Math.round(afterPln.totalDays)).toBe(90);
  });

  it("uses the larger of estimated vs actual 30d essential burn rate", () => {
    const res = computeSurvivalRunway({
      activeDate: "2026-12-20",
      monthKey: "2026-12",
      survivalItems: [
        { id: "base", monthlyAmount: 900_000, categoryId: null, lastPaidMonth: null },
      ],
      essentialWalletBalance: 900_000,
      operationalWalletBalance: 300_000,
      savingsWalletBalance: 0,
      actualEssential30d: 1_200_000, // 40k/day > 30k/day estimate
      paidByCategoryThisMonth: new Map(),
      totalYouOwe: 0,
    });

    expect(res.usingActualBurn).toBe(true);
    expect(res.effectiveDailyBurn).toBe(40_000);
    expect(res.totalDays).toBe(30); // 1.2M / 40k/day
  });

  it("auto-recognizes paid survival item via linked category", () => {
    const res = computeSurvivalRunway({
      activeDate: "2026-12-10",
      monthKey: "2026-12",
      survivalItems: [
        { id: "pln", monthlyAmount: 200_000, categoryId: "cat-pln", lastPaidMonth: null },
      ],
      essentialWalletBalance: 0,
      operationalWalletBalance: 0,
      savingsWalletBalance: 0,
      actualEssential30d: 250_000,
      paidByCategoryThisMonth: new Map([["cat-pln", 250_000]]),
      totalYouOwe: 0,
    });

    // Capped at item monthlyAmount (200k)
    expect(res.essentialPaidThisMonth).toBe(200_000);
    expect(res.month1Secured).toBe(true);
  });

  it("computes time cost and formats life durations cleanly", () => {
    const tc = computeTimeCost(25_000, 1_000_000 / 30, 12_500);
    expect(tc.hours).toBeCloseTo(18, 1);
    expect(tc.workHours).toBe(2);

    expect(formatLifeDuration(0.75)).toBe("18h");
    expect(formatLifeDuration(60)).toBe("60d");
    expect(formatLifeDuration(2.25)).toBe("2d 6h");
    expect(formatLifeDuration(-6, { signed: true })).toBe("−6d");
    expect(formatLifeDuration(15, { signed: true })).toBe("+15d");
  });

  it("simulates cash and credit purchases accurately", () => {
    const cash = simulatePurchaseOrCredit({
      mode: "CASH",
      activeDate: "2026-12-01",
      totalFuel: 3_000_000,
      effectiveDailyBurn: 1_000_000 / 30,
      hourlyWage: 10_000,
      cashPrice: 500_000,
    });
    expect(Math.round(cash.totalDaysCost)).toBe(15);
    expect(Math.round(cash.afterDays)).toBe(75);
    expect(cash.workHoursCost).toBe(50);

    const credit = simulatePurchaseOrCredit({
      mode: "CREDIT",
      activeDate: "2026-12-01",
      totalFuel: 3_000_000,
      effectiveDailyBurn: 1_000_000 / 30,
      cashPrice: 3_000_000,
      downPayment: 0,
      monthlyInstallment: 300_000,
      tenorMonths: 12,
    });
    expect(credit.totalCost).toBe(3_600_000);
    expect(Math.round(credit.totalDaysCost)).toBe(108);
    expect(credit.interestAmount).toBe(600_000);
    expect(Math.round(credit.interestDaysCost ?? 0)).toBe(18);
    expect(credit.burnIncreasePct).toBe(30);
    expect(credit.afterDays).toBeLessThan(credit.beforeDays);
    expect(Math.round(credit.netAfterFullPayoffDays)).toBe(-18);
  });

  it("summarizes 7d and 30d non-essential reflection", () => {
    const reflection = computeNonEssentialReflection(
      [
        {
          type: "EXPENSE",
          amount: 50_000,
          categoryId: "c-kopi",
          categoryName: "Kopi",
          categoryIsEssential: false,
          activeDate: "2026-12-23",
        },
        {
          type: "EXPENSE",
          amount: 150_000,
          categoryId: "c-pln",
          categoryName: "Listrik",
          categoryIsEssential: true,
          activeDate: "2026-12-22",
        },
        {
          type: "EXPENSE",
          amount: 100_000,
          categoryId: "c-game",
          categoryName: "Hiburan",
          categoryIsEssential: false,
          activeDate: "2026-12-10",
        },
      ],
      50_000,
      "2026-12-24"
    );

    expect(reflection.last7Amount).toBe(50_000);
    expect(reflection.last7DaysCost).toBe(1);
    expect(reflection.last30Amount).toBe(150_000);
    expect(reflection.last30DaysCost).toBe(3);
    expect(reflection.topCategories30d[0].categoryName).toBe("Hiburan");
    expect(reflection.topCategories30d[1].categoryName).toBe("Kopi");
  });

  it("validates lifetime Zod schemas", () => {
    const profile = updateLifetimeProfileSchema.parse({
      monthlyIncome: "2.000.000",
      monthlyWorkHours: "160",
      bigPurchaseDays: "3",
    });
    expect(profile.monthlyIncome).toBe(2_000_000);
    expect(profile.monthlyWorkHours).toBe(160);
    expect(profile.bigPurchaseDays).toBe(3);

    const role = setWalletLifetimeRoleSchema.parse({
      walletId: "w1",
      role: "SAVINGS",
    });
    expect(role.role).toBe("SAVINGS");

    const item = createSurvivalItemSchema.parse({
      name: "Listrik",
      monthlyAmount: "150.000",
      categoryId: null,
    });
    expect(item.monthlyAmount).toBe(150_000);
  });
});

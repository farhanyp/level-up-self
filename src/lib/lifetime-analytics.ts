import { addDays, format, parseISO, subDays } from "date-fns";

export interface SurvivalItemInput {
  id: string;
  monthlyAmount: number;
  categoryId: string | null;
  lastPaidMonth: string | null;
}

export interface SurvivalLevelInfo {
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  nextLevelLabel: string | null;
  nextLevelTargetDays: number | null;
  amountToNextLevel: number;
}

export interface SurvivalRunwayResult {
  estimatedMonthlyCost: number;
  estimatedDailyBurn: number;
  actualEssential30d: number;
  actualEssentialDailyBurn: number;
  effectiveDailyBurn: number;
  usingActualBurn: boolean;
  essentialWalletBalance: number;
  essentialPaidThisMonth: number;
  essentialCovered: number;
  essentialOverflow: number;
  month1Target: number;
  month1Secured: boolean;
  month1Shortfall: number;
  month1ProgressPct: number;
  operationalWalletBalance: number;
  savingsWalletBalance: number;
  totalFuel: number;
  essentialDays: number;
  operationalDays: number;
  savingsDays: number;
  totalDays: number;
  surviveUntilDate: string | null;
  debtDaysCost: number;
  daysAfterDebt: number;
  surviveUntilAfterDebt: string | null;
  hourlyWage: number | null;
  levelInfo: SurvivalLevelInfo;
}

export interface TimeCostResult {
  days: number;
  hours: number;
  workHours: number | null;
}

export interface PurchaseSimulationResult {
  mode: "CASH" | "CREDIT";
  totalCost: number;
  totalDaysCost: number;
  workHoursCost: number | null;
  beforeDays: number;
  afterDays: number;
  beforeUntilDate: string | null;
  afterUntilDate: string | null;
  newDailyBurn: number;
  burnIncreasePct: number;
  interestAmount: number | null;
  interestDaysCost: number | null;
  netAfterFullPayoffDays: number;
}

export interface NonEssentialCategoryShare {
  categoryKey: string;
  categoryName: string;
  totalAmount: number;
  daysCost: number;
  count: number;
}

export interface NonEssentialReflectionResult {
  last7Amount: number;
  last7DaysCost: number;
  last7Count: number;
  last30Amount: number;
  last30DaysCost: number;
  last30Count: number;
  topCategories30d: NonEssentialCategoryShare[];
}

const LEVELS: { minDays: number; level: 0 | 1 | 2 | 3 | 4; label: string }[] = [
  { minDays: 0, level: 0, label: "Critical" },
  { minDays: 30, level: 1, label: "Sustaining" },
  { minDays: 60, level: 2, label: "Steady" },
  { minDays: 90, level: 3, label: "Fortified" },
  { minDays: 180, level: 4, label: "Emergency Ready" },
];

export function computeSurvivalItemPaidAmount(
  item: SurvivalItemInput,
  monthKey: string,
  paidByCategoryThisMonth: Map<string, number>
): number {
  if (item.lastPaidMonth === monthKey) {
    return item.monthlyAmount;
  }
  if (!item.categoryId) return 0;
  const catPaid = paidByCategoryThisMonth.get(item.categoryId) ?? 0;
  return Math.min(item.monthlyAmount, Math.max(0, catPaid));
}

export function addWholeDays(activeDate: string, days: number): string | null {
  if (!Number.isFinite(days) || days < 0) return null;
  const base = parseISO(activeDate);
  if (Number.isNaN(base.getTime())) return null;
  const clamped = Math.min(Math.floor(days), 36500);
  return format(addDays(base, clamped), "yyyy-MM-dd");
}

function resolveSurvivalLevel(
  totalDays: number,
  totalFuel: number,
  effectiveDailyBurn: number
): SurvivalLevelInfo {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (totalDays >= LEVELS[i].minDays) {
      idx = i;
    }
  }
  const current = LEVELS[idx];
  const next = LEVELS[idx + 1] ?? null;
  const amountToNextLevel =
    next && effectiveDailyBurn > 0
      ? Math.max(0, Math.ceil(next.minDays * effectiveDailyBurn - totalFuel))
      : 0;

  return {
    level: current.level,
    label: current.label,
    nextLevelLabel: next ? next.label : null,
    nextLevelTargetDays: next ? next.minDays : null,
    amountToNextLevel,
  };
}

/**
 * Pure 2-stage Survival Runway calculation:
 * Stage 1: essential wallet balance + essential items paid this month vs monthly target.
 * Stage 2: operational + savings wallets (and any essential overflow) extend runway.
 * Debt is modeled cash-first: `totalDays` stays untouched until paid; `debtDaysCost` projects impact.
 */
export function computeSurvivalRunway(input: {
  activeDate: string;
  monthKey: string;
  survivalItems: SurvivalItemInput[];
  essentialWalletBalance: number;
  operationalWalletBalance: number;
  savingsWalletBalance: number;
  actualEssential30d: number;
  paidByCategoryThisMonth: Map<string, number>;
  totalYouOwe: number;
  monthlyIncome?: number | null;
  monthlyWorkHours?: number | null;
}): SurvivalRunwayResult {
  const estimatedMonthlyCost = input.survivalItems.reduce(
    (sum, item) => sum + Math.max(0, item.monthlyAmount),
    0
  );
  const estimatedDailyBurn = estimatedMonthlyCost / 30;
  const actualEssentialDailyBurn = Math.max(0, input.actualEssential30d) / 30;
  const effectiveDailyBurn = Math.max(
    estimatedDailyBurn,
    actualEssentialDailyBurn
  );
  const usingActualBurn =
    actualEssentialDailyBurn > estimatedDailyBurn &&
    actualEssentialDailyBurn > 0;

  const essentialPaidThisMonth = input.survivalItems.reduce(
    (sum, item) =>
      sum +
      computeSurvivalItemPaidAmount(
        item,
        input.monthKey,
        input.paidByCategoryThisMonth
      ),
    0
  );

  const essentialWalletBalance = Math.max(0, input.essentialWalletBalance);
  const operationalWalletBalance = Math.max(0, input.operationalWalletBalance);
  const savingsWalletBalance = Math.max(0, input.savingsWalletBalance);

  const essentialCovered = essentialWalletBalance + essentialPaidThisMonth;
  const month1Target = estimatedMonthlyCost;
  const month1Secured = month1Target > 0 && essentialCovered >= month1Target;
  const month1Shortfall = Math.max(0, month1Target - essentialCovered);
  const month1ProgressPct =
    month1Target > 0
      ? Math.min(100, Math.round((essentialCovered / month1Target) * 100))
      : 0;
  const essentialOverflow = Math.max(0, essentialCovered - month1Target);

  const totalFuel =
    essentialCovered + operationalWalletBalance + savingsWalletBalance;
  const essentialDays =
    effectiveDailyBurn > 0 ? essentialCovered / effectiveDailyBurn : 0;
  const operationalDays =
    effectiveDailyBurn > 0 ? operationalWalletBalance / effectiveDailyBurn : 0;
  const savingsDays =
    effectiveDailyBurn > 0 ? savingsWalletBalance / effectiveDailyBurn : 0;
  const totalDays = effectiveDailyBurn > 0 ? totalFuel / effectiveDailyBurn : 0;
  const surviveUntilDate =
    effectiveDailyBurn > 0 ? addWholeDays(input.activeDate, totalDays) : null;

  const safeDebt = Math.max(0, input.totalYouOwe);
  const debtDaysCost =
    effectiveDailyBurn > 0 ? safeDebt / effectiveDailyBurn : 0;
  const daysAfterDebt = Math.max(0, totalDays - debtDaysCost);
  const surviveUntilAfterDebt =
    effectiveDailyBurn > 0
      ? addWholeDays(input.activeDate, daysAfterDebt)
      : null;

  const hourlyWage =
    input.monthlyIncome &&
    input.monthlyIncome > 0 &&
    input.monthlyWorkHours &&
    input.monthlyWorkHours > 0
      ? input.monthlyIncome / input.monthlyWorkHours
      : null;

  return {
    estimatedMonthlyCost,
    estimatedDailyBurn,
    actualEssential30d: Math.max(0, input.actualEssential30d),
    actualEssentialDailyBurn,
    effectiveDailyBurn,
    usingActualBurn,
    essentialWalletBalance,
    essentialPaidThisMonth,
    essentialCovered,
    essentialOverflow,
    month1Target,
    month1Secured,
    month1Shortfall,
    month1ProgressPct,
    operationalWalletBalance,
    savingsWalletBalance,
    totalFuel,
    essentialDays,
    operationalDays,
    savingsDays,
    totalDays,
    surviveUntilDate,
    debtDaysCost,
    daysAfterDebt,
    surviveUntilAfterDebt,
    hourlyWage,
    levelInfo: resolveSurvivalLevel(totalDays, totalFuel, effectiveDailyBurn),
  };
}

/**
 * Converts a Rupiah amount into life-time (days/hours) and optional work hours.
 */
export function computeTimeCost(
  amount: number,
  effectiveDailyBurn: number,
  hourlyWage?: number | null
): TimeCostResult {
  const safeAmount = Math.max(0, amount);
  const days = effectiveDailyBurn > 0 ? safeAmount / effectiveDailyBurn : 0;
  const hours = days * 24;
  const workHours =
    hourlyWage && hourlyWage > 0 ? safeAmount / hourlyWage : null;
  return { days, hours, workHours };
}

/**
 * Formats fractional days into concise life-time notation (e.g. "60d", "2d 6h", "18h", "−6d", "+30d").
 */
export function formatLifeDuration(
  days: number,
  opts?: { signed?: boolean; compact?: boolean }
): string {
  if (!Number.isFinite(days)) return "0d";
  const sign = days < 0 ? "−" : opts?.signed && days > 0 ? "+" : "";
  const totalHours = Math.round(Math.abs(days) * 24);
  if (totalHours === 0) return "0h";

  const d = Math.floor(totalHours / 24);
  const h = totalHours % 24;
  if (opts?.compact) {
    if (d === 0) return `${sign}${h}h`;
    if (d >= 10 || h === 0) return `${sign}${d}d`;
    return `${sign}${d}d ${h}h`;
  }
  if (d === 0) return `${sign}${h}h`;
  if (h === 0) return `${sign}${d}d`;
  return `${sign}${d}d ${h}h`;
}

/**
 * Simulates the life-time impact of a cash purchase or installment credit plan.
 */
export function simulatePurchaseOrCredit(input: {
  mode: "CASH" | "CREDIT";
  activeDate: string;
  totalFuel: number;
  effectiveDailyBurn: number;
  hourlyWage?: number | null;
  cashPrice?: number;
  downPayment?: number;
  monthlyInstallment?: number;
  tenorMonths?: number;
}): PurchaseSimulationResult {
  const beforeDays =
    input.effectiveDailyBurn > 0
      ? input.totalFuel / input.effectiveDailyBurn
      : 0;
  const beforeUntilDate =
    input.effectiveDailyBurn > 0
      ? addWholeDays(input.activeDate, beforeDays)
      : null;

  if (input.mode === "CASH") {
    const totalCost = Math.max(0, input.cashPrice ?? 0);
    const tc = computeTimeCost(
      totalCost,
      input.effectiveDailyBurn,
      input.hourlyWage
    );
    const afterDays = Math.max(0, beforeDays - tc.days);
    return {
      mode: "CASH",
      totalCost,
      totalDaysCost: tc.days,
      workHoursCost: tc.workHours,
      beforeDays,
      afterDays,
      beforeUntilDate,
      afterUntilDate:
        input.effectiveDailyBurn > 0
          ? addWholeDays(input.activeDate, afterDays)
          : null,
      newDailyBurn: input.effectiveDailyBurn,
      burnIncreasePct: 0,
      interestAmount: null,
      interestDaysCost: null,
      netAfterFullPayoffDays:
        input.effectiveDailyBurn > 0
          ? (input.totalFuel - totalCost) / input.effectiveDailyBurn
          : 0,
    };
  }

  const downPayment = Math.max(0, input.downPayment ?? 0);
  const monthlyInstallment = Math.max(0, input.monthlyInstallment ?? 0);
  const tenorMonths = Math.max(0, Math.floor(input.tenorMonths ?? 0));
  const totalCost = downPayment + monthlyInstallment * tenorMonths;
  const tc = computeTimeCost(
    totalCost,
    input.effectiveDailyBurn,
    input.hourlyWage
  );
  const addedDailyBurn = monthlyInstallment / 30;
  const newDailyBurn = input.effectiveDailyBurn + addedDailyBurn;
  const burnIncreasePct =
    input.effectiveDailyBurn > 0
      ? Math.round((addedDailyBurn / input.effectiveDailyBurn) * 100)
      : 0;
  const afterDays =
    newDailyBurn > 0
      ? Math.max(0, input.totalFuel - downPayment) / newDailyBurn
      : 0;
  const refCash = Math.max(0, input.cashPrice ?? 0);
  const hasInterestRef = refCash > 0 && totalCost > 0;
  const interestAmount = hasInterestRef ? totalCost - refCash : null;
  const interestDaysCost =
    interestAmount !== null && input.effectiveDailyBurn > 0
      ? interestAmount / input.effectiveDailyBurn
      : null;

  return {
    mode: "CREDIT",
    totalCost,
    totalDaysCost: tc.days,
    workHoursCost: tc.workHours,
    beforeDays,
    afterDays,
    beforeUntilDate,
    afterUntilDate:
      newDailyBurn > 0 ? addWholeDays(input.activeDate, afterDays) : null,
    newDailyBurn,
    burnIncreasePct,
    interestAmount,
    interestDaysCost,
    netAfterFullPayoffDays:
      input.effectiveDailyBurn > 0
        ? (input.totalFuel - totalCost) / input.effectiveDailyBurn
        : 0,
  };
}

/**
 * Summarizes non-essential EXPENSE transactions over the last 7 and 30 days.
 */
export function computeNonEssentialReflection(
  transactions: {
    type: "INCOME" | "EXPENSE" | "TRANSFER";
    amount: number;
    categoryId: string | null;
    categoryName: string | null;
    categoryIsEssential: boolean;
    activeDate: string;
  }[],
  effectiveDailyBurn: number,
  activeDate: string
): NonEssentialReflectionResult {
  const anchor = parseISO(activeDate);
  const start7 = format(subDays(anchor, 6), "yyyy-MM-dd");
  const start30 = format(subDays(anchor, 29), "yyyy-MM-dd");

  let last7Amount = 0;
  let last7Count = 0;
  let last30Amount = 0;
  let last30Count = 0;
  const buckets = new Map<
    string,
    { categoryKey: string; categoryName: string; totalAmount: number; count: number }
  >();

  for (const tx of transactions) {
    if (tx.type !== "EXPENSE" || tx.categoryIsEssential) continue;
    if (tx.activeDate > activeDate || tx.activeDate < start30) continue;

    last30Amount += tx.amount;
    last30Count += 1;

    if (tx.activeDate >= start7) {
      last7Amount += tx.amount;
      last7Count += 1;
    }

    const label = tx.categoryName ?? "Uncategorized";
    const key = tx.categoryId ?? `snapshot:${label}`;
    const existing = buckets.get(key) ?? {
      categoryKey: key,
      categoryName: label,
      totalAmount: 0,
      count: 0,
    };
    existing.totalAmount += tx.amount;
    existing.count += 1;
    buckets.set(key, existing);
  }

  const toDays = (amt: number) =>
    effectiveDailyBurn > 0 ? amt / effectiveDailyBurn : 0;

  const topCategories30d: NonEssentialCategoryShare[] = [...buckets.values()]
    .map((b) => ({
      ...b,
      daysCost: toDays(b.totalAmount),
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 3);

  return {
    last7Amount,
    last7DaysCost: toDays(last7Amount),
    last7Count,
    last30Amount,
    last30DaysCost: toDays(last30Amount),
    last30Count,
    topCategories30d,
  };
}

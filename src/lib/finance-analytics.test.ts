import { describe, expect, it } from "vitest";
import {
  computeAutoCoverShortfall,
  computeCashflowSeries,
  computeCategoryBreakdown,
  computeDebtPartyBalances,
  computeWalletBalances,
  computeWalletMonthlySpend,
  resolveReportDateRange,
  summarizeCashflow,
} from "./finance-analytics";
import {
  createDebtEntrySchema,
  createDebtPartySchema,
  createTransactionSchema,
  createWalletSchema,
} from "./finance-schemas";

describe("finance-analytics", () => {
  it("computes derived wallet balances with transfers, fees, and minBalance", () => {
    const wallets = [
      { id: "bca", initialBalance: 2_000_000, minBalance: 50_000, includeInTotal: true, isArchived: false },
      { id: "pln", initialBalance: 0, minBalance: 0, includeInTotal: true, isArchived: false },
      { id: "vault", initialBalance: 1_000_000, minBalance: 0, includeInTotal: false, isArchived: false },
    ];

    const primaryFlows = [
      { walletId: "bca", type: "INCOME" as const, amountSum: 500_000, feeSum: 0 },
      { walletId: "bca", type: "TRANSFER" as const, amountSum: 500_000, feeSum: 2_500 },
      { walletId: "pln", type: "EXPENSE" as const, amountSum: 202_500, feeSum: 0 },
    ];

    const incomingFlows = [{ targetWalletId: "pln", amountSum: 500_000 }];

    const result = computeWalletBalances(wallets, primaryFlows, incomingFlows);

    expect(result.byWalletId.get("bca")).toEqual({
      currentBalance: 1_997_500,
      availableBalance: 1_947_500,
    });
    expect(result.byWalletId.get("pln")).toEqual({
      currentBalance: 297_500,
      availableBalance: 297_500,
    });
    // Excludes vault (includeInTotal: false)
    expect(result.totalBalance).toBe(2_295_000);
    expect(result.totalAvailableBalance).toBe(2_245_000);
  });

  it("excludes transfer principal from income/expense while counting transfer fees in expense", () => {
    const txs = [
      {
        type: "INCOME" as const,
        amount: 3_000_000,
        feeAmount: 0,
        walletId: "bca",
        targetWalletId: null,
        categoryId: "c-inc",
        categoryName: "Gaji",
        activeDate: "2026-12-01",
      },
      {
        type: "TRANSFER" as const,
        amount: 500_000,
        feeAmount: 2_500,
        walletId: "bca",
        targetWalletId: "pln",
        categoryId: null,
        categoryName: null,
        activeDate: "2026-12-02",
      },
      {
        type: "EXPENSE" as const,
        amount: 200_000,
        feeAmount: 0,
        walletId: "pln",
        targetWalletId: null,
        categoryId: "c-exp",
        categoryName: "Listrik",
        activeDate: "2026-12-03",
      },
    ];

    const summary = summarizeCashflow(txs);
    expect(summary).toEqual({
      totalIncome: 3_000_000,
      totalExpense: 202_500,
      totalTransferFee: 2_500,
      totalTransferVolume: 500_000,
      netCashflow: 2_797_500,
      savingsRate: 93,
      transactionCount: 3,
    });

    const expBreakdown = computeCategoryBreakdown(txs, "EXPENSE");
    expect(expBreakdown).toEqual([
      {
        categoryId: "c-exp",
        categoryName: "Listrik",
        totalAmount: 200_000,
        count: 1,
        sharePct: 99,
      },
      {
        categoryId: null,
        categoryName: "Biaya Admin Transfer",
        totalAmount: 2_500,
        count: 1,
        sharePct: 1,
        isTransferFee: true,
      },
    ]);
  });

  it("resolves report date ranges and builds daily/monthly series", () => {
    expect(resolveReportDateRange({ mode: "MONTH", month: "2026-12" }, "2026-12-22")).toEqual({
      mode: "MONTH",
      startDate: "2026-12-01",
      endDate: "2026-12-31",
      label: "Dec 2026",
      granularity: "DAY",
    });

    expect(resolveReportDateRange({ mode: "7D" }, "2026-12-22")).toEqual({
      mode: "7D",
      startDate: "2026-12-16",
      endDate: "2026-12-22",
      label: "Last 7 days",
      granularity: "DAY",
    });

    expect(resolveReportDateRange({ mode: "YEAR", year: "2026" }, "2026-12-22")).toEqual({
      mode: "YEAR",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      label: "2026",
      granularity: "MONTH",
    });

    expect(
      resolveReportDateRange(
        { mode: "CUSTOM", from: "2026-12-20", to: "2026-12-10" },
        "2026-12-22"
      )
    ).toEqual({
      mode: "CUSTOM",
      startDate: "2026-12-10",
      endDate: "2026-12-20",
      label: "2026-12-10 – 2026-12-20",
      granularity: "DAY",
    });

    const series = computeCashflowSeries(
      [
        {
          type: "INCOME",
          amount: 100_000,
          feeAmount: 0,
          walletId: "w1",
          targetWalletId: null,
          categoryId: "c1",
          categoryName: "Gaji",
          activeDate: "2026-12-10",
        },
      ],
      "2026-12-10",
      "2026-12-12",
      "DAY"
    );
    expect(series).toHaveLength(3);
    expect(series[0]).toEqual({
      key: "2026-12-10",
      label: "12-10",
      income: 100_000,
      expense: 0,
      net: 100_000,
    });
  });

  it("computes monthly spend per wallet", () => {
    const map = computeWalletMonthlySpend(
      [
        { type: "EXPENSE", amount: 50_000, feeAmount: 0, walletId: "w1", activeDate: "2026-12-05" },
        { type: "TRANSFER", amount: 100_000, feeAmount: 2_500, walletId: "w1", activeDate: "2026-12-06" },
        { type: "EXPENSE", amount: 90_000, feeAmount: 0, walletId: "w1", activeDate: "2026-11-28" },
      ],
      "2026-12"
    );
    expect(map.get("w1")).toBe(52_500);
  });

  it("validates wallet and transaction schemas strictly", () => {
    const zeroInitialWithMin = createWalletSchema.parse({
      name: "BCA",
      type: "BANK",
      initialBalance: "0",
      minBalance: "50.000",
    });
    expect(zeroInitialWithMin.initialBalance).toBe(0);
    expect(zeroInitialWithMin.minBalance).toBe(50_000);

    const emptyWalletBal = computeWalletBalances(
      [
        { id: "bca", initialBalance: 0, minBalance: 50_000, includeInTotal: true, isArchived: false },
        { id: "cash", initialBalance: 200_000, minBalance: 0, includeInTotal: true, isArchived: false },
      ],
      [],
      []
    );
    expect(emptyWalletBal.byWalletId.get("bca")).toEqual({
      currentBalance: 0,
      availableBalance: 0,
    });
    expect(emptyWalletBal.totalBalance).toBe(200_000);
    expect(emptyWalletBal.totalAvailableBalance).toBe(200_000);

    const sameWalletTransfer = createTransactionSchema.safeParse({
      type: "TRANSFER",
      amount: 100_000,
      feeAmount: 0,
      walletId: "w1",
      targetWalletId: "w1",
    });
    expect(sameWalletTransfer.success).toBe(false);

    const expenseNoCategory = createTransactionSchema.safeParse({
      type: "EXPENSE",
      amount: 25_000,
      feeAmount: 0,
      walletId: "w1",
      title: "Kopi",
    });
    expect(expenseNoCategory.success).toBe(false);

    const parsedWallet = createWalletSchema.parse({
      name: "BCA Utama",
      type: "BANK",
      initialBalance: "Rp 2.000.000",
      minBalance: "50.000",
      monthlyTarget: "1.500.000",
    });
    expect(parsedWallet.initialBalance).toBe(2_000_000);
    expect(parsedWallet.minBalance).toBe(50_000);
    expect(parsedWallet.monthlyTarget).toBe(1_500_000);

    const parsedTx = createTransactionSchema.parse({
      type: "TRANSFER",
      amount: "500.000",
      feeAmount: "2.500",
      walletId: "w1",
      targetWalletId: "w2",
    });
    expect(parsedTx.amount).toBe(500_000);
    expect(parsedTx.feeAmount).toBe(2_500);

    const deletedCategoryBreakdown = computeCategoryBreakdown(
      [
        {
          type: "EXPENSE",
          amount: 30_000,
          feeAmount: 0,
          walletId: null,
          targetWalletId: null,
          categoryId: null,
          categoryName: "Kopi",
          activeDate: "2026-12-20",
        },
        {
          type: "EXPENSE",
          amount: 10_000,
          feeAmount: 0,
          walletId: null,
          targetWalletId: null,
          categoryId: null,
          categoryName: "Parkir",
          activeDate: "2026-12-21",
        },
      ],
      "EXPENSE"
    );
    expect(deletedCategoryBreakdown).toHaveLength(2);
    expect(deletedCategoryBreakdown[0].categoryName).toBe("Kopi");
    expect(deletedCategoryBreakdown[1].categoryName).toBe("Parkir");
  });

  it("computes auto-cover shortfall respecting minBalance", () => {
    // Enough balance: no shortfall
    expect(
      computeAutoCoverShortfall({
        expenseAmount: 25_000,
        currentBalance: 100_000,
        minBalance: 0,
      })
    ).toBe(0);
    // Partial balance, no min hold
    expect(
      computeAutoCoverShortfall({
        expenseAmount: 25_000,
        currentBalance: 10_000,
        minBalance: 0,
      })
    ).toBe(15_000);
    // At minBalance hold: cover full expense
    expect(
      computeAutoCoverShortfall({
        expenseAmount: 25_000,
        currentBalance: 50_000,
        minBalance: 50_000,
      })
    ).toBe(25_000);
    // Empty wallet with minBalance hold: cover minBalance + expense
    expect(
      computeAutoCoverShortfall({
        expenseAmount: 25_000,
        currentBalance: 0,
        minBalance: 50_000,
      })
    ).toBe(75_000);
  });

  it("validates auto-cover fields on transaction schema", () => {
    const validCover = createTransactionSchema.safeParse({
      type: "EXPENSE",
      amount: "25.000",
      walletId: "bri",
      categoryId: "kopi",
      title: "Kopi QRIS",
      coverFromWalletId: "tunai",
      coverFeeAmount: "1.000",
    });
    expect(validCover.success).toBe(true);
    if (validCover.success) {
      expect(validCover.data.coverFromWalletId).toBe("tunai");
      expect(validCover.data.coverFeeAmount).toBe(1_000);
    }

    const coverOnIncome = createTransactionSchema.safeParse({
      type: "INCOME",
      amount: "100.000",
      walletId: "bri",
      categoryId: "gaji",
      title: "Bonus",
      coverFromWalletId: "tunai",
    });
    expect(coverOnIncome.success).toBe(false);

    const coverSameWallet = createTransactionSchema.safeParse({
      type: "EXPENSE",
      amount: "25.000",
      walletId: "bri",
      categoryId: "kopi",
      title: "Kopi QRIS",
      coverFromWalletId: "bri",
    });
    expect(coverSameWallet.success).toBe(false);

    const coverFeeWithoutWallet = createTransactionSchema.safeParse({
      type: "EXPENSE",
      amount: "25.000",
      walletId: "bri",
      categoryId: "kopi",
      title: "Kopi QRIS",
      coverFeeAmount: "1.000",
    });
    expect(coverFeeWithoutWallet.success).toBe(false);
  });

  it("computes derived debt balances and excludes archived parties from totals", () => {
    const result = computeDebtPartyBalances(
      ["budi", "ani", "old"],
      [
        { partyId: "budi", kind: "ADD", amount: 100_000 },
        { partyId: "budi", kind: "ADD", amount: 50_000 },
        { partyId: "budi", kind: "REPAY", amount: 40_000 },
        { partyId: "ani", kind: "REPAY", amount: 20_000 },
        { partyId: "old", kind: "ADD", amount: 500_000, isArchivedParty: true },
      ]
    );

    expect(result.byPartyId.get("budi")).toEqual({
      totalAdded: 150_000,
      totalRepaid: 40_000,
      netBalance: 110_000,
    });
    expect(result.byPartyId.get("ani")).toEqual({
      totalAdded: 0,
      totalRepaid: 20_000,
      netBalance: -20_000,
    });
    expect(result.totalYouOwe).toBe(110_000);
    expect(result.totalOwedToMe).toBe(20_000);
    expect(result.openPartiesCount).toBe(2);
  });

  it("validates debt schemas and transaction debt links", () => {
    const party = createDebtPartySchema.parse({ name: "Budi", note: "Kantor" });
    expect(party.name).toBe("Budi");

    const entry = createDebtEntrySchema.parse({
      partyId: "budi",
      kind: "ADD",
      amount: "75.000",
      title: "Talangan bensin",
    });
    expect(entry.amount).toBe(75_000);

    const txWithNewParty = createTransactionSchema.safeParse({
      type: "EXPENSE",
      amount: "100.000",
      walletId: "bri",
      categoryId: "makan",
      title: "Makan siang bareng",
      newDebtPartyName: "Budi",
      debtKind: "ADD",
      debtAmount: "50.000",
    });
    expect(txWithNewParty.success).toBe(true);
    if (txWithNewParty.success) {
      expect(txWithNewParty.data.newDebtPartyName).toBe("Budi");
      expect(txWithNewParty.data.debtKind).toBe("ADD");
      expect(txWithNewParty.data.debtAmount).toBe(50_000);
    }

    const bothPartyAndNew = createTransactionSchema.safeParse({
      type: "TRANSFER",
      amount: "100.000",
      walletId: "bri",
      targetWalletId: "tunai",
      debtPartyId: "p1",
      newDebtPartyName: "Budi",
    });
    expect(bothPartyAndNew.success).toBe(false);

    const debtAmountWithoutParty = createTransactionSchema.safeParse({
      type: "EXPENSE",
      amount: "50.000",
      walletId: "bri",
      categoryId: "kopi",
      title: "Kopi",
      debtAmount: "25.000",
    });
    expect(debtAmountWithoutParty.success).toBe(false);

    // EXPENSE paid via debt does not require a wallet
    const debtFundedExpense = createTransactionSchema.safeParse({
      type: "EXPENSE",
      amount: "25.000",
      walletId: null,
      categoryId: "kopi",
      title: "Kopi ditalangin Budi",
      debtPartyId: "budi",
      debtKind: "ADD",
    });
    expect(debtFundedExpense.success).toBe(true);

    // TRANSFER from debt party to own wallet allows null source wallet
    const debtFundedTransfer = createTransactionSchema.safeParse({
      type: "TRANSFER",
      amount: "100.000",
      walletId: null,
      targetWalletId: "bri",
      debtPartyId: "budi",
      debtKind: "ADD",
    });
    expect(debtFundedTransfer.success).toBe(true);

    // TRANSFER repaying debt from own wallet allows null target wallet
    const debtRepayTransfer = createTransactionSchema.safeParse({
      type: "TRANSFER",
      amount: "100.000",
      walletId: "bri",
      targetWalletId: null,
      debtPartyId: "budi",
      debtKind: "REPAY",
    });
    expect(debtRepayTransfer.success).toBe(true);

    // REPAY expense still requires a source wallet
    const repayExpenseNoWallet = createTransactionSchema.safeParse({
      type: "EXPENSE",
      amount: "25.000",
      walletId: null,
      categoryId: "kopi",
      title: "Bayar hutang Budi",
      debtPartyId: "budi",
      debtKind: "REPAY",
    });
    expect(repayExpenseNoWallet.success).toBe(false);
  });
});

"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { addDays, format, parseISO } from "date-fns";
import type {
  DebtPartyOptionDTO,
  FinanceCategoryDTO,
  FinanceTransactionDTO,
  LifetimeSummaryCompactDTO,
  WalletDTO,
} from "@/lib/cached-queries";
import { computeAutoCoverShortfall } from "@/lib/finance-analytics";
import { computeTimeCost, formatLifeDuration } from "@/lib/lifetime-analytics";
import {
  DEBT_ENTRY_KINDS,
  TRANSACTION_TYPES,
  type DebtEntryKindValue,
  type TransactionTypeValue,
} from "@/lib/finance-schemas";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahToNumber,
} from "@/lib/formatters";
import {
  createTransactionAction,
  updateTransactionAction,
} from "@/actions/finance-actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

const TYPE_LABELS: Record<TransactionTypeValue, string> = {
  EXPENSE: "Expense",
  INCOME: "Income",
  TRANSFER: "Transfer",
};

export function TransactionFormModal({
  initialTx,
  defaultType = "EXPENSE",
  activeDate,
  wallets,
  categories,
  debtParties = [],
  lifetime = null,
  onClose,
}: {
  initialTx?: FinanceTransactionDTO | null;
  defaultType?: TransactionTypeValue;
  activeDate: string;
  wallets: WalletDTO[];
  categories: FinanceCategoryDTO[];
  debtParties?: DebtPartyOptionDTO[];
  lifetime?: LifetimeSummaryCompactDTO | null;
  onClose: () => void;
}) {
  const formId = useId();
  const [type, setType] = useState<TransactionTypeValue>(
    initialTx?.type ?? defaultType
  );
  const [amountRaw, setAmountRaw] = useState(
    initialTx ? formatRupiahInput(initialTx.amount) : ""
  );
  const [feeRaw, setFeeRaw] = useState(
    initialTx && initialTx.feeAmount > 0
      ? formatRupiahInput(initialTx.feeAmount)
      : ""
  );
  const [walletId, setWalletId] = useState(() => {
    if (initialTx?.walletId && wallets.some((w) => w.id === initialTx.walletId)) {
      return initialTx.walletId;
    }
    const firstUnlocked = wallets.find((w) => !w.isLocked);
    return firstUnlocked?.id ?? wallets[0]?.id ?? "";
  });
  const [targetWalletId, setTargetWalletId] = useState(() => {
    if (
      initialTx?.targetWalletId &&
      wallets.some((w) => w.id === initialTx.targetWalletId)
    ) {
      return initialTx.targetWalletId;
    }
    const second = wallets.find((w) => w.id !== walletId);
    return second?.id ?? "";
  });
  const [categoryId, setCategoryId] = useState(initialTx?.categoryId ?? "");
  const [title, setTitle] = useState(initialTx?.title ?? "");
  const [note, setNote] = useState(initialTx?.note ?? "");
  const [txDate, setTxDate] = useState(initialTx?.activeDate ?? activeDate);
  const [coverEnabled, setCoverEnabled] = useState(
    Boolean(initialTx?.coverTransfer)
  );
  const [coverWalletId, setCoverWalletId] = useState(
    () => initialTx?.coverTransfer?.fromWalletId ?? ""
  );
  const [coverFeeRaw, setCoverFeeRaw] = useState(
    initialTx?.coverTransfer && initialTx.coverTransfer.feeAmount > 0
      ? formatRupiahInput(initialTx.coverTransfer.feeAmount)
      : ""
  );
  const [debtPartyChoice, setDebtPartyChoice] = useState(
    () => initialTx?.debtEntry?.partyId ?? ""
  );
  const [newDebtPartyName, setNewDebtPartyName] = useState("");
  const [debtKind, setDebtKind] = useState<DebtEntryKindValue>(
    () => initialTx?.debtEntry?.kind ?? "ADD"
  );
  const [debtAmountRaw, setDebtAmountRaw] = useState(
    initialTx?.debtEntry && initialTx.debtEntry.amount !== initialTx.amount
      ? formatRupiahInput(initialTx.debtEntry.amount)
      : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmingBigPurchase, setConfirmingBigPurchase] = useState(false);
  const [isPending, startTransition] = useTransition();

  const filteredCategories = categories.filter((c) => c.type === type);
  const resolvedCategoryId = filteredCategories.some((c) => c.id === categoryId)
    ? categoryId
    : filteredCategories[0]?.id ?? "";
  const selectedCategory =
    filteredCategories.find((c) => c.id === resolvedCategoryId) ?? null;

  const sourceWallet = wallets.find((w) => w.id === walletId);
  const amount = parseRupiahToNumber(amountRaw);
  const isCreatingDebtParty = debtPartyChoice === "__new__";
  const hasDebtPerson = debtPartyChoice !== "";
  const isDebtAdd = hasDebtPerson && debtKind === "ADD";
  const isDebtRepay = hasDebtPerson && debtKind === "REPAY";
  const hideSourceWallet =
    (type === "EXPENSE" || type === "TRANSFER") && isDebtAdd;
  const hideTargetWallet = type === "TRANSFER" && isDebtRepay;

  const targetWalletCandidates = wallets.filter(
    (w) => hideSourceWallet || w.id !== walletId
  );
  const resolvedTargetWalletId = targetWalletCandidates.some(
    (w) => w.id === targetWalletId
  )
    ? targetWalletId
    : targetWalletCandidates[0]?.id ?? "";

  const feeAmount =
    type === "TRANSFER" && !hideSourceWallet ? parseRupiahToNumber(feeRaw) : 0;

  const oldOutflowOnSameWallet =
    initialTx &&
    initialTx.walletId === walletId &&
    initialTx.type !== "INCOME"
      ? initialTx.amount +
        (initialTx.type === "TRANSFER" ? initialTx.feeAmount : 0)
      : 0;
  const oldCoverToSameWallet =
    initialTx?.coverTransfer && initialTx.walletId === walletId
      ? initialTx.coverTransfer.amount
      : 0;
  const effectiveCurrentBalance = sourceWallet
    ? sourceWallet.currentBalance +
      oldOutflowOnSameWallet -
      oldCoverToSameWallet
    : 0;
  const effectiveAvailable = sourceWallet
    ? Math.max(0, effectiveCurrentBalance - sourceWallet.minBalance)
    : 0;
  const totalOutflow = type === "INCOME" || hideSourceWallet ? 0 : amount + feeAmount;
  const exceedsBalance =
    type !== "INCOME" &&
    !hideSourceWallet &&
    sourceWallet !== undefined &&
    totalOutflow > effectiveAvailable;
  const sourceLockedForOutflow =
    type !== "INCOME" && !hideSourceWallet && Boolean(sourceWallet?.isLocked);

  const shortfall =
    type === "EXPENSE" &&
    !hideSourceWallet &&
    sourceWallet &&
    !sourceLockedForOutflow &&
    amount > 0
      ? computeAutoCoverShortfall({
          expenseAmount: amount,
          currentBalance: effectiveCurrentBalance,
          minBalance: sourceWallet.minBalance,
        })
      : 0;

  const getCoverBaseAvailable = (w: WalletDTO) => {
    const prevCoverOutflow =
      initialTx?.coverTransfer?.fromWalletId === w.id
        ? initialTx.coverTransfer.amount + initialTx.coverTransfer.feeAmount
        : 0;
    return w.availableBalance + prevCoverOutflow;
  };
  const coverCandidates = wallets.filter((w) => w.id !== walletId);
  const unlockedCoverCandidates = coverCandidates.filter((w) => !w.isLocked);
  const resolvedCoverWalletId = unlockedCoverCandidates.some(
    (w) => w.id === coverWalletId
  )
    ? coverWalletId
    : unlockedCoverCandidates.find(
        (w) => getCoverBaseAvailable(w) >= shortfall
      )?.id ?? unlockedCoverCandidates[0]?.id ?? "";
  const coverWallet = wallets.find((w) => w.id === resolvedCoverWalletId);
  const coverFeeAmount =
    type === "EXPENSE" && coverEnabled && shortfall > 0
      ? parseRupiahToNumber(coverFeeRaw)
      : 0;
  const coverBaseAvailable = coverWallet
    ? getCoverBaseAvailable(coverWallet)
    : 0;
  const coverTotalNeeded = shortfall + coverFeeAmount;
  const coverHasEnough =
    Boolean(coverWallet) &&
    !coverWallet?.isLocked &&
    coverBaseAvailable >= coverTotalNeeded;
  const usingAutoCover =
    type === "EXPENSE" &&
    !hideSourceWallet &&
    shortfall > 0 &&
    coverEnabled &&
    !sourceLockedForOutflow;

  const selectedDebtPartyName = isCreatingDebtParty
    ? newDebtPartyName.trim()
    : debtParties.find((p) => p.id === debtPartyChoice)?.name ??
      initialTx?.debtEntry?.partyName ??
      "";
  const effectiveDebtAmount = debtAmountRaw.trim()
    ? parseRupiahToNumber(debtAmountRaw)
    : amount;

  const hasBurnRate =
    lifetime !== null && lifetime.effectiveDailyBurn > 0 && amount > 0;
  const txTimeCost = hasBurnRate
    ? computeTimeCost(amount, lifetime.effectiveDailyBurn, lifetime.hourlyWage)
    : null;
  const isBigNonEssential =
    !initialTx &&
    type === "EXPENSE" &&
    !selectedCategory?.isEssential &&
    txTimeCost !== null &&
    lifetime !== null &&
    txTimeCost.days >= lifetime.bigPurchaseDays;
  const projectedUntilDate = (() => {
    if (!lifetime || !txTimeCost || !lifetime.surviveUntilDate) return null;
    if (type === "TRANSFER") return null;
    if (type === "EXPENSE" && selectedCategory?.isEssential) {
      return lifetime.surviveUntilDate;
    }
    const base = parseISO(activeDate);
    if (Number.isNaN(base.getTime())) return null;
    const afterDays =
      type === "INCOME"
        ? lifetime.totalDays + txTimeCost.days
        : Math.max(0, lifetime.totalDays - txTimeCost.days);
    return format(
      addDays(base, Math.min(Math.floor(afterDays), 36500)),
      "yyyy-MM-dd"
    );
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (amount < 1) {
      setError("Amount must be at least Rp 1.");
      return;
    }
    if (sourceLockedForOutflow) {
      setError(`Dompet "${sourceWallet?.name}" sedang dikunci untuk dana keluar.`);
      return;
    }
    if (usingAutoCover) {
      if (!coverWallet) {
        setError("Pilih dompet penutup yang tidak dikunci.");
        return;
      }
      if (!coverHasEnough) {
        setError(
          `Saldo tersedia dompet penutup "${coverWallet.name}" (${formatRupiah(
            Math.max(0, coverBaseAvailable)
          )}) tidak mencukupi untuk menutup ${formatRupiah(coverTotalNeeded)}.`
        );
        return;
      }
    } else if (exceedsBalance) {
      setError(
        `Saldo tersedia dompet "${sourceWallet?.name}" (${formatRupiah(
          Math.max(0, effectiveAvailable)
        )}) tidak mencukupi.`
      );
      return;
    }

    if (isCreatingDebtParty && !newDebtPartyName.trim()) {
      setError("Enter a name for the new person / entity.");
      return;
    }

    if (isBigNonEssential && !confirmingBigPurchase) {
      setConfirmingBigPurchase(true);
      return;
    }

    const payload = {
      type,
      amount: amountRaw,
      feeAmount:
        type === "TRANSFER" && !hideSourceWallet ? feeRaw.trim() || "0" : "0",
      walletId: hideSourceWallet ? null : walletId,
      targetWalletId:
        type === "TRANSFER" && !hideTargetWallet
          ? resolvedTargetWalletId
          : null,
      categoryId: type === "TRANSFER" ? null : resolvedCategoryId,
      title: title.trim() || undefined,
      note: note.trim() || undefined,
      coverFromWalletId: usingAutoCover ? resolvedCoverWalletId : null,
      coverFeeAmount: usingAutoCover ? coverFeeRaw.trim() || "0" : "0",
      debtPartyId:
        debtPartyChoice && !isCreatingDebtParty ? debtPartyChoice : null,
      newDebtPartyName: isCreatingDebtParty
        ? newDebtPartyName.trim()
        : undefined,
      debtKind: debtPartyChoice ? debtKind : undefined,
      debtAmount:
        debtPartyChoice && debtAmountRaw.trim()
          ? debtAmountRaw.trim()
          : undefined,
      activeDate: txDate,
    };

    startTransition(async () => {
      try {
        if (initialTx) {
          await updateTransactionAction({ id: initialTx.id, ...payload });
        } else {
          await createTransactionAction(payload);
        }
        onClose();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to save transaction."
        );
      }
    });
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]";
  const optionClass = "bg-[var(--surface)] text-[var(--text)]";

  return (
    <Modal
      title={initialTx ? "Edit transaction" : "Record transaction"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p
            role="alert"
            aria-live="polite"
            className="rounded-lg bg-[var(--pill-negative-bg)] px-3 py-2 text-xs text-[var(--pill-negative-ink)]"
          >
            {error}
          </p>
        )}

        <div
          role="group"
          aria-label="Transaction type"
          className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-1"
        >
          {TRANSACTION_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => {
                setType(t);
                setError(null);
                setConfirmingBigPurchase(false);
                if (!initialTx && t !== "INCOME" && sourceWallet?.isLocked) {
                  const firstUnlocked = wallets.find((w) => !w.isLocked);
                  if (firstUnlocked) {
                    setWalletId(firstUnlocked.id);
                    if (targetWalletId === firstUnlocked.id) {
                      const other = wallets.find(
                        (w) => w.id !== firstUnlocked.id
                      );
                      setTargetWalletId(other?.id ?? "");
                    }
                  }
                }
              }}
              className={`h-8 rounded-md border text-xs font-medium transition-colors ${
                type === t
                  ? "border-[var(--control)] bg-[var(--raised)] text-[var(--text)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <div
          className={
            type === "TRANSFER" && !hideSourceWallet
              ? "grid grid-cols-2 gap-2.5"
              : ""
          }
        >
          <div>
            <label
              htmlFor={`${formId}-amount`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Amount
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
              >
                Rp
              </span>
              <input
                id={`${formId}-amount`}
                name="amount"
                type="text"
                inputMode="numeric"
                required
                value={amountRaw}
                onChange={(e) => {
                  setAmountRaw(formatRupiahInput(e.target.value));
                  if (confirmingBigPurchase) setConfirmingBigPurchase(false);
                }}
                placeholder="50.000"
                aria-describedby={`${formId}-amount-preview`}
                className={`num ${inputClass} pl-9`}
              />
            </div>
            <span
              id={`${formId}-amount-preview`}
              className="num mt-1 block text-xs text-[var(--muted)]"
            >
              {formatRupiah(amount)}
            </span>
            {txTimeCost && type !== "TRANSFER" && (
              <p className="num mt-1 text-xs text-[var(--muted)]">
                {type === "INCOME" ? (
                  <span className="text-[var(--positive)]">
                    +{formatLifeDuration(txTimeCost.days)} life
                  </span>
                ) : selectedCategory?.isEssential ? (
                  <span>
                    Essential need (preserves this month&apos;s survival)
                  </span>
                ) : (
                  <span className="text-[var(--warning)]">
                    {formatLifeDuration(-txTimeCost.days, { signed: true })} life
                  </span>
                )}
                {txTimeCost.workHours !== null
                  ? ` · ${txTimeCost.workHours.toFixed(1)}h work`
                  : ""}
                {projectedUntilDate &&
                lifetime?.surviveUntilDate &&
                projectedUntilDate !== lifetime.surviveUntilDate
                  ? ` · Until ${lifetime.surviveUntilDate} → ${projectedUntilDate}`
                  : ""}
              </p>
            )}
          </div>

          {type === "TRANSFER" && !hideSourceWallet && (
            <div>
              <label
                htmlFor={`${formId}-fee`}
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Admin fee (optional)
              </label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
                >
                  Rp
                </span>
                <input
                  id={`${formId}-fee`}
                  name="feeAmount"
                  type="text"
                  inputMode="numeric"
                  value={feeRaw}
                  onChange={(e) => setFeeRaw(formatRupiahInput(e.target.value))}
                  placeholder="0"
                  className={`num ${inputClass} pl-9`}
                />
              </div>
              <span className="num mt-1 block text-xs text-[var(--muted)]">
                {formatRupiah(feeAmount)}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3">
          <div>
            <label
              htmlFor={`${formId}-debt-party`}
              className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
            >
              Link to person / debt (optional)
            </label>
            <select
              id={`${formId}-debt-party`}
              name="debtPartyId"
              value={debtPartyChoice}
              onChange={(e) => {
                setDebtPartyChoice(e.target.value);
                if (!e.target.value) {
                  setNewDebtPartyName("");
                  setDebtAmountRaw("");
                }
                if (error) setError(null);
              }}
              className={inputClass}
            >
              <option value="" className={optionClass}>
                None (use my wallet)
              </option>
              {debtParties.map((p) => (
                <option key={p.id} value={p.id} className={optionClass}>
                  {p.name}
                </option>
              ))}
              {initialTx?.debtEntry &&
                !debtParties.some(
                  (p) => p.id === initialTx.debtEntry?.partyId
                ) && (
                  <option
                    value={initialTx.debtEntry.partyId}
                    className={optionClass}
                  >
                    {initialTx.debtEntry.partyName}
                  </option>
                )}
              <option value="__new__" className={optionClass}>
                + Add new person...
              </option>
            </select>
          </div>

          {debtPartyChoice !== "" && (
            <div className="space-y-2.5">
              <fieldset className="space-y-1.5">
                <legend className="text-xs font-medium text-[var(--muted)]">
                  Debt effect
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {DEBT_ENTRY_KINDS.map((k) => (
                    <label
                      key={k}
                      htmlFor={`${formId}-debt-kind-${k}`}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                        debtKind === k
                          ? "border-[var(--text)] bg-[var(--raised)] text-[var(--text)]"
                          : "border-[var(--control)] bg-[var(--surface)] text-[var(--muted)]"
                      }`}
                    >
                      <input
                        id={`${formId}-debt-kind-${k}`}
                        type="radio"
                        name="debtKind"
                        value={k}
                        checked={debtKind === k}
                        onChange={() => setDebtKind(k)}
                        className="accent-[var(--text)]"
                      />
                      <span>
                        {k === "ADD" ? "Add to my debt (+)" : "Pay off debt (-)"}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div
                className={
                  isCreatingDebtParty
                    ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                    : ""
                }
              >
                {isCreatingDebtParty && (
                  <div>
                    <label
                      htmlFor={`${formId}-debt-new`}
                      className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                    >
                      Person / entity name
                    </label>
                    <input
                      id={`${formId}-debt-new`}
                      name="newDebtPartyName"
                      type="text"
                      required
                      maxLength={60}
                      value={newDebtPartyName}
                      onChange={(e) => {
                        setNewDebtPartyName(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="e.g. Budi"
                      className={inputClass}
                    />
                  </div>
                )}
                <div>
                  <label
                    htmlFor={`${formId}-debt-amount`}
                    className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                  >
                    Debt amount (blank = full amount)
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
                    >
                      Rp
                    </span>
                    <input
                      id={`${formId}-debt-amount`}
                      name="debtAmount"
                      type="text"
                      inputMode="numeric"
                      value={debtAmountRaw}
                      onChange={(e) =>
                        setDebtAmountRaw(formatRupiahInput(e.target.value))
                      }
                      placeholder={amountRaw || "0"}
                      aria-describedby={`${formId}-debt-preview`}
                      className={`num ${inputClass} pl-9`}
                    />
                  </div>
                </div>
              </div>
              <p
                id={`${formId}-debt-preview`}
                className="num text-xs text-[var(--muted)]"
              >
                {selectedDebtPartyName
                  ? debtKind === "REPAY"
                    ? `Reduces my debt to ${selectedDebtPartyName} by ${formatRupiah(effectiveDebtAmount)}.`
                    : `Adds ${formatRupiah(effectiveDebtAmount)} to my debt to ${selectedDebtPartyName}.`
                  : "Enter a name to link this transaction."}
              </p>
            </div>
          )}
        </div>

        <div
          className={
            type === "TRANSFER" && !hideSourceWallet && !hideTargetWallet
              ? "grid grid-cols-2 gap-2.5"
              : ""
          }
        >
          {hideSourceWallet ? (
            type === "EXPENSE" ? (
              <p className="rounded-lg border border-dashed border-[var(--control)] bg-[var(--ground)] px-3 py-2.5 text-xs text-[var(--muted)]">
                Paid using{" "}
                <span className="font-medium text-[var(--text)]">
                  {selectedDebtPartyName || "this person"}
                </span>
                &apos;s money. No wallet balance will be deducted.
              </p>
            ) : null
          ) : (
            <div>
              <label
                htmlFor={`${formId}-wallet`}
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                {type === "TRANSFER"
                  ? "From wallet"
                  : type === "INCOME"
                    ? "Destination wallet"
                    : "Wallet"}
              </label>
              <select
                id={`${formId}-wallet`}
                name="walletId"
                required
                value={walletId}
                onChange={(e) => {
                  const next = e.target.value;
                  setWalletId(next);
                  if (next === targetWalletId) {
                    const other = wallets.find((w) => w.id !== next);
                    setTargetWalletId(other?.id ?? "");
                  }
                }}
                aria-describedby={`${formId}-wallet-bal`}
                className={inputClass}
              >
                {wallets.map((w) => {
                  const disabledOpt =
                    type !== "INCOME" &&
                    w.isLocked &&
                    w.id !== initialTx?.walletId;
                  return (
                    <option
                      key={w.id}
                      value={w.id}
                      disabled={disabledOpt}
                      className={
                        disabledOpt
                          ? "bg-[var(--surface)] text-[var(--faint)]"
                          : optionClass
                      }
                    >
                      {w.name}
                      {w.isLocked ? " (Locked)" : ""}
                    </option>
                  );
                })}
              </select>
              {initialTx?.walletDeleted && (
                <span className="mt-1 block text-xs text-[var(--warning)]">
                  Original wallet &quot;{initialTx.walletName}&quot; was deleted.
                </span>
              )}
              {sourceWallet && (
                <span
                  id={`${formId}-wallet-bal`}
                  className={`num mt-1 block text-xs ${
                    exceedsBalance || sourceLockedForOutflow
                      ? "text-[var(--negative)]"
                      : "text-[var(--muted)]"
                  }`}
                >
                  Available: {formatRupiah(Math.max(0, effectiveAvailable))}
                </span>
              )}
            </div>
          )}

          {type === "TRANSFER" && !hideTargetWallet && (
            <div>
              <label
                htmlFor={`${formId}-target`}
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                To wallet
              </label>
              {!hideSourceWallet && wallets.length < 2 ? (
                <div className="rounded-lg border border-dashed border-[var(--control)] px-3 py-2 text-xs text-[var(--muted)]">
                  Need at least 2 active wallets.{" "}
                  <Link
                    href="/finance/wallets"
                    onClick={onClose}
                    className="text-[var(--text)] underline"
                  >
                    Manage wallets
                  </Link>
                </div>
              ) : (
                <select
                  id={`${formId}-target`}
                  name="targetWalletId"
                  required
                  value={resolvedTargetWalletId}
                  onChange={(e) => setTargetWalletId(e.target.value)}
                  className={inputClass}
                >
                  {targetWalletCandidates.map((w) => (
                    <option key={w.id} value={w.id} className={optionClass}>
                      {w.name}
                      {w.isLocked ? " (Locked)" : ""}
                    </option>
                  ))}
                </select>
              )}
              {hideSourceWallet && (
                <span className="mt-1 block text-xs text-[var(--muted)]">
                  From {selectedDebtPartyName || "this person"} (adds to your
                  debt)
                </span>
              )}
            </div>
          )}

          {type === "TRANSFER" && hideTargetWallet && (
            <p className="mt-2.5 rounded-lg border border-dashed border-[var(--control)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--muted)]">
              Paid to{" "}
              <span className="font-medium text-[var(--text)]">
                {selectedDebtPartyName || "this person"}
              </span>{" "}
              to reduce your debt.
            </p>
          )}
        </div>

        {type === "EXPENSE" && sourceWallet && shortfall > 0 && (
          <div className="space-y-3 rounded-xl border border-[var(--control)] bg-[var(--ground)] p-3">
            <label
              htmlFor={`${formId}-cover-toggle`}
              className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--text)]"
            >
              <input
                id={`${formId}-cover-toggle`}
                type="checkbox"
                checked={coverEnabled}
                onChange={(e) => {
                  setCoverEnabled(e.target.checked);
                  setError(null);
                }}
                aria-describedby={`${formId}-cover-desc`}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border border-[var(--control)] bg-[var(--surface)] accent-[var(--text)]"
              />
              <span>
                <span className="font-medium">Cover shortfall from another wallet</span>
                <span
                  id={`${formId}-cover-desc`}
                  className="num mt-0.5 block text-xs text-[var(--muted)]"
                >
                  Shortfall: {formatRupiah(shortfall)}
                  {effectiveCurrentBalance < sourceWallet.minBalance
                    ? ` (includes ${formatRupiah(sourceWallet.minBalance)} min hold)`
                    : ""}
                </span>
              </span>
            </label>

            {coverEnabled &&
              (unlockedCoverCandidates.length === 0 ? (
                <p className="text-xs text-[var(--warning)]">
                  No other unlocked wallet is available to cover this expense.
                </p>
              ) : (
                <div className="space-y-2.5 border-t border-[var(--border)] pt-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`${formId}-cover-wallet`}
                        className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                      >
                        Cover from wallet
                      </label>
                      <select
                        id={`${formId}-cover-wallet`}
                        name="coverFromWalletId"
                        value={resolvedCoverWalletId}
                        onChange={(e) => setCoverWalletId(e.target.value)}
                        aria-describedby={`${formId}-cover-bal`}
                        className={inputClass}
                      >
                        {coverCandidates.map((w) => {
                          const avail = getCoverBaseAvailable(w);
                          const disabledOpt = w.isLocked || avail < shortfall;
                          return (
                            <option
                              key={w.id}
                              value={w.id}
                              disabled={disabledOpt}
                              className={
                                disabledOpt
                                  ? "bg-[var(--surface)] text-[var(--faint)]"
                                  : optionClass
                              }
                            >
                              {w.name} — Avail {formatRupiah(Math.max(0, avail))}
                              {w.isLocked ? " (Locked)" : ""}
                            </option>
                          );
                        })}
                      </select>
                      {coverWallet && (
                        <span
                          id={`${formId}-cover-bal`}
                          className={`num mt-1 block text-xs ${
                            coverHasEnough
                              ? "text-[var(--muted)]"
                              : "text-[var(--negative)]"
                          }`}
                        >
                          Available: {formatRupiah(Math.max(0, coverBaseAvailable))}
                        </span>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`${formId}-cover-fee`}
                        className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
                      >
                        Transfer fee
                      </label>
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--muted)]"
                        >
                          Rp
                        </span>
                        <input
                          id={`${formId}-cover-fee`}
                          name="coverFeeAmount"
                          type="text"
                          inputMode="numeric"
                          value={coverFeeRaw}
                          onChange={(e) =>
                            setCoverFeeRaw(formatRupiahInput(e.target.value))
                          }
                          placeholder="0"
                          className={`num ${inputClass} pl-9`}
                        />
                      </div>
                    </div>
                  </div>

                  {coverWallet && (
                    <p className="num text-xs text-[var(--muted)]">
                      Will transfer{" "}
                      <span className="font-medium text-[var(--text)]">
                        {formatRupiah(shortfall)}
                      </span>
                      {coverFeeAmount > 0
                        ? ` (+ ${formatRupiah(coverFeeAmount)} fee)`
                        : ""}{" "}
                      from{" "}
                      <span className="text-[var(--text)]">
                        {coverWallet.name}
                      </span>{" "}
                      to{" "}
                      <span className="text-[var(--text)]">
                        {sourceWallet.name}
                      </span>
                      , then record{" "}
                      <span className="text-[var(--text)]">
                        {title.trim() || "this expense"}
                      </span>
                      .
                    </p>
                  )}
                </div>
              ))}
          </div>
        )}

        {type !== "TRANSFER" && (
          <div>
            <label
              htmlFor={`${formId}-category`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Category
            </label>
            {filteredCategories.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--control)] px-3 py-2 text-xs text-[var(--muted)]">
                No {type.toLowerCase()} categories yet.{" "}
                <Link
                  href="/finance/categories"
                  onClick={onClose}
                  className="text-[var(--text)] underline"
                >
                  Create category
                </Link>
              </div>
            ) : (
              <select
                id={`${formId}-category`}
                name="categoryId"
                required
                value={resolvedCategoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  if (confirmingBigPurchase) setConfirmingBigPurchase(false);
                }}
                className={inputClass}
              >
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id} className={optionClass}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label
              htmlFor={`${formId}-title`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              {type === "TRANSFER"
                ? "Description (optional)"
                : "Item / description"}
            </label>
            <input
              id={`${formId}-title`}
              name="title"
              required={type !== "TRANSFER"}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === "EXPENSE"
                  ? "e.g. Token PLN Desember"
                  : type === "INCOME"
                    ? "e.g. Gaji bulan Desember"
                    : "e.g. Alokasi tagihan listrik"
              }
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor={`${formId}-date`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Date
            </label>
            <input
              id={`${formId}-date`}
              name="activeDate"
              type="date"
              required
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className={`num ${inputClass}`}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-note`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Note (optional)
          </label>
          <input
            id={`${formId}-note`}
            name="note"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Additional details"
            className={inputClass}
          />
        </div>

        {confirmingBigPurchase && txTimeCost && (
          <div
            role="alert"
            aria-live="polite"
            className="space-y-1 rounded-xl border border-[var(--warning)] bg-[var(--pill-warning-bg)] px-3.5 py-2.5 text-xs text-[var(--pill-warning-ink)]"
          >
            <p className="font-medium">
              This non-essential expense costs{" "}
              <span className="num">{formatLifeDuration(txTimeCost.days)}</span>{" "}
              of your survival time
              {txTimeCost.workHours !== null
                ? ` (${txTimeCost.workHours.toFixed(1)}h work)`
                : ""}
              .
            </p>
            <p className="text-[var(--muted)]">
              Click &quot;Save anyway&quot; to confirm, or adjust the amount.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              if (confirmingBigPurchase) setConfirmingBigPurchase(false);
              else onClose();
            }}
          >
            {confirmingBigPurchase ? "Back" : "Cancel"}
          </Button>
          <Button
            type="submit"
            disabled={
              isPending ||
              (!hideSourceWallet && !walletId) ||
              (type !== "TRANSFER" && filteredCategories.length === 0) ||
              (type === "TRANSFER" &&
                !hideTargetWallet &&
                !resolvedTargetWalletId) ||
              (type === "TRANSFER" &&
                !hideSourceWallet &&
                !hideTargetWallet &&
                wallets.length < 2) ||
              (usingAutoCover && (!coverWallet || !coverHasEnough))
            }
          >
            {confirmingBigPurchase
              ? "Save anyway"
              : initialTx
                ? "Save changes"
                : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

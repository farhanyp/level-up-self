"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import type {
  DebtPartyOptionDTO,
  FinanceCategoryDTO,
  FinanceTransactionDTO,
  WalletDTO,
} from "@/lib/cached-queries";
import { computeAutoCoverShortfall } from "@/lib/finance-analytics";
import {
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
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import {
  INPUT_CLASS,
  OPTION_CLASS,
  RupiahInput,
} from "@/components/ui/form-controls";
import { Modal } from "@/components/ui/modal";
import { AutoCoverSection } from "./transaction-form/auto-cover-section";
import { DebtLinkSection } from "./transaction-form/debt-link-section";
import { WalletFields } from "./transaction-form/wallet-fields";

const TYPE_LABELS: Record<TransactionTypeValue, string> = {
  EXPENSE: "Pengeluaran",
  INCOME: "Pemasukan",
  TRANSFER: "Transfer",
};

export function TransactionFormModal({
  initialTx,
  defaultType = "EXPENSE",
  activeDate,
  wallets,
  categories,
  debtParties = [],
  onClose,
}: {
  initialTx?: FinanceTransactionDTO | null;
  defaultType?: TransactionTypeValue;
  activeDate: string;
  wallets: WalletDTO[];
  categories: FinanceCategoryDTO[];
  debtParties?: DebtPartyOptionDTO[];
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
    if (
      initialTx?.walletId &&
      wallets.some((w) => w.id === initialTx.walletId)
    ) {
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
  const [isPending, startTransition] = useTransition();

  const filteredCategories = categories.filter((c) => c.type === type);
  const resolvedCategoryId = filteredCategories.some((c) => c.id === categoryId)
    ? categoryId
    : filteredCategories[0]?.id ?? "";

  const sourceWallet = wallets.find((w) => w.id === walletId);
  const amount = parseRupiahToNumber(amountRaw);
  const isCreatingDebtParty = debtPartyChoice === "__new__";
  const hasDebtPerson = debtPartyChoice !== "";
  const hideSourceWallet =
    (type === "EXPENSE" || type === "TRANSFER") &&
    hasDebtPerson &&
    debtKind === "ADD";
  const hideTargetWallet =
    type === "TRANSFER" && hasDebtPerson && debtKind === "REPAY";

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
  const totalOutflow =
    type === "INCOME" || hideSourceWallet ? 0 : amount + feeAmount;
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

  const handleWalletIdChange = (next: string) => {
    setWalletId(next);
    if (next === targetWalletId) {
      const other = wallets.find((w) => w.id !== next);
      setTargetWalletId(other?.id ?? "");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (amount < 1) {
      setError("Nominal minimal Rp 1.");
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
      setError("Isi nama orang / pihak baru.");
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
          err instanceof Error ? err.message : "Gagal menyimpan transaksi."
        );
      }
    });
  };

  return (
    <Modal
      title={initialTx ? "Ubah transaksi" : "Catat transaksi"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AlertBanner compact>{error}</AlertBanner>}

        <div
          role="group"
          aria-label="Jenis transaksi"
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
              Nominal
            </label>
            <RupiahInput
              id={`${formId}-amount`}
              name="amount"
              required
              value={amountRaw}
              onValueChange={setAmountRaw}
              placeholder="50.000"
              aria-describedby={`${formId}-amount-preview`}
            />
            <span
              id={`${formId}-amount-preview`}
              className="num mt-1 block text-xs text-[var(--muted)]"
            >
              {formatRupiah(amount)}
            </span>
          </div>

          {type === "TRANSFER" && !hideSourceWallet && (
            <div>
              <label
                htmlFor={`${formId}-fee`}
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Biaya admin (opsional)
              </label>
              <RupiahInput
                id={`${formId}-fee`}
                name="feeAmount"
                value={feeRaw}
                onValueChange={setFeeRaw}
                placeholder="0"
              />
              <span className="num mt-1 block text-xs text-[var(--muted)]">
                {formatRupiah(feeAmount)}
              </span>
            </div>
          )}
        </div>

        <DebtLinkSection
          formId={formId}
          debtParties={debtParties}
          initialDebtEntry={initialTx?.debtEntry}
          debtPartyChoice={debtPartyChoice}
          onDebtPartyChoiceChange={setDebtPartyChoice}
          debtKind={debtKind}
          onDebtKindChange={setDebtKind}
          newDebtPartyName={newDebtPartyName}
          onNewDebtPartyNameChange={setNewDebtPartyName}
          debtAmountRaw={debtAmountRaw}
          onDebtAmountRawChange={setDebtAmountRaw}
          amountRaw={amountRaw}
          selectedDebtPartyName={selectedDebtPartyName}
          effectiveDebtAmount={effectiveDebtAmount}
          onClearError={() => {
            if (error) setError(null);
          }}
        />

        <WalletFields
          formId={formId}
          type={type}
          wallets={wallets}
          initialTx={initialTx}
          walletId={walletId}
          onWalletIdChange={handleWalletIdChange}
          targetWalletCandidates={targetWalletCandidates}
          resolvedTargetWalletId={resolvedTargetWalletId}
          onTargetWalletIdChange={setTargetWalletId}
          hideSourceWallet={hideSourceWallet}
          hideTargetWallet={hideTargetWallet}
          sourceWallet={sourceWallet}
          effectiveAvailable={effectiveAvailable}
          exceedsBalance={exceedsBalance}
          sourceLockedForOutflow={sourceLockedForOutflow}
          selectedDebtPartyName={selectedDebtPartyName}
          onCloseModal={onClose}
        />

        {type === "EXPENSE" && sourceWallet && shortfall > 0 && (
          <AutoCoverSection
            formId={formId}
            sourceWallet={sourceWallet}
            effectiveCurrentBalance={effectiveCurrentBalance}
            shortfall={shortfall}
            coverEnabled={coverEnabled}
            onCoverEnabledChange={(enabled) => {
              setCoverEnabled(enabled);
              setError(null);
            }}
            coverCandidates={coverCandidates}
            unlockedCoverCount={unlockedCoverCandidates.length}
            resolvedCoverWalletId={resolvedCoverWalletId}
            onCoverWalletIdChange={setCoverWalletId}
            getCoverBaseAvailable={getCoverBaseAvailable}
            coverWallet={coverWallet}
            coverBaseAvailable={coverBaseAvailable}
            coverHasEnough={coverHasEnough}
            coverFeeRaw={coverFeeRaw}
            onCoverFeeRawChange={setCoverFeeRaw}
            coverFeeAmount={coverFeeAmount}
            title={title}
          />
        )}

        {type !== "TRANSFER" && (
          <div>
            <label
              htmlFor={`${formId}-category`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Kategori
            </label>
            {filteredCategories.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--control)] px-3 py-2 text-xs text-[var(--muted)]">
                Belum ada kategori{" "}
                {type === "INCOME" ? "pemasukan" : "pengeluaran"}.{" "}
                <Link
                  href="/finance/categories"
                  onClick={onClose}
                  className="text-[var(--text)] underline"
                >
                  Buat kategori
                </Link>
              </div>
            ) : (
              <select
                id={`${formId}-category`}
                name="categoryId"
                required
                value={resolvedCategoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={INPUT_CLASS}
              >
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id} className={OPTION_CLASS}>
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
                ? "Keterangan (opsional)"
                : "Nama / keterangan"}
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
                  ? "cth. Token PLN Desember"
                  : type === "INCOME"
                    ? "cth. Gaji bulan Desember"
                    : "cth. Alokasi tagihan listrik"
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label
              htmlFor={`${formId}-date`}
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Tanggal
            </label>
            <input
              id={`${formId}-date`}
              name="activeDate"
              type="date"
              required
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className={`num ${INPUT_CLASS}`}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-note`}
            className="mb-1.5 block text-sm font-medium text-[var(--text)]"
          >
            Catatan (opsional)
          </label>
          <input
            id={`${formId}-note`}
            name="note"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Detail tambahan"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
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
            {initialTx ? "Simpan perubahan" : "Simpan"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

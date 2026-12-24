import type { Prisma } from "@/generated/prisma/client";
import { computeDebtPartyBalances } from "@/lib/finance-analytics";
import type {
  DebtEntryKindValue,
  ParsedCreateDebtEntryInput,
  ParsedCreateDebtPartyInput,
  ParsedUpdateDebtPartyInput,
} from "@/lib/finance-schemas";
import { getActiveDate } from "@/lib/quest-dates";
import {
  createDebtEntryRecord,
  createDebtPartyRecord,
  deleteDebtEntryByTransactionId,
  deleteDebtEntryForUser,
  deleteDebtPartyRecord,
  findAllDebtPartiesWithEntries,
  findDebtPartyByIdForUser,
  findDebtPartyByNameForUser,
  updateDebtPartyRecord,
} from "@/repositories/finance.repository";
import { findUserProfile } from "@/repositories/user.repository";

export interface DebtPartyOptionDTO {
  id: string;
  name: string;
}

export interface DebtEntryDTO {
  id: string;
  partyId: string;
  transactionId: string | null;
  kind: DebtEntryKindValue;
  amount: number;
  title: string;
  note: string | null;
  activeDate: string;
}

export interface DebtPartyDTO {
  id: string;
  name: string;
  note: string | null;
  isArchived: boolean;
  totalAdded: number;
  totalRepaid: number;
  netBalance: number;
  entryCount: number;
  entries: DebtEntryDTO[];
}

export interface FinanceDebtsPageDTO {
  activeDate: string;
  totalOwedToMe: number;
  totalYouOwe: number;
  openPartiesCount: number;
  parties: DebtPartyDTO[];
}

/**
 * Creates, updates, or removes the DebtEntry linked to a FinanceTransaction
 * inside an active database transaction. Tracks your own debt (payable):
 * `ADD` increases what you owe them (default); `REPAY` reduces it.
 */
export async function syncTransactionDebtTx(
  tx: Prisma.TransactionClient,
  input: {
    userId: string;
    transactionId: string;
    txAmount: number;
    title: string;
    note: string | null;
    activeDate: string;
    debtPartyId?: string | null;
    newDebtPartyName?: string;
    debtKind?: DebtEntryKindValue;
    debtAmount?: number | null;
  }
) {
  const newName = input.newDebtPartyName?.trim() ?? "";
  if (!input.debtPartyId && !newName) {
    await deleteDebtEntryByTransactionId(input.transactionId, input.userId, tx);
    return;
  }

  let partyId: string;
  if (input.debtPartyId) {
    const party = await findDebtPartyByIdForUser(
      input.debtPartyId,
      input.userId,
      tx
    );
    partyId = party.id;
  } else {
    const existing = await findDebtPartyByNameForUser(newName, input.userId, tx);
    if (existing) {
      partyId = existing.id;
    } else {
      const created = await createDebtPartyRecord(
        { userId: input.userId, name: newName },
        tx
      );
      partyId = created.id;
    }
  }

  const kind: DebtEntryKindValue = input.debtKind ?? "ADD";
  const amount = BigInt(input.debtAmount ?? input.txAmount);

  await deleteDebtEntryByTransactionId(input.transactionId, input.userId, tx);
  await createDebtEntryRecord(
    {
      userId: input.userId,
      partyId,
      transactionId: input.transactionId,
      kind,
      amount,
      title: input.title,
      note: input.note,
      activeDate: input.activeDate,
    },
    tx
  );
}

export async function resolveDebtPartyLabelTx(
  tx: Prisma.TransactionClient,
  userId: string,
  debtPartyId?: string | null,
  newDebtPartyName?: string
): Promise<string | null> {
  if (debtPartyId) {
    const party = await findDebtPartyByIdForUser(debtPartyId, userId, tx);
    return party.name;
  }
  const trimmed = newDebtPartyName?.trim() ?? "";
  return trimmed || null;
}

export async function createDebtParty(
  userId: string,
  data: ParsedCreateDebtPartyInput
) {
  const existing = await findDebtPartyByNameForUser(data.name, userId);
  if (existing) {
    throw new Error(`Nama "${data.name}" sudah ada di daftar hutang.`);
  }
  return createDebtPartyRecord({
    userId,
    name: data.name,
    note: data.note || null,
  });
}

export async function updateDebtParty(
  userId: string,
  data: ParsedUpdateDebtPartyInput
) {
  await findDebtPartyByIdForUser(data.id, userId);
  const conflict = await findDebtPartyByNameForUser(data.name, userId);
  if (conflict && conflict.id !== data.id) {
    throw new Error(`Nama "${data.name}" sudah digunakan.`);
  }
  return updateDebtPartyRecord(data.id, userId, {
    name: data.name,
    note: data.note || null,
  });
}

export async function archiveDebtParty(userId: string, partyId: string) {
  await findDebtPartyByIdForUser(partyId, userId);
  return updateDebtPartyRecord(partyId, userId, { isArchived: true });
}

export async function restoreDebtParty(userId: string, partyId: string) {
  await findDebtPartyByIdForUser(partyId, userId);
  return updateDebtPartyRecord(partyId, userId, { isArchived: false });
}

export async function deleteDebtParty(userId: string, partyId: string) {
  await findDebtPartyByIdForUser(partyId, userId);
  return deleteDebtPartyRecord(partyId, userId);
}

export async function createDebtEntry(
  userId: string,
  data: ParsedCreateDebtEntryInput
) {
  const [party, user] = await Promise.all([
    findDebtPartyByIdForUser(data.partyId, userId),
    findUserProfile(userId),
  ]);
  const activeDate =
    data.activeDate ??
    getActiveDate(new Date(), user.timezone, user.dailyResetHour);
  return createDebtEntryRecord({
    userId,
    partyId: party.id,
    transactionId: null,
    kind: data.kind,
    amount: BigInt(data.amount),
    title: data.title,
    note: data.note || null,
    activeDate,
  });
}

export async function deleteDebtEntry(userId: string, entryId: string) {
  return deleteDebtEntryForUser(entryId, userId);
}

export async function getFinanceDebtsData(
  userId: string,
  activeDate: string
): Promise<FinanceDebtsPageDTO> {
  const rows = await findAllDebtPartiesWithEntries(userId);
  const flatEntries = rows.flatMap((p) =>
    p.entries.map((e) => ({
      partyId: p.id,
      kind: e.kind as DebtEntryKindValue,
      amount: Number(e.amount),
      isArchivedParty: p.isArchived,
    }))
  );
  const balances = computeDebtPartyBalances(
    rows.map((p) => p.id),
    flatEntries
  );

  const parties: DebtPartyDTO[] = rows.map((p) => {
    const summary = balances.byPartyId.get(p.id) ?? {
      totalAdded: 0,
      totalRepaid: 0,
      netBalance: 0,
    };
    return {
      id: p.id,
      name: p.name,
      note: p.note,
      isArchived: p.isArchived,
      totalAdded: summary.totalAdded,
      totalRepaid: summary.totalRepaid,
      netBalance: summary.netBalance,
      entryCount: p.entries.length,
      entries: p.entries.map((e) => ({
        id: e.id,
        partyId: e.partyId,
        transactionId: e.transactionId,
        kind: e.kind as DebtEntryKindValue,
        amount: Number(e.amount),
        title: e.title,
        note: e.note,
        activeDate: e.activeDate,
      })),
    };
  });

  return {
    activeDate,
    totalOwedToMe: balances.totalOwedToMe,
    totalYouOwe: balances.totalYouOwe,
    openPartiesCount: balances.openPartiesCount,
    parties,
  };
}

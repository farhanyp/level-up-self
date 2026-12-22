"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { auth } from "@/lib/auth";
import {
  createDebtEntrySchema,
  createDebtPartySchema,
  createFinanceCategorySchema,
  createTransactionSchema,
  createWalletSchema,
  updateDebtPartySchema,
  updateFinanceCategorySchema,
  updateTransactionSchema,
  updateWalletSchema,
  type CreateDebtEntryInput,
  type CreateDebtPartyInput,
  type CreateFinanceCategoryInput,
  type CreateTransactionInput,
  type CreateWalletInput,
  type UpdateDebtPartyInput,
  type UpdateFinanceCategoryInput,
  type UpdateTransactionInput,
  type UpdateWalletInput,
} from "@/lib/finance-schemas";
import {
  archiveDebtParty,
  archiveFinanceCategory,
  archiveWallet,
  createDebtEntry,
  createDebtParty,
  createFinanceCategory,
  createTransaction,
  createWallet,
  deleteDebtEntry,
  deleteDebtParty,
  deleteFinanceCategory,
  deleteTransaction,
  deleteWallet,
  restoreDebtParty,
  restoreFinanceCategory,
  restoreWallet,
  toggleWalletLock,
  updateDebtParty,
  updateFinanceCategory,
  updateTransaction,
  updateWallet,
} from "@/services/finance.service";

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user;
}

function revalidateFinance(userId: string) {
  updateTag(`finance-${userId}`);
}

export async function createWalletAction(input: CreateWalletInput) {
  const user = await requireUser();
  const data = createWalletSchema.parse(input);
  await createWallet(user.id, data);
  revalidateFinance(user.id);
}

export async function updateWalletAction(input: UpdateWalletInput) {
  const user = await requireUser();
  const data = updateWalletSchema.parse(input);
  await updateWallet(user.id, data);
  revalidateFinance(user.id);
}

export async function toggleWalletLockAction(walletId: string) {
  const user = await requireUser();
  await toggleWalletLock(user.id, walletId);
  revalidateFinance(user.id);
}

export async function archiveWalletAction(walletId: string) {
  const user = await requireUser();
  await archiveWallet(user.id, walletId);
  revalidateFinance(user.id);
}

export async function restoreWalletAction(walletId: string) {
  const user = await requireUser();
  await restoreWallet(user.id, walletId);
  revalidateFinance(user.id);
}

export async function deleteWalletAction(walletId: string) {
  const user = await requireUser();
  await deleteWallet(user.id, walletId);
  revalidateFinance(user.id);
}

export async function createFinanceCategoryAction(
  input: CreateFinanceCategoryInput
) {
  const user = await requireUser();
  const data = createFinanceCategorySchema.parse(input);
  await createFinanceCategory(user.id, data);
  revalidateFinance(user.id);
}

export async function updateFinanceCategoryAction(
  input: UpdateFinanceCategoryInput
) {
  const user = await requireUser();
  const data = updateFinanceCategorySchema.parse(input);
  await updateFinanceCategory(user.id, data);
  revalidateFinance(user.id);
}

export async function archiveFinanceCategoryAction(categoryId: string) {
  const user = await requireUser();
  await archiveFinanceCategory(user.id, categoryId);
  revalidateFinance(user.id);
}

export async function restoreFinanceCategoryAction(categoryId: string) {
  const user = await requireUser();
  await restoreFinanceCategory(user.id, categoryId);
  revalidateFinance(user.id);
}

export async function deleteFinanceCategoryAction(categoryId: string) {
  const user = await requireUser();
  await deleteFinanceCategory(user.id, categoryId);
  revalidateFinance(user.id);
}

export async function createTransactionAction(input: CreateTransactionInput) {
  const user = await requireUser();
  const data = createTransactionSchema.parse(input);
  await createTransaction(user.id, data);
  revalidateFinance(user.id);
}

export async function updateTransactionAction(input: UpdateTransactionInput) {
  const user = await requireUser();
  const data = updateTransactionSchema.parse(input);
  await updateTransaction(user.id, data);
  revalidateFinance(user.id);
}

export async function deleteTransactionAction(txId: string) {
  const user = await requireUser();
  await deleteTransaction(user.id, txId);
  revalidateFinance(user.id);
}

export async function createDebtPartyAction(input: CreateDebtPartyInput) {
  const user = await requireUser();
  const data = createDebtPartySchema.parse(input);
  await createDebtParty(user.id, data);
  revalidateFinance(user.id);
}

export async function updateDebtPartyAction(input: UpdateDebtPartyInput) {
  const user = await requireUser();
  const data = updateDebtPartySchema.parse(input);
  await updateDebtParty(user.id, data);
  revalidateFinance(user.id);
}

export async function archiveDebtPartyAction(partyId: string) {
  const user = await requireUser();
  await archiveDebtParty(user.id, partyId);
  revalidateFinance(user.id);
}

export async function restoreDebtPartyAction(partyId: string) {
  const user = await requireUser();
  await restoreDebtParty(user.id, partyId);
  revalidateFinance(user.id);
}

export async function deleteDebtPartyAction(partyId: string) {
  const user = await requireUser();
  await deleteDebtParty(user.id, partyId);
  revalidateFinance(user.id);
}

export async function createDebtEntryAction(input: CreateDebtEntryInput) {
  const user = await requireUser();
  const data = createDebtEntrySchema.parse(input);
  await createDebtEntry(user.id, data);
  revalidateFinance(user.id);
}

export async function deleteDebtEntryAction(entryId: string) {
  const user = await requireUser();
  await deleteDebtEntry(user.id, entryId);
  revalidateFinance(user.id);
}

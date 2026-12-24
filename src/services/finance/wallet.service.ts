import type {
  ParsedCreateWalletInput,
  ParsedUpdateWalletInput,
} from "@/lib/finance-schemas";
import { prisma } from "@/lib/prisma";
import {
  createWalletRecord,
  deleteWalletRecord,
  findWalletByIdForUser,
  snapshotWalletNamesOnTransactions,
  updateWalletRecord,
} from "@/repositories/finance.repository";
import {
  assertWalletsValidAfterMutationTx,
  getWalletBalancesMapTx,
} from "./shared";

export async function createWallet(
  userId: string,
  data: ParsedCreateWalletInput
) {
  return prisma.$transaction(async (tx) => {
    return createWalletRecord(
      {
        userId,
        name: data.name,
        type: data.type,
        description: data.description || null,
        initialBalance: BigInt(data.initialBalance),
        minBalance: BigInt(data.minBalance),
        monthlyTarget:
          data.monthlyTarget != null ? BigInt(data.monthlyTarget) : null,
        isLocked: data.isLocked,
        includeInTotal: data.includeInTotal,
      },
      tx
    );
  });
}

export async function updateWallet(
  userId: string,
  data: ParsedUpdateWalletInput
) {
  return prisma.$transaction(async (tx) => {
    const existing = await findWalletByIdForUser(data.id, userId, tx);
    const { byWalletId: beforeMap } = await getWalletBalancesMapTx(tx, userId, [
      data.id,
    ]);
    const prevBalance = beforeMap.get(data.id)?.currentBalance ?? 0;

    await updateWalletRecord(
      data.id,
      userId,
      {
        name: data.name,
        type: data.type,
        description: data.description || null,
        initialBalance: BigInt(data.initialBalance),
        minBalance: BigInt(data.minBalance),
        monthlyTarget:
          data.monthlyTarget != null ? BigInt(data.monthlyTarget) : null,
        isLocked: data.isLocked,
        includeInTotal: data.includeInTotal,
      },
      tx
    );

    if (data.name !== existing.name) {
      await snapshotWalletNamesOnTransactions(userId, data.id, data.name, tx);
    }

    const initialLowered =
      data.initialBalance < Number(existing.initialBalance);
    const wasAboveMin = prevBalance >= Number(existing.minBalance);

    await assertWalletsValidAfterMutationTx(tx, userId, [
      {
        walletId: data.id,
        requireMinBalance: initialLowered && wasAboveMin,
        prevBalance,
      },
    ]);
  });
}

export async function toggleWalletLock(userId: string, walletId: string) {
  return prisma.$transaction(async (tx) => {
    const wallet = await findWalletByIdForUser(walletId, userId, tx);
    await updateWalletRecord(
      walletId,
      userId,
      { isLocked: !wallet.isLocked },
      tx
    );
  });
}

export async function archiveWallet(userId: string, walletId: string) {
  await findWalletByIdForUser(walletId, userId);
  return updateWalletRecord(walletId, userId, { isArchived: true });
}

export async function restoreWallet(userId: string, walletId: string) {
  await findWalletByIdForUser(walletId, userId);
  return updateWalletRecord(walletId, userId, { isArchived: false });
}

/**
 * Deletes a wallet while preserving all related transactions and their historical
 * wallet name snapshots (`ON DELETE SET NULL` in PostgreSQL).
 */
export async function deleteWallet(userId: string, walletId: string) {
  return prisma.$transaction(async (tx) => {
    const wallet = await findWalletByIdForUser(walletId, userId, tx);
    await snapshotWalletNamesOnTransactions(userId, walletId, wallet.name, tx);
    await deleteWalletRecord(walletId, userId, tx);
  });
}

import type { LifetimeWalletRoleType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { DbClient } from "./user.repository";

export function findLifetimeProfile(userId: string, db: DbClient = prisma) {
  return db.lifetimeProfile.findUnique({
    where: { userId },
  });
}

export function upsertLifetimeProfile(
  userId: string,
  data: {
    monthlyIncome: bigint | null;
    monthlyWorkHours: number | null;
    bigPurchaseDays: number;
  },
  db: DbClient = prisma
) {
  return db.lifetimeProfile.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
}

export function findLifetimeWalletRoles(userId: string, db: DbClient = prisma) {
  return db.lifetimeWalletRole.findMany({
    where: { userId },
  });
}

export function upsertLifetimeWalletRole(
  userId: string,
  walletId: string,
  role: LifetimeWalletRoleType,
  db: DbClient = prisma
) {
  return db.lifetimeWalletRole.upsert({
    where: { walletId },
    create: { userId, walletId, role },
    update: { role },
  });
}

export function deleteLifetimeWalletRole(
  userId: string,
  walletId: string,
  db: DbClient = prisma
) {
  return db.lifetimeWalletRole.deleteMany({
    where: { userId, walletId },
  });
}

export function findSurvivalItems(userId: string, db: DbClient = prisma) {
  return db.survivalItem.findMany({
    where: { userId },
    include: { category: { select: { id: true, name: true } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export function findSurvivalItemByIdForUser(
  itemId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.survivalItem.findFirstOrThrow({
    where: { id: itemId, userId },
  });
}

export function createSurvivalItemRecord(
  data: Prisma.SurvivalItemUncheckedCreateInput,
  db: DbClient = prisma
) {
  return db.survivalItem.create({ data });
}

export function updateSurvivalItemRecord(
  itemId: string,
  userId: string,
  data: Prisma.SurvivalItemUncheckedUpdateManyInput,
  db: DbClient = prisma
) {
  return db.survivalItem.updateMany({
    where: { id: itemId, userId },
    data,
  });
}

export function deleteSurvivalItemRecord(
  itemId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.survivalItem.deleteMany({
    where: { id: itemId, userId },
  });
}

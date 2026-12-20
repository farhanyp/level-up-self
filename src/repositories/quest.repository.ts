import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { DbClient } from "./user.repository";

export function findActiveQuests(userId: string, db: DbClient = prisma) {
  return db.quest.findMany({
    where: { userId, isArchived: false },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export function findAllQuests(userId: string, db: DbClient = prisma) {
  return db.quest.findMany({
    where: { userId },
    orderBy: [{ isArchived: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export function findQuestByIdForUser(
  questId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.quest.findFirstOrThrow({ where: { id: questId, userId } });
}

export function createQuestRecord(
  data: Prisma.QuestUncheckedCreateInput,
  db: DbClient = prisma
) {
  return db.quest.create({ data });
}

export function updateQuestRecord(
  questId: string,
  userId: string,
  data: Prisma.QuestUpdateManyMutationInput,
  db: DbClient = prisma
) {
  return db.quest.updateMany({ where: { id: questId, userId }, data });
}

export function findQuestLogsByPeriods(
  userId: string,
  periodKeys: string[],
  db: DbClient = prisma
) {
  return db.questLog.findMany({
    where: { userId, periodKey: { in: periodKeys } },
    select: { questId: true, periodKey: true },
  });
}

export function findQuestLogsInDateRange(
  userId: string,
  gteDate: string,
  lteDate: string,
  db: DbClient = prisma
) {
  return db.questLog.findMany({
    where: {
      userId,
      periodKey: { gte: gteDate, lte: lteDate },
    },
    select: { questId: true, periodKey: true },
  });
}

export function findQuestLogUnique(
  questId: string,
  periodKey: string,
  db: DbClient = prisma
) {
  return db.questLog.findUnique({
    where: { questId_periodKey: { questId, periodKey } },
  });
}

export function createQuestLog(
  data: { questId: string; userId: string; periodKey: string },
  db: DbClient = prisma
) {
  return db.questLog.create({ data });
}

export function deleteQuestLog(id: string, db: DbClient = prisma) {
  return db.questLog.delete({ where: { id } });
}

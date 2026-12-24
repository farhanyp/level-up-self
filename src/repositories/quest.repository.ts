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
    include: {
      _count: {
        select: { logs: true, focusSessions: true, growthMetrics: true },
      },
    },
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

export async function snapshotQuestReferences(
  userId: string,
  questId: string,
  questTitle: string,
  db: DbClient = prisma
) {
  await Promise.all([
    db.questLog.updateMany({
      where: { userId, questId },
      data: { questTitleSnapshot: questTitle },
    }),
    db.focusSession.updateMany({
      where: { userId, questId, label: null },
      data: { label: questTitle },
    }),
  ]);
}

export function deleteQuestRecord(
  questId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.quest.deleteMany({ where: { id: questId, userId } });
}

export function findPreservedQuestLogs(
  userId: string,
  limit = 50,
  db: DbClient = prisma
) {
  return db.questLog.findMany({
    where: { userId, questId: null },
    orderBy: [{ periodKey: "desc" }, { completedAt: "desc" }],
    take: limit,
    select: {
      id: true,
      questTitleSnapshot: true,
      periodKey: true,
    },
  });
}

export async function findQuestLogsByPeriods(
  userId: string,
  periodKeys: string[],
  db: DbClient = prisma
): Promise<{ questId: string; periodKey: string }[]> {
  const rows = await db.questLog.findMany({
    where: { userId, questId: { not: null }, periodKey: { in: periodKeys } },
    select: { questId: true, periodKey: true },
  });
  return rows.filter(
    (r): r is { questId: string; periodKey: string } => r.questId !== null
  );
}

export async function findQuestLogsInDateRange(
  userId: string,
  gteDate: string,
  lteDate: string,
  db: DbClient = prisma
): Promise<{ questId: string; periodKey: string }[]> {
  const rows = await db.questLog.findMany({
    where: {
      userId,
      questId: { not: null },
      periodKey: { gte: gteDate, lte: lteDate },
    },
    select: { questId: true, periodKey: true },
  });
  return rows.filter(
    (r): r is { questId: string; periodKey: string } => r.questId !== null
  );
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

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { DbClient } from "./user.repository";

export function findActiveGrowthMetrics(userId: string, db: DbClient = prisma) {
  return db.growthMetric.findMany({
    where: { userId, isArchived: false },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { linkedQuest: { select: { id: true, title: true } } },
  });
}

export function findAllGrowthMetrics(userId: string, db: DbClient = prisma) {
  return db.growthMetric.findMany({
    where: { userId },
    orderBy: [{ isArchived: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      linkedQuest: { select: { id: true, title: true } },
      _count: { select: { logs: true } },
    },
  });
}

export function findGrowthMetricByIdForUser(
  metricId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.growthMetric.findFirstOrThrow({ where: { id: metricId, userId } });
}

export function findAutoLogGrowthMetricsForQuest(
  userId: string,
  questId: string,
  db: DbClient = prisma
) {
  return db.growthMetric.findMany({
    where: {
      userId,
      linkedQuestId: questId,
      autoLogFocus: true,
      isArchived: false,
    },
    select: { id: true },
  });
}

export function createGrowthMetricRecord(
  data: Prisma.GrowthMetricUncheckedCreateInput,
  db: DbClient = prisma
) {
  return db.growthMetric.create({ data });
}

export function updateGrowthMetricRecord(
  metricId: string,
  userId: string,
  data: Prisma.GrowthMetricUncheckedUpdateManyInput,
  db: DbClient = prisma
) {
  return db.growthMetric.updateMany({ where: { id: metricId, userId }, data });
}

export function snapshotGrowthMetricLogs(
  userId: string,
  metricId: string,
  metricTitle: string,
  metricUnit: string,
  db: DbClient = prisma
) {
  return db.growthLog.updateMany({
    where: { userId, metricId },
    data: {
      metricTitleSnapshot: metricTitle,
      metricUnitSnapshot: metricUnit,
    },
  });
}

export function deleteGrowthMetricRecord(
  metricId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.growthMetric.deleteMany({ where: { id: metricId, userId } });
}

export function findPreservedGrowthLogs(
  userId: string,
  limit = 50,
  db: DbClient = prisma
) {
  return db.growthLog.findMany({
    where: { userId, metricId: null },
    orderBy: [{ activeDate: "desc" }, { recordedAt: "desc" }],
    take: limit,
    select: {
      id: true,
      metricTitleSnapshot: true,
      metricUnitSnapshot: true,
      activeDate: true,
      value: true,
      note: true,
    },
  });
}

export async function findGrowthLogsForMetrics(
  userId: string,
  metricIds: string[],
  gteDate: string,
  lteDate: string,
  db: DbClient = prisma
) {
  if (metricIds.length === 0) return [];
  const rows = await db.growthLog.findMany({
    where: {
      userId,
      metricId: { in: metricIds },
      activeDate: { gte: gteDate, lte: lteDate },
    },
    orderBy: { activeDate: "asc" },
  });
  return rows.filter(
    (r): r is typeof r & { metricId: string } => r.metricId !== null
  );
}

export function findGrowthLogUnique(
  metricId: string,
  activeDate: string,
  db: DbClient = prisma
) {
  return db.growthLog.findUnique({
    where: { metricId_activeDate: { metricId, activeDate } },
  });
}

export function upsertGrowthLog(
  userId: string,
  metricId: string,
  activeDate: string,
  value: number,
  note: string | null,
  db: DbClient = prisma
) {
  return db.growthLog.upsert({
    where: { metricId_activeDate: { metricId, activeDate } },
    create: { userId, metricId, activeDate, value, note },
    update: { value, note, recordedAt: new Date() },
  });
}

export function deleteGrowthLogForUser(
  logId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.growthLog.deleteMany({ where: { id: logId, userId } });
}

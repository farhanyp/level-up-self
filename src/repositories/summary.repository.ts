import { prisma } from "@/lib/prisma";
import type { DbClient } from "./user.repository";

export function findDailySummary(
  userId: string,
  activeDate: string,
  db: DbClient = prisma
) {
  return db.dailySummary.findUnique({
    where: { userId_activeDate: { userId, activeDate } },
  });
}

export function upsertDailySummary(
  userId: string,
  activeDate: string,
  create: {
    dueCount?: number;
    completedCount?: number;
    focusMinutes?: number;
    isDailyClear?: boolean;
    isRestDay?: boolean;
  },
  update: {
    dueCount?: number;
    completedCount?: number;
    focusMinutes?: { increment: number } | number;
    isDailyClear?: boolean;
    isRestDay?: boolean;
  },
  db: DbClient = prisma
) {
  return db.dailySummary.upsert({
    where: { userId_activeDate: { userId, activeDate } },
    create: { userId, activeDate, ...create },
    update,
  });
}

export function findRecentSummaries(
  userId: string,
  lteDate: string,
  take = 400,
  db: DbClient = prisma
) {
  return db.dailySummary.findMany({
    where: { userId, activeDate: { lte: lteDate } },
    orderBy: { activeDate: "desc" },
    take,
    select: { activeDate: true, isDailyClear: true, isRestDay: true },
  });
}

export function findSummariesInRange(
  userId: string,
  gteDate: string,
  lteDate: string,
  db: DbClient = prisma
) {
  return db.dailySummary.findMany({
    where: { userId, activeDate: { gte: gteDate, lte: lteDate } },
    orderBy: { activeDate: "asc" },
  });
}

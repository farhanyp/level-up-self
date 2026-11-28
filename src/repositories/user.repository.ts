import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type DbClient = Prisma.TransactionClient | typeof prisma;

export function findUserProfile(userId: string, db: DbClient = prisma) {
  return db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      timezone: true,
      dailyResetHour: true,
      currentStreak: true,
      longestStreak: true,
    },
  });
}

export function findUserSchedulePrefs(userId: string, db: DbClient = prisma) {
  return db.user.findUnique({
    where: { id: userId },
    select: { timezone: true, dailyResetHour: true },
  });
}

export function updateUserPreferences(
  userId: string,
  data: { timezone: string; dailyResetHour: number },
  db: DbClient = prisma
) {
  return db.user.update({ where: { id: userId }, data });
}

export function updateUserStreak(
  userId: string,
  data: { currentStreak: number; longestStreak: number; lastClearDate?: string },
  db: DbClient = prisma
) {
  return db.user.update({ where: { id: userId }, data });
}

export function findUsersWithResetReminder(db: DbClient = prisma) {
  return db.user.findMany({
    where: { pushSubscriptions: { some: { notifyBeforeReset: true } } },
    select: { id: true, timezone: true, dailyResetHour: true },
  });
}

import { prisma } from "@/lib/prisma";
import type { DbClient } from "./user.repository";

export function findAllRunningFocusSessions(db: DbClient = prisma) {
  return db.focusSession.findMany({ where: { status: "RUNNING" } });
}

export function findRunningFocusForUser(userId: string, db: DbClient = prisma) {
  return db.focusSession.findFirst({
    where: { userId, status: "RUNNING" },
    orderBy: { startedAt: "desc" },
  });
}

export function findRunningFocusIdsForUser(userId: string, db: DbClient = prisma) {
  return db.focusSession.findMany({
    where: { userId, status: "RUNNING" },
    select: { id: true },
  });
}

export function cancelRunningFocusForUser(userId: string, db: DbClient = prisma) {
  return db.focusSession.updateMany({
    where: { userId, status: "RUNNING" },
    data: { status: "CANCELLED" },
  });
}

export function cancelFocusSessionById(
  sessionId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.focusSession.updateMany({
    where: { id: sessionId, userId, status: "RUNNING" },
    data: { status: "CANCELLED" },
  });
}

export function createFocusSessionRecord(
  data: {
    userId: string;
    questId: string | null;
    label: string | null;
    durationSec: number;
    startedAt: Date;
    endsAt: Date;
  },
  db: DbClient = prisma
) {
  return db.focusSession.create({ data: { ...data, status: "RUNNING" } });
}

export function findRecentFocusSessions(
  userId: string,
  limit = 10,
  db: DbClient = prisma
) {
  return db.focusSession.findMany({
    where: { userId, status: "COMPLETED" },
    orderBy: { completedAt: "desc" },
    take: limit,
    select: {
      id: true,
      label: true,
      durationSec: true,
      completedAt: true,
      quest: { select: { title: true } },
    },
  });
}

export function findFocusSessionById(sessionId: string, db: DbClient = prisma) {
  return db.focusSession.findUnique({ where: { id: sessionId } });
}

export function markFocusSessionCompleted(
  sessionId: string,
  db: DbClient = prisma
) {
  return db.focusSession.update({
    where: { id: sessionId },
    data: { status: "COMPLETED", completedAt: new Date() },
  });
}

export function findFocusMinutesByQuestSince(
  userId: string,
  sinceDate: Date,
  db: DbClient = prisma
) {
  return db.focusSession.findMany({
    where: {
      userId,
      status: "COMPLETED",
      questId: { not: null },
      completedAt: { gte: sinceDate },
    },
    select: { questId: true, durationSec: true, completedAt: true },
  });
}


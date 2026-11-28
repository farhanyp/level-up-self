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
    durationSec: number;
    startedAt: Date;
    endsAt: Date;
  },
  db: DbClient = prisma
) {
  return db.focusSession.create({ data: { ...data, status: "RUNNING" } });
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

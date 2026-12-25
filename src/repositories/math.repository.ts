import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { DbClient } from "./user.repository";

export function createMathSessionRecord(
  data: Prisma.MathSessionUncheckedCreateInput,
  db: DbClient = prisma
) {
  return db.mathSession.create({
    data,
    include: {
      attempts: { orderBy: { createdAt: "asc" } },
    },
  });
}

export function findRecentMathSessions(
  userId: string,
  limit = 20,
  db: DbClient = prisma
) {
  return db.mathSession.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }],
    take: limit,
    include: {
      attempts: { orderBy: { createdAt: "asc" } },
    },
  });
}

export function findRecentMathAttempts(
  userId: string,
  limit = 500,
  db: DbClient = prisma
) {
  return db.mathAttempt.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }],
    take: limit,
    select: {
      operation: true,
      leftOperand: true,
      rightOperand: true,
      correctAnswer: true,
      isCorrect: true,
      responseMs: true,
    },
  });
}

export function deleteMathSessionForUser(
  sessionId: string,
  userId: string,
  db: DbClient = prisma
) {
  return db.mathSession.deleteMany({
    where: { id: sessionId, userId },
  });
}

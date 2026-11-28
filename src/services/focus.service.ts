import { prisma } from "@/lib/prisma";
import { getActiveDate } from "@/lib/quest-dates";
import {
  cancelFocusSessionById,
  cancelRunningFocusForUser,
  createFocusSessionRecord,
  findAllRunningFocusSessions,
  findFocusSessionById,
  findRunningFocusForUser,
  findRunningFocusIdsForUser,
  markFocusSessionCompleted,
} from "@/repositories/focus.repository";
import { upsertDailySummary } from "@/repositories/summary.repository";
import { findUserProfile } from "@/repositories/user.repository";
import { recomputeDailySummaryTx } from "./quest.service";

export async function getAllRunningFocusSessions() {
  return findAllRunningFocusSessions();
}

export async function getActiveFocusSession(userId: string) {
  return findRunningFocusForUser(userId);
}

export async function startFocusSession(
  userId: string,
  durationSec: number,
  questId: string | null
) {
  const prevRunning = await findRunningFocusIdsForUser(userId);
  if (prevRunning.length > 0) {
    await cancelRunningFocusForUser(userId);
  }

  const now = new Date();
  const endsAt = new Date(now.getTime() + durationSec * 1000);
  const session = await createFocusSessionRecord({
    userId,
    questId,
    durationSec,
    startedAt: now,
    endsAt,
  });

  return { session, cancelledIds: prevRunning.map((p) => p.id) };
}

export async function cancelFocusSession(userId: string, sessionId: string) {
  return cancelFocusSessionById(sessionId, userId);
}

export async function completeFocusSession(
  sessionId: string,
  userId: string,
  durationSec: number
) {
  const durationMin = Math.max(1, Math.round(durationSec / 60));

  const todaySummary = await prisma.$transaction(async (tx) => {
    const session = await findFocusSessionById(sessionId, tx);
    if (!session || session.status !== "RUNNING") return null;

    await markFocusSessionCompleted(sessionId, tx);
    const user = await findUserProfile(userId, tx);
    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);

    await upsertDailySummary(
      userId,
      activeDate,
      { focusMinutes: durationMin },
      { focusMinutes: { increment: durationMin } },
      tx
    );

    return recomputeDailySummaryTx(tx, userId, activeDate);
  });

  return todaySummary ? { durationMin, todaySummary } : null;
}

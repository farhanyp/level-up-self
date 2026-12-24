import { format, parseISO, subDays } from "date-fns";
import {
  computeGrowthStats,
  type GrowthDirection,
  type GrowthMetricStats,
} from "@/lib/analytics";
import type {
  ParsedCreateGrowthMetricInput,
  ParsedLogGrowthEntryInput,
  ParsedUpdateGrowthMetricInput,
} from "@/lib/growth-schemas";
import { prisma } from "@/lib/prisma";
import { getActiveDate } from "@/lib/quest-dates";
import {
  createGrowthMetricRecord,
  deleteGrowthLogForUser,
  deleteGrowthMetricRecord,
  findActiveGrowthMetrics,
  findAllGrowthMetrics,
  findGrowthLogsForMetrics,
  findGrowthMetricByIdForUser,
  snapshotGrowthMetricLogs,
  updateGrowthMetricRecord,
  upsertGrowthLog,
} from "@/repositories/growth.repository";
import { findQuestByIdForUser } from "@/repositories/quest.repository";
import { findUserProfile } from "@/repositories/user.repository";

export interface GrowthLogDTO {
  id: string;
  activeDate: string;
  value: number;
  note: string | null;
}

export interface GrowthMetricDTO {
  id: string;
  title: string;
  unit: string;
  description: string | null;
  direction: GrowthDirection;
  startValue: number | null;
  targetValue: number | null;
  linkedQuestId: string | null;
  linkedQuestTitle: string | null;
  autoLogFocus: boolean;
  isArchived: boolean;
  sortOrder: number;
  logCount?: number;
  todayValue: number | null;
  todayNote: string | null;
  logs: GrowthLogDTO[];
  stats: GrowthMetricStats;
}

async function assertLinkedQuestOwnership(
  userId: string,
  linkedQuestId: string | null | undefined,
  db: Parameters<typeof findQuestByIdForUser>[2]
) {
  if (!linkedQuestId) return null;
  await findQuestByIdForUser(linkedQuestId, userId, db);
  return linkedQuestId;
}

export async function createGrowthMetric(
  userId: string,
  data: ParsedCreateGrowthMetricInput
) {
  return prisma.$transaction(async (tx) => {
    const linkedQuestId = await assertLinkedQuestOwnership(
      userId,
      data.linkedQuestId,
      tx
    );
    return createGrowthMetricRecord(
      {
        userId,
        title: data.title,
        unit: data.unit,
        description: data.description || null,
        direction: data.direction,
        startValue: data.startValue ?? null,
        targetValue: data.targetValue ?? null,
        linkedQuestId,
        autoLogFocus: Boolean(linkedQuestId && data.autoLogFocus),
      },
      tx
    );
  });
}

export async function updateGrowthMetric(
  userId: string,
  data: ParsedUpdateGrowthMetricInput
) {
  return prisma.$transaction(async (tx) => {
    await findGrowthMetricByIdForUser(data.id, userId, tx);
    const linkedQuestId = await assertLinkedQuestOwnership(
      userId,
      data.linkedQuestId,
      tx
    );
    return updateGrowthMetricRecord(
      data.id,
      userId,
      {
        title: data.title,
        unit: data.unit,
        description: data.description || null,
        direction: data.direction,
        startValue: data.startValue ?? null,
        targetValue: data.targetValue ?? null,
        linkedQuestId,
        autoLogFocus: Boolean(linkedQuestId && data.autoLogFocus),
      },
      tx
    );
  });
}

export async function archiveGrowthMetric(userId: string, metricId: string) {
  return updateGrowthMetricRecord(metricId, userId, { isArchived: true });
}

export async function restoreGrowthMetric(userId: string, metricId: string) {
  return updateGrowthMetricRecord(metricId, userId, { isArchived: false });
}

/**
 * Deletes a growth metric while preserving all related GrowthLog entries
 * (snapshots title and unit before ON DELETE SET NULL).
 */
export async function deleteGrowthMetric(userId: string, metricId: string) {
  return prisma.$transaction(async (tx) => {
    const metric = await findGrowthMetricByIdForUser(metricId, userId, tx);
    await snapshotGrowthMetricLogs(
      userId,
      metricId,
      metric.title,
      metric.unit,
      tx
    );
    await deleteGrowthMetricRecord(metricId, userId, tx);
  });
}

export async function logGrowthEntry(
  userId: string,
  data: ParsedLogGrowthEntryInput
) {
  return prisma.$transaction(async (tx) => {
    await findGrowthMetricByIdForUser(data.metricId, userId, tx);
    const user = await findUserProfile(userId, tx);
    const activeDate =
      data.activeDate ??
      getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    return upsertGrowthLog(
      userId,
      data.metricId,
      activeDate,
      data.value,
      data.note?.trim() || null,
      tx
    );
  });
}

export async function deleteGrowthLog(userId: string, logId: string) {
  return deleteGrowthLogForUser(logId, userId);
}

export async function getGrowthMetricsWithStats(
  userId: string,
  activeDate: string,
  options: { includeArchived?: boolean; lookbackDays?: number } = {}
): Promise<GrowthMetricDTO[]> {
  const { includeArchived = false, lookbackDays = 90 } = options;
  const metrics = includeArchived
    ? await findAllGrowthMetrics(userId)
    : await findActiveGrowthMetrics(userId);

  if (metrics.length === 0) return [];

  const startDate = format(subDays(parseISO(activeDate), lookbackDays - 1), "yyyy-MM-dd");
  const logs = await findGrowthLogsForMetrics(
    userId,
    metrics.map((m) => m.id),
    startDate,
    activeDate
  );

  const logsByMetric = new Map<string, GrowthLogDTO[]>();
  for (const log of logs) {
    const list = logsByMetric.get(log.metricId) ?? [];
    list.push({
      id: log.id,
      activeDate: log.activeDate,
      value: log.value,
      note: log.note,
    });
    logsByMetric.set(log.metricId, list);
  }

  return metrics.map((m) => {
    const metricLogs = logsByMetric.get(m.id) ?? [];
    const todayLog = metricLogs.find((l) => l.activeDate === activeDate);
    const direction = m.direction as GrowthDirection;
    return {
      id: m.id,
      title: m.title,
      unit: m.unit,
      description: m.description,
      direction,
      startValue: m.startValue,
      targetValue: m.targetValue,
      linkedQuestId: m.linkedQuestId,
      linkedQuestTitle: m.linkedQuest?.title ?? null,
      autoLogFocus: m.autoLogFocus,
      isArchived: m.isArchived,
      sortOrder: m.sortOrder,
      logCount:
        "_count" in m && m._count && typeof m._count === "object"
          ? (m._count as { logs: number }).logs
          : metricLogs.length,
      todayValue: todayLog?.value ?? null,
      todayNote: todayLog?.note ?? null,
      logs: metricLogs,
      stats: computeGrowthStats(
        {
          direction,
          startValue: m.startValue,
          targetValue: m.targetValue,
        },
        metricLogs
      ),
    };
  });
}

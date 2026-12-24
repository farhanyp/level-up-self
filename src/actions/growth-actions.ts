"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { auth } from "@/lib/auth";
import {
  createGrowthMetricSchema,
  deleteGrowthLogSchema,
  logGrowthEntrySchema,
  updateGrowthMetricSchema,
  type CreateGrowthMetricInput,
  type LogGrowthEntryInput,
  type UpdateGrowthMetricInput,
} from "@/lib/growth-schemas";
import {
  archiveGrowthMetric,
  createGrowthMetric,
  deleteGrowthLog,
  deleteGrowthMetric,
  logGrowthEntry,
  restoreGrowthMetric,
  updateGrowthMetric,
} from "@/services/growth.service";

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user;
}

function revalidateGrowth(userId: string) {
  updateTag(`growth-${userId}`);
  updateTag(`summary-${userId}`);
}

export async function createGrowthMetricAction(input: CreateGrowthMetricInput) {
  const user = await requireUser();
  const data = createGrowthMetricSchema.parse(input);
  await createGrowthMetric(user.id, data);
  revalidateGrowth(user.id);
}

export async function updateGrowthMetricAction(input: UpdateGrowthMetricInput) {
  const user = await requireUser();
  const data = updateGrowthMetricSchema.parse(input);
  await updateGrowthMetric(user.id, data);
  revalidateGrowth(user.id);
}

export async function archiveGrowthMetricAction(metricId: string) {
  const user = await requireUser();
  await archiveGrowthMetric(user.id, metricId);
  revalidateGrowth(user.id);
}

export async function restoreGrowthMetricAction(metricId: string) {
  const user = await requireUser();
  await restoreGrowthMetric(user.id, metricId);
  revalidateGrowth(user.id);
}

export async function deleteGrowthMetricAction(metricId: string) {
  const user = await requireUser();
  await deleteGrowthMetric(user.id, metricId);
  revalidateGrowth(user.id);
}

export async function logGrowthEntryAction(input: LogGrowthEntryInput) {
  const user = await requireUser();
  const data = logGrowthEntrySchema.parse(input);
  await logGrowthEntry(user.id, data);
  revalidateGrowth(user.id);
}

export async function deleteGrowthLogAction(logId: string) {
  const user = await requireUser();
  const data = deleteGrowthLogSchema.parse({ logId });
  await deleteGrowthLog(user.id, data.logId);
  revalidateGrowth(user.id);
}

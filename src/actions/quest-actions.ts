"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { auth } from "@/lib/auth";
import {
  CreateQuestInput,
  PreferencesInput,
  UpdateQuestInput,
  createQuestSchema,
  preferencesSchema,
  updateQuestSchema,
} from "@/lib/quest-schemas";
import { getWsHub } from "@/lib/ws-hub";
import {
  archiveQuest,
  createQuest,
  deleteQuest,
  restoreQuest,
  saveUserPreferences,
  toggleQuestCompletion,
  toggleRestDay,
  updateQuest,
} from "@/services/quest.service";

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user;
}

function revalidateUser(userId: string) {
  updateTag(`quests-${userId}`);
  updateTag(`summary-${userId}`);
  updateTag(`growth-${userId}`);
}

export async function refreshUserCacheAction() {
  const user = await requireUser();
  revalidateUser(user.id);
}

export async function createQuestAction(input: CreateQuestInput) {
  const user = await requireUser();
  const data = createQuestSchema.parse(input);
  const { todaySummary } = await createQuest(user.id, data);
  revalidateUser(user.id);
  return todaySummary;
}

export async function updateQuestAction(input: UpdateQuestInput) {
  const user = await requireUser();
  const data = updateQuestSchema.parse(input);
  const todaySummary = await updateQuest(user.id, data);
  revalidateUser(user.id);
  return todaySummary;
}

export async function archiveQuestAction(questId: string) {
  const user = await requireUser();
  const todaySummary = await archiveQuest(user.id, questId);
  revalidateUser(user.id);
  return todaySummary;
}

export async function restoreQuestAction(questId: string) {
  const user = await requireUser();
  const todaySummary = await restoreQuest(user.id, questId);
  revalidateUser(user.id);
  return todaySummary;
}

export async function deleteQuestAction(questId: string) {
  const user = await requireUser();
  const todaySummary = await deleteQuest(user.id, questId);
  revalidateUser(user.id);
  return todaySummary;
}

export async function toggleQuestAction(questId: string) {
  const user = await requireUser();
  const result = await toggleQuestCompletion(user.id, questId);
  revalidateUser(user.id);
  getWsHub().broadcastToUser(user.id, "quest:synced", result);
  return result;
}

export async function toggleRestDayAction() {
  const user = await requireUser();
  const summary = await toggleRestDay(user.id);
  revalidateUser(user.id);
  return summary;
}

export async function updatePreferencesAction(input: PreferencesInput) {
  const user = await requireUser();
  const data = preferencesSchema.parse(input);
  await saveUserPreferences(user.id, data);
  revalidateUser(user.id);
}


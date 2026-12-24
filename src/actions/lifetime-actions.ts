"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { auth } from "@/lib/auth";
import {
  createSurvivalItemSchema,
  setWalletLifetimeRoleSchema,
  updateLifetimeProfileSchema,
  updateSurvivalItemSchema,
  type CreateSurvivalItemInput,
  type SetWalletLifetimeRoleInput,
  type UpdateLifetimeProfileInput,
  type UpdateSurvivalItemInput,
} from "@/lib/lifetime-schemas";
import {
  createSurvivalItem,
  deleteSurvivalItem,
  setWalletLifetimeRole,
  toggleSurvivalItemPaid,
  updateLifetimeProfile,
  updateSurvivalItem,
} from "@/services/lifetime.service";

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user;
}

function revalidateFinance(userId: string) {
  updateTag(`finance-${userId}`);
}

export async function updateLifetimeProfileAction(
  input: UpdateLifetimeProfileInput
) {
  const user = await requireUser();
  const data = updateLifetimeProfileSchema.parse(input);
  await updateLifetimeProfile(user.id, data);
  revalidateFinance(user.id);
}

export async function setWalletLifetimeRoleAction(
  input: SetWalletLifetimeRoleInput
) {
  const user = await requireUser();
  const data = setWalletLifetimeRoleSchema.parse(input);
  await setWalletLifetimeRole(user.id, data.walletId, data.role);
  revalidateFinance(user.id);
}

export async function createSurvivalItemAction(
  input: CreateSurvivalItemInput
) {
  const user = await requireUser();
  const data = createSurvivalItemSchema.parse(input);
  await createSurvivalItem(user.id, data);
  revalidateFinance(user.id);
}

export async function updateSurvivalItemAction(
  input: UpdateSurvivalItemInput
) {
  const user = await requireUser();
  const data = updateSurvivalItemSchema.parse(input);
  await updateSurvivalItem(user.id, data);
  revalidateFinance(user.id);
}

export async function toggleSurvivalItemPaidAction(
  itemId: string,
  monthKey: string
) {
  const user = await requireUser();
  if (!/^\d{4}-\d{2}$/.test(monthKey)) {
    throw new Error("Invalid month key.");
  }
  await toggleSurvivalItemPaid(user.id, itemId, monthKey);
  revalidateFinance(user.id);
}

export async function deleteSurvivalItemAction(itemId: string) {
  const user = await requireUser();
  await deleteSurvivalItem(user.id, itemId);
  revalidateFinance(user.id);
}

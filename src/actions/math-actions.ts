"use server";

import { updateTag } from "next/cache";
import { requireUser } from "@/lib/action-auth";
import {
  saveMathSessionSchema,
  type SaveMathSessionInput,
} from "@/lib/math-schemas";
import {
  deleteMathSession,
  saveMathSession,
  type MathSessionDTO,
} from "@/services/math.service";

export async function saveMathSessionAction(
  input: SaveMathSessionInput
): Promise<MathSessionDTO> {
  const user = await requireUser();
  const data = saveMathSessionSchema.parse(input);
  const saved = await saveMathSession(user.id, data);
  updateTag(`math-${user.id}`);
  return saved;
}

export async function deleteMathSessionAction(sessionId: string) {
  const user = await requireUser();
  await deleteMathSession(user.id, sessionId);
  updateTag(`math-${user.id}`);
}

import { prisma } from "@/lib/prisma";
import type { DbClient } from "./user.repository";

export function findPushSubscriptions(
  userId: string,
  kind: "focus" | "reset",
  db: DbClient = prisma
) {
  return db.pushSubscription.findMany({
    where: {
      userId,
      ...(kind === "focus"
        ? { notifyFocusComplete: true }
        : { notifyBeforeReset: true }),
    },
  });
}

export function upsertPushSubscription(
  data: {
    userId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
    notifyBeforeReset: boolean;
    notifyFocusComplete: boolean;
  },
  db: DbClient = prisma
) {
  return db.pushSubscription.upsert({
    where: { endpoint: data.endpoint },
    create: data,
    update: {
      userId: data.userId,
      p256dh: data.p256dh,
      auth: data.auth,
      notifyBeforeReset: data.notifyBeforeReset,
      notifyFocusComplete: data.notifyFocusComplete,
    },
  });
}

export function deletePushSubscriptionByEndpoint(
  userId: string,
  endpoint: string,
  db: DbClient = prisma
) {
  return db.pushSubscription.deleteMany({ where: { userId, endpoint } });
}

export function deletePushSubscriptionById(id: string, db: DbClient = prisma) {
  return db.pushSubscription.delete({ where: { id } });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  deletePushSubscriptionByEndpoint,
  upsertPushSubscription,
} from "@/repositories/push.repository";

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
  notifyBeforeReset: z.boolean().optional().default(true),
  notifyFocusComplete: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = subscribeSchema.parse(await req.json());
  await upsertPushSubscription({
    userId: session.user.id,
    endpoint: body.endpoint,
    p256dh: body.keys.p256dh,
    auth: body.keys.auth,
    notifyBeforeReset: body.notifyBeforeReset,
    notifyFocusComplete: body.notifyFocusComplete,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { endpoint } = z
    .object({ endpoint: z.string().url() })
    .parse(await req.json());
  await deletePushSubscriptionByEndpoint(session.user.id, endpoint);
  return NextResponse.json({ ok: true });
}

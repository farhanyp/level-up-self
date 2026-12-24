import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getActiveDate } from "@/lib/quest-dates";
import { getCachedManageQuests } from "@/lib/cached-queries";
import { findUserProfile } from "@/repositories/user.repository";
import { QuestManager } from "@/components/quest-manager";

async function ManageQuestsContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/login");

  const user = await findUserProfile(session.user.id);
  const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
  const data = await getCachedManageQuests(session.user.id, activeDate);

  return (
    <QuestManager
      initialQuests={data.quests}
      initialGrowthMetrics={data.growthMetrics}
      preservedQuestLogs={data.preservedQuestLogs}
      preservedGrowthLogs={data.preservedGrowthLogs}
      activeDate={data.activeDate}
    />
  );
}

export default function ManageQuestsPage() {
  return (
    <Suspense fallback={<div className="h-40 rounded-2xl bg-[var(--surface)]" />}>
      <ManageQuestsContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getActiveDate } from "@/lib/quest-dates";
import { getCachedQuestBoard } from "@/lib/cached-queries";
import { findUserProfile } from "@/repositories/user.repository";
import { QuestBoard } from "@/components/quest-board";

async function QuestBoardContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/login");

  const user = await findUserProfile(session.user.id);
  const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
  const data = await getCachedQuestBoard(session.user.id, activeDate);

  return (
    <QuestBoard
      initialQuests={data.quests}
      initialGrowthMetrics={data.growthMetrics}
      initialSummary={data.todaySummary}
      activeDate={data.activeDate}
      resetHour={user.dailyResetHour}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="h-40 rounded-2xl bg-[var(--surface)]" />}>
      <QuestBoardContent />
    </Suspense>
  );
}

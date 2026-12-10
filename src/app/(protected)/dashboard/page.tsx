import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getActiveDate } from "@/lib/quest-dates";
import { getCachedSummaryAnalytics } from "@/lib/cached-queries";
import { findUserProfile } from "@/repositories/user.repository";
import { SummaryDashboard } from "@/components/summary-dashboard";

async function DashboardContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/login");

  const user = await findUserProfile(session.user.id);
  const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
  const data = await getCachedSummaryAnalytics(session.user.id, activeDate);

  return <SummaryDashboard data={data} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="h-40 rounded-2xl bg-[var(--surface)]" />}>
      <DashboardContent />
    </Suspense>
  );
}

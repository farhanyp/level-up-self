import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCachedFinanceOverview } from "@/lib/cached-queries";
import { getActiveDate } from "@/lib/quest-dates";
import { findUserProfile } from "@/repositories/user.repository";
import { FinanceOverview } from "@/components/finance/finance-overview";

async function FinanceOverviewContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/login");

  const user = await findUserProfile(session.user.id);
  const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
  const data = await getCachedFinanceOverview(session.user.id, activeDate);

  return <FinanceOverview data={data} />;
}

export default function FinancePage() {
  return (
    <Suspense fallback={<div className="h-40 rounded-2xl bg-[var(--surface)]" />}>
      <FinanceOverviewContent />
    </Suspense>
  );
}

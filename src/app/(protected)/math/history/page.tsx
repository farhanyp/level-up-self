import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCachedMathPageData } from "@/lib/cached-queries";
import { getActiveDate } from "@/lib/quest-dates";
import { findUserProfile } from "@/repositories/user.repository";
import { MathHistoryPanel } from "@/components/math/math-history-panel";

async function MathHistoryContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/login");

  const user = await findUserProfile(session.user.id);
  const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
  const data = await getCachedMathPageData(session.user.id, activeDate);
  return <MathHistoryPanel data={data} />;
}

export default function MathHistoryPage() {
  return (
    <Suspense fallback={<div className="h-48 rounded-2xl bg-[var(--surface)]" />}>
      <MathHistoryContent />
    </Suspense>
  );
}

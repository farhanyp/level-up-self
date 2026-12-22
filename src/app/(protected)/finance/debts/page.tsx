import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCachedFinanceDebts } from "@/lib/cached-queries";
import { getActiveDate } from "@/lib/quest-dates";
import { findUserProfile } from "@/repositories/user.repository";
import { FinanceDebts } from "@/components/finance/finance-debts";

async function FinanceDebtsContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/login");

  const user = await findUserProfile(session.user.id);
  const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
  const data = await getCachedFinanceDebts(session.user.id, activeDate);
  return <FinanceDebts data={data} />;
}

export default function FinanceDebtsPage() {
  return (
    <Suspense fallback={<div className="h-40 rounded-2xl bg-[var(--surface)]" />}>
      <FinanceDebtsContent />
    </Suspense>
  );
}

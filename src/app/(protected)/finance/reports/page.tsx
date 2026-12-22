import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCachedFinanceReports } from "@/lib/cached-queries";
import { getActiveDate } from "@/lib/quest-dates";
import { findUserProfile } from "@/repositories/user.repository";
import { FinanceReports } from "@/components/finance/finance-reports";

function pickParam(
  sp: Record<string, string | string[] | undefined>,
  key: string
): string {
  const val = sp[key];
  return typeof val === "string" ? val : "";
}

async function FinanceReportsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, sp] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    searchParams,
  ]);
  if (!session?.user?.id) redirect("/login");

  const user = await findUserProfile(session.user.id);
  const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);

  const data = await getCachedFinanceReports(
    session.user.id,
    activeDate,
    pickParam(sp, "mode"),
    pickParam(sp, "month"),
    pickParam(sp, "year"),
    pickParam(sp, "from"),
    pickParam(sp, "to")
  );

  return <FinanceReports data={data} />;
}

export default function FinanceReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="h-40 rounded-2xl bg-[var(--surface)]" />}>
      <FinanceReportsContent searchParams={searchParams} />
    </Suspense>
  );
}

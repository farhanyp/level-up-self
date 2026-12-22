import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCachedFinanceTransactions } from "@/lib/cached-queries";
import { resolveReportDateRange } from "@/lib/finance-analytics";
import { getActiveDate } from "@/lib/quest-dates";
import { findUserProfile } from "@/repositories/user.repository";
import { FinanceTransactions } from "@/components/finance/finance-transactions";

function pickParam(
  sp: Record<string, string | string[] | undefined>,
  key: string
): string {
  const val = sp[key];
  return typeof val === "string" ? val : "";
}

async function FinanceTransactionsContent({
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

  const rawFrom = pickParam(sp, "from");
  const rawTo = pickParam(sp, "to");
  const rawMonth = pickParam(sp, "month");
  const hasCustomRange =
    /^\d{4}-\d{2}-\d{2}$/.test(rawFrom) && /^\d{4}-\d{2}-\d{2}$/.test(rawTo);

  const currentMonth = /^\d{4}-\d{2}$/.test(rawMonth)
    ? rawMonth
    : activeDate.slice(0, 7);

  const range = hasCustomRange
    ? resolveReportDateRange(
        { mode: "CUSTOM", from: rawFrom, to: rawTo },
        activeDate
      )
    : resolveReportDateRange({ mode: "MONTH", month: currentMonth }, activeDate);

  const data = await getCachedFinanceTransactions(
    session.user.id,
    activeDate,
    range.startDate,
    range.endDate
  );

  return (
    <FinanceTransactions
      data={data}
      currentMonth={currentMonth}
      isCustomRange={hasCustomRange}
      initialWalletFilter={pickParam(sp, "walletId")}
      initialCategoryFilter={pickParam(sp, "categoryId")}
      initialTypeFilter={pickParam(sp, "type")}
      initialQuery={pickParam(sp, "q")}
    />
  );
}

export default function FinanceTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="h-40 rounded-2xl bg-[var(--surface)]" />}>
      <FinanceTransactionsContent searchParams={searchParams} />
    </Suspense>
  );
}

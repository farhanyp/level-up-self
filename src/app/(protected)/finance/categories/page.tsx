import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCachedFinanceCategories } from "@/lib/cached-queries";
import { FinanceCategories } from "@/components/finance/finance-categories";

async function FinanceCategoriesContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/login");

  const data = await getCachedFinanceCategories(session.user.id);
  return <FinanceCategories data={data} />;
}

export default function FinanceCategoriesPage() {
  return (
    <Suspense fallback={<div className="h-40 rounded-2xl bg-[var(--surface)]" />}>
      <FinanceCategoriesContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCachedMathPageData } from "@/lib/cached-queries";
import { getCategoryBySlug, type MathQuestion } from "@/lib/math-engine";
import { getActiveDate } from "@/lib/quest-dates";
import { findUserProfile } from "@/repositories/user.repository";
import { MathTrainer } from "@/components/math/math-trainer";

async function MathCategoryContent({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;

  if (category === "weak") {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) redirect("/login");
    const user = await findUserProfile(session.user.id);
    const activeDate = getActiveDate(new Date(), user.timezone, user.dailyResetHour);
    const data = await getCachedMathPageData(session.user.id, activeDate);

    if (data.weakSpots.length === 0) {
      redirect("/math");
    }

    const deck: MathQuestion[] = data.weakSpots.map((s) => ({
      key: s.key,
      operation: s.operation,
      subOperation: s.subOperation,
      promptText: s.promptText,
      leftOperand: s.leftOperand,
      leftDen: s.leftDen,
      rightOperand: s.rightOperand,
      rightDen: s.rightDen,
      correctAnswer: s.correctAnswer,
      correctDen: s.correctDen,
    }));

    return <MathTrainer operation="MIXED" initialDeck={deck} weakMode />;
  }

  const meta = getCategoryBySlug(category);
  if (!meta) notFound();

  return <MathTrainer operation={meta.operation} />;
}

export default function MathCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-48 rounded-2xl bg-[var(--surface)]" />}>
      <MathCategoryContent params={params} />
    </Suspense>
  );
}

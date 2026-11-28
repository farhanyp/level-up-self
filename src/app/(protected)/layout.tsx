import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { findActiveQuests } from "@/repositories/quest.repository";
import { getTodaySummaryForUser } from "@/services/quest.service";
import { WsProvider } from "@/components/ws-provider";
import { HudShell } from "@/components/hud-shell";

async function ProtectedShell({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/login");

  const [todaySummary, activeQuests] = await Promise.all([
    getTodaySummaryForUser(session.user.id),
    findActiveQuests(session.user.id),
  ]);

  const focusQuests = activeQuests.map((q) => ({ id: q.id, title: q.title }));

  return (
    <WsProvider initialSummary={todaySummary}>
      <HudShell focusQuests={focusQuests}>{children}</HudShell>
    </WsProvider>
  );
}

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--ground)]" />}>
      <ProtectedShell>{children}</ProtectedShell>
    </Suspense>
  );
}

import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { findUserProfile } from "@/repositories/user.repository";
import { SettingsPanel } from "@/components/settings-panel";

async function SettingsContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/login");

  const user = await findUserProfile(session.user.id);

  return (
    <SettingsPanel
      initialTimezone={user.timezone}
      initialResetHour={user.dailyResetHour}
      userEmail={user.email}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="h-40 rounded-2xl bg-[var(--surface)]" />}>
      <SettingsContent />
    </Suspense>
  );
}

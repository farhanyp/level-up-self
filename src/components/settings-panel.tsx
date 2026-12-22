"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, LogOut } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { parseStringToInt, sanitizeIntInput } from "@/lib/formatters";
import { updatePreferencesAction } from "@/actions/quest-actions";
import { Button } from "@/components/ui/button";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function SettingsPanel({
  initialTimezone,
  initialResetHour,
  userEmail,
}: {
  initialTimezone: string;
  initialResetHour: number;
  userEmail: string;
}) {
  const router = useRouter();
  const [timezone, setTimezone] = useState(initialTimezone);
  const [dailyResetHour, setDailyResetHour] = useState(
    String(initialResetHour)
  );
  const [status, setStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        await updatePreferencesAction({ timezone, dailyResetHour });
        setStatus("Cycle preferences saved.");
        router.refresh();
      } catch (err) {
        setStatus(
          err instanceof Error ? err.message : "Failed to save preferences."
        );
      }
    });
  };

  const handleEnablePush = async () => {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) {
      setStatus("VAPID public key is not configured in .env.");
      return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("Web Push is not supported in this browser.");
      return;
    }

    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      setStatus("Notification permission denied.");
      return;
    }

    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });

    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sub.toJSON()),
    });

    setStatus("Web Push enabled on this device.");
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  const parsedResetHour = Math.max(
    0,
    Math.min(23, parseStringToInt(dailyResetHour) ?? initialResetHour)
  );
  const resetLabel = `${String(parsedResetHour).padStart(2, "0")}:00`;
  const reminderHour = `${String((parsedResetHour + 22) % 24).padStart(2, "0")}:00`;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text)]">Settings</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Signed in as {userEmail}
        </p>
      </div>

      {/* Section 1: Cycle Preferences (2-column) */}
      <section className="grid gap-6 border-t border-[var(--border)] pt-6 md:grid-cols-[300px_1fr]">
        <div>
          <h2 className="text-base font-medium text-[var(--text)]">
            Cycle schedule
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Activity before the daily reset hour stays on the previous active
            date.
          </p>
          <p className="num mt-3 text-xs text-[var(--faint)]">
            Current: {timezone} · Reset {resetLabel}
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl bg-[var(--surface)] p-5"
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Timezone (IANA)
            </label>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="Asia/Jakarta"
              className="h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Daily reset hour (0–23)
            </label>
            <input
              type="text"
              inputMode="numeric"
              required
              value={dailyResetHour}
              onChange={(e) =>
                setDailyResetHour(sanitizeIntInput(e.target.value))
              }
              className="num h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {status && (
              <span className="text-xs text-[var(--muted)]">{status}</span>
            )}
            <Button type="submit" disabled={isPending}>
              Save preferences
            </Button>
          </div>
        </form>
      </section>

      {/* Section 2: Web Push Notifications + Preview */}
      <section className="grid gap-6 border-t border-[var(--border)] pt-6 md:grid-cols-[300px_1fr]">
        <div>
          <h2 className="text-base font-medium text-[var(--text)]">
            Push notifications
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Alerts fire when a focus timer finishes or 2 hours before reset (
            {reminderHour}).
          </p>
        </div>

        <div className="space-y-4 rounded-2xl bg-[var(--surface)] p-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--faint)]">
              <span>Preview · QuestLog</span>
              <span className="num">{reminderHour}</span>
            </div>
            <p className="mt-1 text-sm font-medium text-[var(--text)]">
              Daily Reset in 2 Hours
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              2 quest(s) remaining today. Keep your streak alive.
            </p>
          </div>

          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={handleEnablePush}>
              <Bell className="h-4 w-4" />
              Enable push on this device
            </Button>
          </div>
        </div>
      </section>

      {/* Section 3: Destructive */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
        <div>
          <h2 className="text-base font-medium text-[var(--text)]">Session</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Sign out of QuestLog on this browser.
          </p>
        </div>
        <Button type="button" variant="danger" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </section>
    </div>
  );
}

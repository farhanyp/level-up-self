"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, Clock, LogOut } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { parseStringToInt, sanitizeIntInput } from "@/lib/formatters";
import { updatePreferencesAction } from "@/actions/quest-actions";
import { Button } from "@/components/ui/button";
import { INPUT_CLASS } from "@/components/ui/form-controls";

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
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
          Settings
        </h1>
        <p className="mt-0.5 text-xs text-[var(--muted)]">{userEmail}</p>
      </div>

      {/* Section 1: Cycle Preferences (2-column) */}
      <section className="grid gap-4 border-t border-[var(--border)] pt-5 md:grid-cols-[260px_1fr]">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text)] sm:text-base">
            <Clock aria-hidden="true" className="h-4 w-4 text-[var(--faint)]" />
            <span>Cycle schedule</span>
          </h2>
          <p className="num mt-1.5 text-xs text-[var(--faint)]">
            {timezone} · Reset {resetLabel}
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Timezone (IANA)
            </label>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="Asia/Jakarta"
              className={INPUT_CLASS}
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
              className={`num ${INPUT_CLASS}`}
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
      <section className="grid gap-4 border-t border-[var(--border)] pt-5 md:grid-cols-[260px_1fr]">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text)] sm:text-base">
            <Bell aria-hidden="true" className="h-4 w-4 text-[var(--faint)]" />
            <span>Push alerts</span>
          </h2>
          <p className="num mt-1.5 text-xs text-[var(--faint)]">
            Focus done · Reset reminder {reminderHour}
          </p>
        </div>

        <div className="space-y-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3">
            <div className="flex items-center justify-between text-xs text-[var(--faint)]">
              <span>Preview · QuestLog</span>
              <span className="num">{reminderHour}</span>
            </div>
            <p className="mt-1 text-sm font-medium text-[var(--text)]">
              Daily Reset in 2 Hours
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              2 quest(s) remaining today.
            </p>
          </div>

          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={handleEnablePush}>
              <Bell aria-hidden="true" className="h-4 w-4" />
              <span>Enable push</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Section 3: Destructive */}
      <section className="flex items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
        <h2 className="text-sm font-semibold text-[var(--text)] sm:text-base">
          Session
        </h2>
        <Button type="button" variant="danger" onClick={handleSignOut}>
          <LogOut aria-hidden="true" className="h-4 w-4" />
          <span>Sign out</span>
        </Button>
      </section>
    </div>
  );
}

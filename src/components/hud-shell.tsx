"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, useEffect, useState } from "react";
import { BarChart3, ListChecks, PlusSquare, Settings } from "lucide-react";
import { formatCountdown } from "@/lib/formatters";
import { FocusTimerBar, type FocusQuestOption } from "./focus-timer-bar";
import { useWs } from "./ws-provider";

const NAV_ITEMS = [
  { href: "/", label: "Quests", icon: ListChecks },
  { href: "/quests", label: "Manage", icon: PlusSquare },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

function BrandMark() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2.5"
          y="2.5"
          width="19"
          height="19"
          rx="5"
          stroke="#ffffff"
          strokeWidth="2"
        />
        <path
          d="M7.5 12.5L10.5 15.5L16.5 9"
          stroke="#c6f24e"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-sm font-semibold tracking-tight text-[var(--text)]">
        QuestLog
      </span>
    </Link>
  );
}

export function HudShell({
  focusQuests,
  children,
}: {
  focusQuests: FocusQuestOption[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { activeFocus, todaySummary } = useWs();
  const [miniRemaining, setMiniRemaining] = useState(0);

  useEffect(() => {
    if (!activeFocus || pathname === "/") {
      setMiniRemaining(0);
      return;
    }

    const update = () => {
      setMiniRemaining(
        Math.max(
          0,
          Math.ceil((new Date(activeFocus.endsAt).getTime() - Date.now()) / 1000)
        )
      );
    };

    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [activeFocus, pathname]);

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-[var(--border)] md:bg-[var(--ground)] md:px-4 md:py-5">
        <div className="space-y-6">
          <div className="px-2">
            <BrandMark />
          </div>

          <nav aria-label="Main navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--surface)] text-[var(--text)]"
                      : "text-[var(--faint)] hover:text-[var(--muted)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[var(--border)] px-2 pt-4 text-xs">
          {activeFocus && pathname !== "/" && (
            <Link
              href="/"
              className="block rounded-lg bg-[var(--surface)] px-2.5 py-2 transition-colors hover:bg-[var(--raised)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--muted)]">Focus active</span>
                <span className="num font-medium text-[var(--accent)]">
                  {formatCountdown(miniRemaining)}
                </span>
              </div>
              {activeFocus.label && (
                <p className="mt-0.5 truncate text-[var(--faint)]">
                  {activeFocus.label}
                </p>
              )}
            </Link>
          )}

          <div className="flex items-center justify-between text-[var(--faint)]">
            <span className="num">{todaySummary?.activeDate ?? "—"}</span>
            <span className="num font-medium text-[var(--text)]">
              {todaySummary?.currentStreak ?? 0}d streak
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="border-b border-[var(--border)] bg-[var(--ground)] md:hidden">
        <div className="flex h-12 items-center justify-between px-4">
          <BrandMark />
          <div className="flex items-center gap-3 text-xs">
            {activeFocus && pathname !== "/" && (
              <Link href="/" className="num font-medium text-[var(--accent)]">
                {formatCountdown(miniRemaining)}
              </Link>
            )}
            <span className="num font-medium text-[var(--text)]">
              {todaySummary?.currentStreak ?? 0}d streak
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        <div className="mx-auto flex max-w-4xl flex-col gap-5 px-4 pb-24 pt-5 md:px-8 md:py-7">
          <Activity mode={pathname === "/" ? "visible" : "hidden"}>
            <FocusTimerBar quests={focusQuests} />
          </Activity>

          <main className="flex-1">{children}</main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--ground)] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  active ? "text-[var(--text)]" : "text-[var(--faint)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

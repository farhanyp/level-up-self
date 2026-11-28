"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity } from "react";
import { BarChart3, ListChecks, Settings } from "lucide-react";
import { FocusTimerBar, type FocusQuestOption } from "./focus-timer-bar";
import { useWs } from "./ws-provider";

const NAV_ITEMS = [
  { href: "/", label: "Quests", icon: ListChecks },
  { href: "/summary", label: "Summary", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function HudShell({
  focusQuests,
  children,
}: {
  focusQuests: FocusQuestOption[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { todaySummary } = useWs();

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--text)]">
      {/* Top Bar */}
      <header className="border-b border-[var(--border)] bg-[var(--ground)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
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

            <nav className="hidden items-center gap-5 sm:flex">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`text-sm font-medium transition-colors ${
                      active
                        ? "text-[var(--text)]"
                        : "text-[var(--faint)] hover:text-[var(--muted)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="num hidden text-[var(--faint)] sm:inline">
              {todaySummary?.activeDate ?? "—"}
            </span>
            <span className="num font-medium text-[var(--text)]">
              {todaySummary?.currentStreak ?? 0}d streak
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pb-24 pt-5 sm:px-6 sm:pb-10">
        <Activity mode="visible">
          <FocusTimerBar quests={focusQuests} />
        </Activity>

        <main className="flex-1">{children}</main>
      </div>

      {/* Mobile Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--ground)] pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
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

"use client";

import { useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { formatFocusMinutes } from "@/lib/formatters";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";

interface SummaryData {
  activeDate: string;
  currentStreak: number;
  longestStreak: number;
  productiveDays: number;
  totalFocusYear: number;
  thisWeek: { due: number; completed: number; focusMin: number; rate: number };
  lastWeek: { due: number; completed: number; focusMin: number; rate: number };
  thisMonth: { due: number; completed: number; focusMin: number; rate: number };
  heatmapYear: {
    date: string;
    pct: number;
    isDailyClear: boolean;
    isRestDay: boolean;
    focusMinutes: number;
  }[];
  flexibleStatus: {
    weekly: { id: string; title: string; completed: boolean }[];
    monthly: { id: string; title: string; completed: boolean }[];
    yearly: { id: string; title: string; completed: boolean }[];
  };
  recentFocusSessions: {
    id: string;
    label: string | null;
    questTitle: string | null;
    durationMin: number;
    completedAt: string | null;
  }[];
}

type PeriodKey = "WEEKLY" | "MONTHLY" | "YEARLY";

const PERIOD_TABS: TabOption<PeriodKey>[] = [
  { key: "WEEKLY", label: "Weekly" },
  { key: "MONTHLY", label: "Monthly" },
  { key: "YEARLY", label: "Yearly" },
];

function heatClass(pct: number, isRestDay: boolean): string {
  if (isRestDay) return "bg-[var(--pill-warning-bg)] border border-[var(--warning)]";
  if (pct === 0) return "bg-[var(--heat-0)]";
  if (pct < 35) return "bg-[var(--heat-1)]";
  if (pct < 70) return "bg-[var(--heat-2)]";
  if (pct < 100) return "bg-[var(--heat-3)]";
  return "bg-[var(--heat-4)] text-[var(--primary-ink)]";
}

function FlexibleList({
  title,
  items,
}: {
  title: string;
  items: { id: string; title: string; completed: boolean }[];
}) {
  return (
    <div className="border-t border-[var(--border)] pt-4">
      <h3 className="mb-3 text-sm font-medium text-[var(--text)]">{title}</h3>
      {items.length === 0 ? (
        <EmptyState message={`No ${title.toLowerCase()} configured.`} />
      ) : (
        <ul className="divide-y divide-[var(--rule)]">
          {items.map((q) => (
            <li key={q.id} className="flex items-center gap-2.5 py-2.5 text-sm">
              {q.completed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-[var(--control)]" />
              )}
              <span
                className={
                  q.completed ? "text-[var(--faint)] line-through" : "text-[var(--text)]"
                }
              >
                {q.title}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SummaryDashboard({ data }: { data: SummaryData }) {
  const [period, setPeriod] = useState<PeriodKey>("MONTHLY");

  const weekDiff = data.thisWeek.rate - data.lastWeek.rate;
  const deltaText =
    data.lastWeek.due === 0
      ? "—"
      : weekDiff > 0
        ? `+${weekDiff}% vs last week`
        : `${weekDiff}% vs last week`;
  const deltaTone =
    data.lastWeek.due === 0 || weekDiff === 0
      ? "text-[var(--faint)]"
      : weekDiff > 0
        ? "text-[var(--positive)]"
        : "text-[var(--negative)]";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text)]">Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Discipline consistency across 7, 30, and 365 days.
        </p>
      </div>

      <DividedKpiStrip
        items={[
          { label: "Current streak", value: `${data.currentStreak}d` },
          { label: "Longest streak", value: `${data.longestStreak}d` },
          { label: "Productive days", value: String(data.productiveDays) },
          {
            label: "Focus time (365d)",
            value: formatFocusMinutes(data.totalFocusYear),
          },
        ]}
      />

      <UnderlineTabs tabs={PERIOD_TABS} active={period} onChange={setPeriod} />

      {period === "WEEKLY" && (
        <section className="space-y-5 rounded-2xl bg-[var(--surface)] p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-medium text-[var(--text)]">
                This week
              </h2>
              <p className="num mt-1 text-sm text-[var(--muted)]">
                {data.thisWeek.completed} of {data.thisWeek.due} quests ·{" "}
                {formatFocusMinutes(data.thisWeek.focusMin)} focus
              </p>
            </div>
            <div className="text-right">
              <div className="num text-2xl font-medium text-[var(--text)]">
                {data.thisWeek.rate}%
              </div>
              <div className={`num text-xs ${deltaTone}`}>{deltaText}</div>
            </div>
          </div>

          <FlexibleList
            title="Flexible weekly quests"
            items={data.flexibleStatus.weekly}
          />
        </section>
      )}

      {period === "MONTHLY" && (
        <section className="space-y-5 rounded-2xl bg-[var(--surface)] p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-medium text-[var(--text)]">
                Last 30 days
              </h2>
              <p className="num mt-1 text-sm text-[var(--muted)]">
                {data.thisMonth.completed} of {data.thisMonth.due} quests (
                {data.thisMonth.rate}%) ·{" "}
                {formatFocusMinutes(data.thisMonth.focusMin)} focus
              </p>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {data.heatmapYear.slice(-30).map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.pct}% (${day.focusMinutes}m focus)`}
                className={`num flex h-9 items-center justify-center rounded-md text-xs font-medium ${heatClass(
                  day.pct,
                  day.isRestDay
                )}`}
              >
                {day.date.slice(8)}
              </div>
            ))}
          </div>

          <FlexibleList
            title="Flexible monthly quests"
            items={data.flexibleStatus.monthly}
          />
        </section>
      )}

      {period === "YEARLY" && (
        <section className="space-y-5 rounded-2xl bg-[var(--surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-medium text-[var(--text)]">
              365-day heatmap
            </h2>
            <div className="flex items-center gap-2 text-xs text-[var(--faint)]">
              <span>0%</span>
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-0)]" />
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-1)]" />
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-2)]" />
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-3)]" />
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-4)]" />
              <span>100%</span>
              <span className="ml-2 h-2.5 w-2.5 rounded-xs border border-[var(--warning)] bg-[var(--pill-warning-bg)]" />
              <span>Rest</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {data.heatmapYear.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.pct}%${day.isRestDay ? " (Rest Day)" : ""}`}
                className={`h-2.5 w-2.5 rounded-xs ${heatClass(
                  day.pct,
                  day.isRestDay
                )}`}
              />
            ))}
          </div>

          <FlexibleList
            title="Flexible yearly quests"
            items={data.flexibleStatus.yearly}
          />
        </section>
      )}

      <section className="space-y-3 rounded-2xl bg-[var(--surface)] p-5">
        <h2 className="text-base font-medium text-[var(--text)]">
          Recent focus sessions
        </h2>
        {data.recentFocusSessions.length === 0 ? (
          <EmptyState message="No completed focus sessions recorded yet." />
        ) : (
          <ul className="divide-y divide-[var(--rule)]">
            {data.recentFocusSessions.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-medium text-[var(--text)]">
                    {s.label ?? s.questTitle ?? "Free focus"}
                  </span>
                  {s.label && s.questTitle && (
                    <span className="ml-2 text-xs text-[var(--muted)]">
                      · {s.questTitle}
                    </span>
                  )}
                </div>
                <div className="num flex shrink-0 items-center gap-3 text-xs text-[var(--muted)]">
                  <span>{formatFocusMinutes(s.durationMin)}</span>
                  {s.completedAt && (
                    <span className="text-[var(--faint)]">
                      {s.completedAt.slice(0, 10)}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

"use client";

import { CheckCircle2, Circle } from "lucide-react";
import type {
  DailyCompletionPoint,
  PeriodRateSummary,
  QuestConsistencyItem,
} from "@/lib/analytics";
import { formatFocusMinutesId } from "@/lib/ui-labels";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";

export function formatRate(rate: number | null): string {
  return rate === null ? "—" : `${rate}%`;
}

export function heatClass(point: DailyCompletionPoint): string {
  if (point.isRestDay) {
    return "bg-[var(--pill-warning-bg)] border border-[var(--warning)]";
  }
  if (point.rate === null) {
    return "bg-[var(--ground)] border border-[var(--border)]";
  }
  if (point.rate === 0) return "bg-[var(--heat-0)]";
  if (point.rate < 35) return "bg-[var(--heat-1)]";
  if (point.rate < 70) return "bg-[var(--heat-2)]";
  if (point.rate < 100) return "bg-[var(--heat-3)]";
  return "bg-[var(--heat-4)] text-[var(--primary-ink)]";
}

export function heatTitle(p: DailyCompletionPoint): string {
  if (p.isRestDay) return `${p.date}: Hari istirahat`;
  if (p.rate === null) return `${p.date}: Tidak ada tugas terjadwal`;
  return `${p.date}: ${p.completedCount}/${p.dueCount} (${p.rate}%) · ${p.missedCount} terlewat · ${p.focusMinutes} mnt fokus`;
}

export function PeriodDelta({
  current,
  previous,
}: {
  current: PeriodRateSummary;
  previous: PeriodRateSummary;
}) {
  if (current.avgDailyRate === null || previous.avgDailyRate === null) {
    return (
      <div className="num text-xs text-[var(--faint)]">— dibanding minggu lalu</div>
    );
  }
  const diff = current.avgDailyRate - previous.avgDailyRate;
  const tone =
    diff === 0
      ? "text-[var(--faint)]"
      : diff > 0
        ? "text-[var(--positive)]"
        : "text-[var(--negative)]";
  const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
  return (
    <div className={`num text-xs ${tone}`}>
      {sign}
      {Math.abs(diff)}% dari minggu lalu
    </div>
  );
}

export function PeriodRateHeader({
  title,
  summary,
  trailing,
}: {
  title: string;
  summary: PeriodRateSummary;
  trailing: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <div>
        <h2 className="text-sm font-semibold text-[var(--text)] sm:text-base">
          {title}
        </h2>
        <p className="num mt-0.5 text-xs text-[var(--muted)] sm:text-sm">
          {summary.completed}/{summary.due} · {summary.missed} terlewat ·{" "}
          {formatFocusMinutesId(summary.focusMin)}
        </p>
      </div>
      <div className="text-right">
        <div className="num text-xl font-medium text-[var(--text)] sm:text-2xl">
          {formatRate(summary.avgDailyRate)}
        </div>
        {trailing}
      </div>
    </div>
  );
}

export function QuestConsistencyList({
  items,
  label,
}: {
  items: QuestConsistencyItem[];
  label: string;
}) {
  return (
    <div className="border-t border-[var(--border)] pt-3.5">
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-[var(--text)]">{label}</h3>
        <span className="text-xs text-[var(--faint)]">Terendah di atas</span>
      </div>
      {items.length === 0 ? (
        <EmptyState message="Tidak ada tugas terjadwal di tampilan ini." />
      ) : (
        <ul className="divide-y divide-[var(--rule)]">
          {items.map((item) => {
            const pct = item.rate ?? 0;
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium text-[var(--text)]">
                      {item.title}
                    </span>
                    {item.category === "BASELINE" && (
                      <StatusPill tone="neutral">Basics</StatusPill>
                    )}
                  </div>
                  <div className="mt-1.5 h-1 w-full max-w-xs overflow-hidden rounded-full bg-[var(--raised)]">
                    <div
                      className="h-full bg-[var(--accent)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="num flex shrink-0 items-center gap-3 text-xs">
                  <span className="text-[var(--muted)]">
                    {item.completedDays}/{item.dueDays} hr
                  </span>
                  {item.focusMinutes > 0 && (
                    <span className="text-[var(--faint)]">
                      {formatFocusMinutesId(item.focusMinutes)}
                    </span>
                  )}
                  <span className="w-10 text-right font-medium text-[var(--text)]">
                    {formatRate(item.rate)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function FlexibleList({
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
        <EmptyState message={`Belum ada ${title.toLowerCase()}.`} />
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
                  q.completed
                    ? "text-[var(--faint)] line-through"
                    : "text-[var(--text)]"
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

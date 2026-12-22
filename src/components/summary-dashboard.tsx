"use client";

import { useEffect, useState, useTransition } from "react";
import { CheckCircle2, Circle, Trash2 } from "lucide-react";
import type {
  DailyCompletionPoint,
  GrowthTrendStatus,
  PeriodRateSummary,
  QuestConsistencyItem,
} from "@/lib/analytics";
import type {
  DashboardGrowthMetricDTO,
  SummaryAnalyticsDTO,
} from "@/lib/cached-queries";
import {
  formatFocusMinutes,
  formatMetricValue,
  formatSignedDelta,
  parseStringToDecimal,
  sanitizeDecimalInput,
} from "@/lib/formatters";
import {
  deleteGrowthLogAction,
  logGrowthEntryAction,
} from "@/actions/growth-actions";
import { GrowthTrendChart } from "@/components/charts/growth-trend-chart";
import { RoutineCompletionChart } from "@/components/charts/routine-completion-chart";
import { Button } from "@/components/ui/button";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";

type SectionTab = "ROUTINE" | "GROWTH";
type PeriodKey = "WEEKLY" | "MONTHLY" | "YEARLY";
type CategoryFilter = "ALL" | "DISCIPLINE";

const SECTION_TABS: TabOption<SectionTab>[] = [
  { key: "ROUTINE", label: "Routine" },
  { key: "GROWTH", label: "Growth" },
];

const PERIOD_TABS: TabOption<PeriodKey>[] = [
  { key: "WEEKLY", label: "7 days" },
  { key: "MONTHLY", label: "30 days" },
  { key: "YEARLY", label: "365 days" },
];

function heatClass(point: DailyCompletionPoint): string {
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

function heatTitle(p: DailyCompletionPoint): string {
  if (p.isRestDay) return `${p.date}: Rest day`;
  if (p.rate === null) return `${p.date}: No quests scheduled`;
  return `${p.date}: ${p.completedCount}/${p.dueCount} (${p.rate}%) · ${p.missedCount} missed · ${p.focusMinutes}m focus`;
}

function trendBadge(status: GrowthTrendStatus) {
  if (status === "IMPROVING") {
    return <StatusPill tone="positive">Improving</StatusPill>;
  }
  if (status === "REGRESSING") {
    return <StatusPill tone="negative">Regressing</StatusPill>;
  }
  if (status === "PLATEAU") {
    return <StatusPill tone="warning">Plateau</StatusPill>;
  }
  return <StatusPill tone="neutral">Need more data</StatusPill>;
}

function formatRate(rate: number | null): string {
  return rate === null ? "—" : `${rate}%`;
}

function PeriodDelta({
  current,
  previous,
}: {
  current: PeriodRateSummary;
  previous: PeriodRateSummary;
}) {
  if (current.avgDailyRate === null || previous.avgDailyRate === null) {
    return <div className="num text-xs text-[var(--faint)]">— vs last week</div>;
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
      {Math.abs(diff)}% vs last week
    </div>
  );
}

function QuestConsistencyList({
  items,
  label,
}: {
  items: QuestConsistencyItem[];
  label: string;
}) {
  return (
    <div className="border-t border-[var(--border)] pt-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-[var(--text)]">{label}</h3>
        <span className="text-xs text-[var(--faint)]">
          Sorted weakest first to surface bottlenecks
        </span>
      </div>
      {items.length === 0 ? (
        <EmptyState message="No scheduled routine quests in this view." />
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
                    {item.completedDays}/{item.dueDays}d
                  </span>
                  {item.focusMinutes > 0 && (
                    <span className="text-[var(--faint)]">
                      {formatFocusMinutes(item.focusMinutes)}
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

function GrowthMetricCard({
  metric,
  activeDate,
}: {
  metric: DashboardGrowthMetricDTO;
  activeDate: string;
}) {
  const [val, setVal] = useState(
    metric.todayValue !== null ? String(metric.todayValue) : ""
  );
  const [note, setNote] = useState(metric.todayNote ?? "");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setVal(metric.todayValue !== null ? String(metric.todayValue) : "");
    setNote(metric.todayNote ?? "");
  }, [metric.todayValue, metric.todayNote]);

  const deltaTone =
    metric.stats.isImproving === true
      ? "text-[var(--positive)]"
      : metric.stats.isImproving === false
        ? "text-[var(--negative)]"
        : "text-[var(--faint)]";

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = val.trim();
    if (!trimmed || parseStringToDecimal(trimmed) === null) return;
    startTransition(async () => {
      await logGrowthEntryAction({
        metricId: metric.id,
        value: trimmed,
        activeDate,
        note: note.trim() || undefined,
      });
    });
  };

  const handleDeleteLog = (logId: string) => {
    startTransition(async () => {
      await deleteGrowthLogAction(logId);
    });
  };

  const recentLogs = [...metric.logs].reverse().slice(0, 5);

  return (
    <section className="space-y-4 rounded-2xl bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-[var(--text)]">
              {metric.title}
            </h2>
            {trendBadge(metric.stats.trendStatus)}
            {metric.autoLogFocus && (
              <StatusPill tone="positive">Auto focus</StatusPill>
            )}
          </div>
          {metric.description && (
            <p className="mt-1 text-xs text-[var(--muted)]">
              {metric.description}
            </p>
          )}
          {metric.linkedRoutine && (
            <p className="num mt-1 text-xs text-[var(--faint)]">
              Linked routine:{" "}
              <span className="text-[var(--muted)]">
                {metric.linkedRoutine.title}
              </span>{" "}
              · 7d {formatRate(metric.linkedRoutine.rate7d)} · 30d{" "}
              {formatRate(metric.linkedRoutine.rate30d)}
            </p>
          )}
        </div>

        <div className="text-right">
          <div className="num text-2xl font-medium text-[var(--text)]">
            {metric.stats.latestValue !== null
              ? formatMetricValue(metric.stats.latestValue, metric.unit)
              : "—"}
          </div>
          <div className={`num text-xs ${deltaTone}`}>
            {metric.stats.delta !== null &&
            metric.stats.trendStatus !== "INSUFFICIENT"
              ? `${formatSignedDelta(metric.stats.delta, metric.unit)} from start`
              : metric.targetValue !== null
                ? `Target ${formatMetricValue(metric.targetValue, metric.unit)}`
                : "1st entry starts baseline"}
          </div>
        </div>
      </div>

      {metric.stats.progressPct !== null && (
        <div className="space-y-1">
          <div className="num flex justify-between text-xs text-[var(--faint)]">
            <span>
              Start{" "}
              {metric.stats.baselineValue !== null
                ? formatMetricValue(metric.stats.baselineValue, metric.unit)
                : "—"}
            </span>
            <span>
              {metric.stats.progressPct}% to{" "}
              {metric.targetValue !== null
                ? formatMetricValue(metric.targetValue, metric.unit)
                : "target"}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--raised)]">
            <div
              className="h-full bg-[var(--accent)]"
              style={{ width: `${metric.stats.progressPct}%` }}
            />
          </div>
        </div>
      )}

      <GrowthTrendChart
        title={metric.title}
        unit={metric.unit}
        logs={metric.logs}
        startValue={metric.startValue}
        targetValue={metric.targetValue}
        trendStatus={metric.stats.trendStatus}
      />

      <form
        onSubmit={handleLog}
        className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3"
      >
        <label className="flex items-center gap-1.5 text-xs text-[var(--faint)]">
          <input
            type="text"
            inputMode="decimal"
            required
            aria-label={`Log ${metric.title} for ${activeDate}`}
            value={val}
            onChange={(e) => setVal(sanitizeDecimalInput(e.target.value))}
            placeholder={metric.todayValue !== null ? String(metric.todayValue) : "0"}
            className="num h-9 w-24 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--text)]"
          />
          <span>{metric.unit}</span>
        </label>
        <input
          type="text"
          maxLength={200}
          aria-label={`${metric.title} entry note`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (optional)"
          className="h-9 min-w-36 flex-1 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-2.5 text-xs text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]"
        />
        <Button type="submit" variant="secondary" disabled={isPending}>
          {metric.todayValue !== null ? "Update today" : "Log today"}
        </Button>
      </form>

      {recentLogs.length > 0 && (
        <ul className="divide-y divide-[var(--rule)] border-t border-[var(--border)] pt-2">
          {recentLogs.map((log) => (
            <li
              key={log.id}
              className="flex items-center justify-between gap-2 py-2 text-xs"
            >
              <div className="num flex min-w-0 items-center gap-2.5">
                <span className="text-[var(--faint)]">{log.activeDate}</span>
                <span className="font-medium text-[var(--text)]">
                  {formatMetricValue(log.value, metric.unit)}
                </span>
                {log.note && (
                  <span className="truncate text-[var(--muted)]">
                    {log.note}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDeleteLog(log.id)}
                aria-label={`Delete entry on ${log.activeDate}`}
                className="rounded-full p-1 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function SummaryDashboard({ data }: { data: SummaryAnalyticsDTO }) {
  const [section, setSection] = useState<SectionTab>("ROUTINE");
  const [period, setPeriod] = useState<PeriodKey>("MONTHLY");
  const [categoryFilter, setCategoryFilter] =
    useState<CategoryFilter>("ALL");

  const useDiscipline = categoryFilter === "DISCIPLINE";
  const series30d = useDiscipline
    ? data.disciplineStats.dailySeries30d
    : data.dailySeries30d;
  const series7d = series30d.slice(-7);
  const weekSummary = useDiscipline
    ? data.disciplineStats.thisWeek
    : data.thisWeek;
  const lastWeekSummary = useDiscipline
    ? data.disciplineStats.lastWeek
    : data.lastWeek;
  const monthSummary = useDiscipline
    ? data.disciplineStats.thisMonth
    : data.thisMonth;

  const breakdown7d = useDiscipline
    ? data.questBreakdown7d.filter((q) => q.category === "DISCIPLINE")
    : data.questBreakdown7d;
  const breakdown30d = useDiscipline
    ? data.questBreakdown30d.filter((q) => q.category === "DISCIPLINE")
    : data.questBreakdown30d;

  const improvingCount = data.growthMetrics.filter(
    (m) => m.stats.trendStatus === "IMPROVING"
  ).length;
  const disciplineRate30 = data.disciplineStats.thisMonth.avgDailyRate;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text)]">Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Separate daily routine consistency from progressive growth outcomes.
        </p>
      </div>

      <DividedKpiStrip
        items={[
          { label: "Current streak", value: `${data.currentStreak}d` },
          {
            label: "Discipline avg (30d)",
            value: formatRate(disciplineRate30),
          },
          {
            label: "Growth improving",
            value:
              data.growthMetrics.length > 0
                ? `${improvingCount}/${data.growthMetrics.length}`
                : "—",
          },
          {
            label: "Focus time (365d)",
            value: formatFocusMinutes(data.totalFocusYear),
          },
        ]}
      />

      <UnderlineTabs
        tabs={SECTION_TABS}
        active={section}
        onChange={setSection}
        ariaLabel="Dashboard analytics section"
      />

      {section === "ROUTINE" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <UnderlineTabs
              tabs={PERIOD_TABS}
              active={period}
              onChange={setPeriod}
              ariaLabel="Routine time period"
            />

            {period !== "YEARLY" && (
              <div
                role="group"
                aria-label="Routine category filter"
                className="flex items-center gap-1 rounded-full bg-[var(--surface)] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setCategoryFilter("ALL")}
                  aria-pressed={!useDiscipline}
                  className={`h-8 rounded-full px-3 text-xs font-medium transition-colors ${
                    !useDiscipline
                      ? "bg-[var(--raised)] text-[var(--text)]"
                      : "text-[var(--faint)] hover:text-[var(--muted)]"
                  }`}
                >
                  All routines
                </button>
                <button
                  type="button"
                  onClick={() => setCategoryFilter("DISCIPLINE")}
                  aria-pressed={useDiscipline}
                  className={`h-8 rounded-full px-3 text-xs font-medium transition-colors ${
                    useDiscipline
                      ? "bg-[var(--raised)] text-[var(--text)]"
                      : "text-[var(--faint)] hover:text-[var(--muted)]"
                  }`}
                >
                  Discipline only
                </button>
              </div>
            )}
          </div>

          {period === "WEEKLY" && (
            <section className="space-y-5 rounded-2xl bg-[var(--surface)] p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h2 className="text-base font-medium text-[var(--text)]">
                    Last 7 days
                    {useDiscipline ? " · Discipline" : ""}
                  </h2>
                  <p className="num mt-1 text-sm text-[var(--muted)]">
                    {weekSummary.completed}/{weekSummary.due} done ·{" "}
                    {weekSummary.missed} missed · aggregate{" "}
                    {formatRate(weekSummary.aggregateRate)} ·{" "}
                    {formatFocusMinutes(weekSummary.focusMin)} focus
                  </p>
                </div>
                <div className="text-right">
                  <div className="num text-2xl font-medium text-[var(--text)]">
                    {formatRate(weekSummary.avgDailyRate)}
                  </div>
                  <PeriodDelta
                    current={weekSummary}
                    previous={lastWeekSummary}
                  />
                </div>
              </div>

              <RoutineCompletionChart
                points={series7d}
                avgDailyRate={weekSummary.avgDailyRate}
                activeDate={data.activeDate}
                title="7-day routine completion chart"
              />

              <QuestConsistencyList
                items={breakdown7d}
                label="Per-routine consistency (7d)"
              />

              <FlexibleList
                title="Flexible weekly quests"
                items={data.flexibleStatus.weekly}
              />
            </section>
          )}

          {period === "MONTHLY" && (
            <section className="space-y-5 rounded-2xl bg-[var(--surface)] p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h2 className="text-base font-medium text-[var(--text)]">
                    Last 30 days
                    {useDiscipline ? " · Discipline" : ""}
                  </h2>
                  <p className="num mt-1 text-sm text-[var(--muted)]">
                    {monthSummary.completed}/{monthSummary.due} done ·{" "}
                    {monthSummary.missed} missed · aggregate{" "}
                    {formatRate(monthSummary.aggregateRate)} ·{" "}
                    {formatFocusMinutes(monthSummary.focusMin)} focus
                  </p>
                </div>
                <div className="text-right">
                  <div className="num text-2xl font-medium text-[var(--text)]">
                    {formatRate(monthSummary.avgDailyRate)}
                  </div>
                  <div className="text-xs text-[var(--faint)]">
                    Avg daily rate
                  </div>
                </div>
              </div>

              <RoutineCompletionChart
                points={series30d}
                avgDailyRate={monthSummary.avgDailyRate}
                activeDate={data.activeDate}
                title="30-day routine completion chart"
              />

              <div className="border-t border-[var(--border)] pt-4">
                <h3 className="mb-3 text-sm font-medium text-[var(--text)]">
                  Calendar view (30d)
                </h3>
                <div className="grid grid-cols-7 gap-1.5">
                  {series30d.map((day) => (
                    <div
                      key={day.date}
                      title={heatTitle(day)}
                      className={`num flex h-9 items-center justify-center rounded-md text-xs font-medium ${heatClass(
                        day
                      )}`}
                    >
                      {day.date.slice(8)}
                    </div>
                  ))}
                </div>
              </div>

              <QuestConsistencyList
                items={breakdown30d}
                label="Per-routine consistency (30d)"
              />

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
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--faint)]">
                  <span>None</span>
                  <span className="h-2.5 w-2.5 rounded-xs border border-[var(--border)] bg-[var(--ground)]" />
                  <span>0%</span>
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-0)]" />
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-1)]" />
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-2)]" />
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-3)]" />
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-4)]" />
                  <span>100%</span>
                  <span className="ml-1 h-2.5 w-2.5 rounded-xs border border-[var(--warning)] bg-[var(--pill-warning-bg)]" />
                  <span>Rest</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {data.heatmapYear.map((day) => (
                  <div
                    key={day.date}
                    title={heatTitle(day)}
                    className={`h-2.5 w-2.5 rounded-xs ${heatClass(day)}`}
                  />
                ))}
              </div>

              <FlexibleList
                title="Flexible yearly quests"
                items={data.flexibleStatus.yearly}
              />
            </section>
          )}
        </div>
      )}

      {section === "GROWTH" && (
        <div className="space-y-4">
          {data.growthMetrics.length === 0 ? (
            <section className="rounded-2xl bg-[var(--surface)] p-5">
              <EmptyState message="No growth metrics created yet. Add one in Manage → Growth metrics." />
            </section>
          ) : (
            data.growthMetrics.map((metric) => (
              <GrowthMetricCard
                key={metric.id}
                metric={metric}
                activeDate={data.activeDate}
              />
            ))
          )}
        </div>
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

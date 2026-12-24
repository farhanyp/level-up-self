"use client";

import { useState } from "react";
import { Clock, Flame, Target, TrendingUp } from "lucide-react";
import type { SummaryAnalyticsDTO } from "@/lib/cached-queries";
import { formatFocusMinutesId } from "@/lib/ui-labels";
import { RoutineCompletionChart } from "@/components/charts/routine-completion-chart";
import { GrowthMetricCard } from "@/components/dashboard/growth-metric-card";
import {
  FlexibleList,
  PeriodDelta,
  PeriodRateHeader,
  QuestConsistencyList,
  formatRate,
  heatClass,
  heatTitle,
} from "@/components/dashboard/routine-widgets";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";

type SectionTab = "ROUTINE" | "GROWTH";
type PeriodKey = "WEEKLY" | "MONTHLY" | "YEARLY";
type CategoryFilter = "ALL" | "DISCIPLINE";

const SECTION_TABS: TabOption<SectionTab>[] = [
  { key: "ROUTINE", label: "Rutinitas" },
  { key: "GROWTH", label: "Progres" },
];

const PERIOD_TABS: TabOption<PeriodKey>[] = [
  { key: "WEEKLY", label: "7 hari" },
  { key: "MONTHLY", label: "30 hari" },
  { key: "YEARLY", label: "365 hari" },
];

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
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
          Statistik
        </h1>
        <span className="num text-xs text-[var(--faint)]">{data.activeDate}</span>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "Beruntun",
            value: `${data.currentStreak} hr`,
            icon: Flame,
            tone: data.currentStreak > 0 ? "positive" : "default",
          },
          {
            label: "Disiplin (30 hr)",
            value: formatRate(disciplineRate30),
            icon: Target,
          },
          {
            label: "Progres naik",
            value:
              data.growthMetrics.length > 0
                ? `${improvingCount}/${data.growthMetrics.length}`
                : "—",
            icon: TrendingUp,
          },
          {
            label: "Fokus (365 hr)",
            value: formatFocusMinutesId(data.totalFocusYear),
            icon: Clock,
          },
        ]}
      />

      <UnderlineTabs
        tabs={SECTION_TABS}
        active={section}
        onChange={setSection}
        ariaLabel="Bagian statistik"
      />

      {section === "ROUTINE" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <UnderlineTabs
              tabs={PERIOD_TABS}
              active={period}
              onChange={setPeriod}
              ariaLabel="Periode rutinitas"
            />

            {period !== "YEARLY" && (
              <div
                role="group"
                aria-label="Filter kategori rutinitas"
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
                  Semua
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
                  Disiplin saja
                </button>
              </div>
            )}
          </div>

          {period === "WEEKLY" && (
            <section className="space-y-5 rounded-2xl bg-[var(--surface)] p-5">
              <PeriodRateHeader
                title={`7 hari terakhir${useDiscipline ? " · Disiplin" : ""}`}
                summary={weekSummary}
                trailing={
                  <PeriodDelta
                    current={weekSummary}
                    previous={lastWeekSummary}
                  />
                }
              />

              <RoutineCompletionChart
                points={series7d}
                avgDailyRate={weekSummary.avgDailyRate}
                activeDate={data.activeDate}
                title="Grafik rutinitas 7 hari"
              />

              <QuestConsistencyList
                items={breakdown7d}
                label="Konsistensi per tugas (7 hr)"
              />

              <FlexibleList
                title="Tugas fleksibel mingguan"
                items={data.flexibleStatus.weekly}
              />
            </section>
          )}

          {period === "MONTHLY" && (
            <section className="space-y-5 rounded-2xl bg-[var(--surface)] p-5">
              <PeriodRateHeader
                title={`30 hari terakhir${useDiscipline ? " · Disiplin" : ""}`}
                summary={monthSummary}
                trailing={
                  <div className="text-xs text-[var(--faint)]">
                    Rata-rata harian
                  </div>
                }
              />

              <RoutineCompletionChart
                points={series30d}
                avgDailyRate={monthSummary.avgDailyRate}
                activeDate={data.activeDate}
                title="Grafik rutinitas 30 hari"
              />

              <div className="border-t border-[var(--border)] pt-4">
                <h3 className="mb-3 text-sm font-medium text-[var(--text)]">
                  Kalender (30 hr)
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
                label="Konsistensi per tugas (30 hr)"
              />

              <FlexibleList
                title="Tugas fleksibel bulanan"
                items={data.flexibleStatus.monthly}
              />
            </section>
          )}

          {period === "YEARLY" && (
            <section className="space-y-5 rounded-2xl bg-[var(--surface)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-medium text-[var(--text)]">
                  Peta konsistensi 365 hari
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--faint)]">
                  <span>Kosong</span>
                  <span className="h-2.5 w-2.5 rounded-xs border border-[var(--border)] bg-[var(--ground)]" />
                  <span>0%</span>
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-0)]" />
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-1)]" />
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-2)]" />
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-3)]" />
                  <span className="h-2.5 w-2.5 rounded-xs bg-[var(--heat-4)]" />
                  <span>100%</span>
                  <span className="ml-1 h-2.5 w-2.5 rounded-xs border border-[var(--warning)] bg-[var(--pill-warning-bg)]" />
                  <span>Istirahat</span>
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
                title="Tugas fleksibel tahunan"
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
              <EmptyState message="Belum ada target progres. Tambah di Kelola → Target Progres." />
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

      <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text)] sm:text-base">
          <Clock aria-hidden="true" className="h-4 w-4 text-[var(--faint)]" />
          <span>Sesi fokus terbaru</span>
        </h2>
        {data.recentFocusSessions.length === 0 ? (
          <EmptyState icon={Clock} message="Belum ada sesi fokus." />
        ) : (
          <ul className="divide-y divide-[var(--rule)]">
            {data.recentFocusSessions.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-medium text-[var(--text)]">
                    {s.label ?? s.questTitle ?? "Fokus bebas"}
                  </span>
                  {s.label && s.questTitle && (
                    <span className="ml-2 text-xs text-[var(--muted)]">
                      · {s.questTitle}
                    </span>
                  )}
                </div>
                <div className="num flex shrink-0 items-center gap-3 text-xs text-[var(--muted)]">
                  <span>{formatFocusMinutesId(s.durationMin)}</span>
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

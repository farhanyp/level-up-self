"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addDays, format, parseISO } from "date-fns";
import {
  CheckCircle2,
  Circle,
  Clock,
  ListChecks,
  Moon,
  RotateCw,
} from "lucide-react";
import type { GrowthMetricDTO, QuestDTO } from "@/lib/cached-queries";
import { formatFrequencyId } from "@/lib/ui-labels";
import { getDueDatesInRange } from "@/lib/quest-dates";
import type { TodaySummaryDTO } from "@/services/quest.service";
import {
  toggleQuestAction,
  toggleRestDayAction,
} from "@/actions/quest-actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { INPUT_SM_CLASS } from "@/components/ui/form-controls";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { GrowthQuickLog } from "./growth-quick-log";
import { useWs } from "./ws-provider";

type BoardMode = "ROUTINE" | "GROWTH";
type TabKey = "DAILY" | "WEEKLY" | "MONTHLY" | "INTERVAL" | "CUSTOM";

const BOARD_MODES: TabOption<BoardMode>[] = [
  { key: "ROUTINE", label: "Rutinitas" },
  { key: "GROWTH", label: "Progres" },
];

const TABS: TabOption<TabKey>[] = [
  { key: "DAILY", label: "Harian" },
  { key: "WEEKLY", label: "Mingguan" },
  { key: "MONTHLY", label: "Bulanan" },
  { key: "INTERVAL", label: "Interval" },
  { key: "CUSTOM", label: "Rentang" },
];

function CycleProgressRing({ pct }: { pct: number }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, pct)) / 100) * c;
  return (
    <svg
      width="46"
      height="46"
      viewBox="0 0 46 46"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle
        cx="23"
        cy="23"
        r={r}
        fill="none"
        stroke="var(--raised)"
        strokeWidth="3.5"
      />
      <circle
        cx="23"
        cy="23"
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 23 23)"
        className="transition-[stroke-dashoffset] duration-300"
      />
      <text
        x="23"
        y="26"
        textAnchor="middle"
        fontSize="10"
        fontWeight="600"
        fill="var(--text)"
        className="num"
      >
        {pct}%
      </text>
    </svg>
  );
}

export function QuestBoard({
  initialQuests,
  initialGrowthMetrics,
  initialSummary,
  activeDate,
  resetHour,
}: {
  initialQuests: QuestDTO[];
  initialGrowthMetrics: GrowthMetricDTO[];
  initialSummary: TodaySummaryDTO;
  activeDate: string;
  resetHour: number;
}) {
  const { todaySummary, setTodaySummary } = useWs();
  const summary = todaySummary ?? initialSummary;

  const [boardMode, setBoardMode] = useState<BoardMode>("ROUTINE");
  const [tab, setTab] = useState<TabKey>("DAILY");
  const [rangeStart, setRangeStart] = useState(activeDate);
  const [rangeEnd, setRangeEnd] = useState(() =>
    format(addDays(parseISO(activeDate), 6), "yyyy-MM-dd")
  );
  const [pendingQuestId, setPendingQuestId] = useState<string | null>(null);
  const [isRestPending, startRestTransition] = useTransition();
  const [, startQuestTransition] = useTransition();

  const pct =
    summary.dueCount > 0
      ? Math.min(
          100,
          Math.round((summary.completedCount / summary.dueCount) * 100)
        )
      : 0;

  const customItems =
    tab === "CUSTOM"
      ? initialQuests
          .map((q) => ({
            quest: q,
            dueDates: getDueDatesInRange(
              q.frequencyType,
              q.scheduleConfig,
              rangeStart,
              rangeEnd
            ),
          }))
          .filter((item) => item.dueDates.length > 0)
      : [];

  const filteredQuests =
    tab === "CUSTOM"
      ? customItems.map((i) => i.quest)
      : initialQuests.filter((q) => {
          if (tab === "DAILY") return q.isDueToday;
          if (tab === "WEEKLY") return q.frequencyType === "WEEKLY";
          if (tab === "MONTHLY") return q.frequencyType === "MONTHLY";
          return (
            q.frequencyType === "EVERY_N_DAYS" || q.frequencyType === "YEARLY"
          );
        });

  const dueDateMap = new Map(
    customItems.map((item) => [item.quest.id, item.dueDates])
  );

  const handleToggle = (questId: string) => {
    setPendingQuestId(questId);
    startQuestTransition(async () => {
      try {
        const res = await toggleQuestAction(questId);
        setTodaySummary(res.todaySummary);
      } finally {
        setPendingQuestId(null);
      }
    });
  };

  const handleRestDay = () => {
    startRestTransition(async () => {
      const res = await toggleRestDayAction();
      setTodaySummary(res);
    });
  };

  const resetLabel = `${String(resetHour).padStart(2, "0")}:00`;

  return (
    <div className="space-y-4">
      {/* Cycle Progress Lead Card */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <CycleProgressRing pct={pct} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="num text-xl font-semibold text-[var(--text)] sm:text-2xl">
                  {summary.completedCount}/{summary.dueCount}
                </h1>
                {summary.isDailyClear && (
                  <StatusPill tone="positive">Tuntas</StatusPill>
                )}
                {summary.isRestDay && (
                  <StatusPill tone="warning">Istirahat</StatusPill>
                )}
              </div>
              <div className="num mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted)]">
                <span className="inline-flex items-center gap-1">
                  <Clock
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--faint)]"
                  />
                  {summary.focusMinutes}m
                </span>
                <span className="inline-flex items-center gap-1">
                  <RotateCw
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--faint)]"
                  />
                  {resetLabel}
                </span>
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            disabled={isRestPending}
            onClick={handleRestDay}
            aria-label={summary.isRestDay ? "Akhiri hari istirahat" : "Hari istirahat"}
            className="shrink-0"
          >
            <Moon aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {summary.isRestDay ? "Selesai istirahat" : "Istirahat"}
            </span>
          </Button>
        </div>

        <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--raised)]">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      <UnderlineTabs
        tabs={BOARD_MODES}
        active={boardMode}
        onChange={setBoardMode}
        ariaLabel="Mode pelacakan"
      />

      {boardMode === "GROWTH" ? (
        <GrowthQuickLog
          metrics={initialGrowthMetrics}
          activeDate={activeDate}
        />
      ) : (
        <>
          <UnderlineTabs
            tabs={TABS}
            active={tab}
            onChange={setTab}
            ariaLabel="Filter jadwal rutinitas"
          />

          {tab === "CUSTOM" && (
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
              <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                <span>Dari</span>
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className={`num min-w-0 flex-1 ${INPUT_SM_CLASS} text-xs`}
                />
              </label>
              <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                <span>Sampai</span>
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className={`num min-w-0 flex-1 ${INPUT_SM_CLASS} text-xs`}
                />
              </label>
            </div>
          )}

          {filteredQuests.length === 0 ? (
            <div className="space-y-2.5">
              <EmptyState
                icon={ListChecks}
                message={
                  initialQuests.length === 0
                    ? "Belum ada tugas."
                    : "Tidak ada tugas di jadwal ini."
                }
              />
              {initialQuests.length === 0 && (
                <div className="flex justify-center">
                  <Link
                    href="/quests"
                    className="text-xs font-medium text-[var(--text)] underline underline-offset-4"
                  >
                    Tambah tugas di Kelola
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
              {filteredQuests.map((q) => {
                const dates = dueDateMap.get(q.id);
                const busy = pendingQuestId === q.id;
                const toggleDisabled =
                  busy || (tab === "CUSTOM" && !q.isDueToday && !q.isFlexible);

                return (
                  <li
                    key={q.id}
                    className="flex min-h-12 items-center justify-between gap-2.5 py-2.5"
                  >
                    <button
                      type="button"
                      disabled={toggleDisabled}
                      onClick={() => handleToggle(q.id)}
                      className="flex min-w-0 flex-1 items-start gap-2.5 text-left disabled:opacity-50"
                    >
                      {q.completed ? (
                        <CheckCircle2
                          aria-hidden="true"
                          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]"
                        />
                      ) : (
                        <Circle
                          aria-hidden="true"
                          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--control)]"
                        />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`truncate text-sm font-medium ${
                            q.completed
                              ? "text-[var(--faint)] line-through"
                              : "text-[var(--text)]"
                          }`}
                        >
                          {q.title}
                        </div>
                        {q.description && (
                          <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                            {q.description}
                          </p>
                        )}
                        {dates && (
                          <p className="num mt-0.5 text-xs text-[var(--faint)]">
                            {dates.slice(0, 4).join(", ")}
                            {dates.length > 4 ? ` +${dates.length - 4}` : ""}
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {q.category === "BASELINE" && (
                        <StatusPill tone="neutral" className="hidden sm:inline-flex">
                          Dasar
                        </StatusPill>
                      )}
                      <StatusPill tone="neutral">
                        {formatFrequencyId(q.frequencyType, q.scheduleConfig)}
                      </StatusPill>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

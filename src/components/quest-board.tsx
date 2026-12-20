"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addDays, format, parseISO } from "date-fns";
import { CheckCircle2, Circle } from "lucide-react";
import type { GrowthMetricDTO, QuestDTO } from "@/lib/cached-queries";
import { formatFrequencyLabel } from "@/lib/formatters";
import { getDueDatesInRange } from "@/lib/quest-dates";
import type { TodaySummaryDTO } from "@/services/quest.service";
import { toggleQuestAction, toggleRestDayAction } from "@/actions/quest-actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { GrowthQuickLog } from "./growth-quick-log";
import { useWs } from "./ws-provider";

type BoardMode = "ROUTINE" | "GROWTH";
type TabKey = "DAILY" | "WEEKLY" | "MONTHLY" | "INTERVAL" | "CUSTOM";

const BOARD_MODES: TabOption<BoardMode>[] = [
  { key: "ROUTINE", label: "Routine" },
  { key: "GROWTH", label: "Growth" },
];

const TABS: TabOption<TabKey>[] = [
  { key: "DAILY", label: "Daily" },
  { key: "WEEKLY", label: "Weekly" },
  { key: "MONTHLY", label: "Monthly" },
  { key: "INTERVAL", label: "Interval" },
  { key: "CUSTOM", label: "Custom range" },
];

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
      ? Math.min(100, Math.round((summary.completedCount / summary.dueCount) * 100))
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
    <div className="space-y-5">
      {/* Cycle Progress Lead Card */}
      <section className="rounded-2xl bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="num text-2xl font-semibold text-[var(--text)]">
                {summary.completedCount} of {summary.dueCount} quests due
              </h1>
              {summary.isDailyClear && (
                <StatusPill tone="positive">Daily Clear</StatusPill>
              )}
              {summary.isRestDay && (
                <StatusPill tone="warning">Rest Day</StatusPill>
              )}
            </div>
            <p className="num mt-1 text-sm text-[var(--muted)]">
              {pct}% complete · {summary.focusMinutes}m focus · Reset {resetLabel}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={isRestPending}
              onClick={handleRestDay}
            >
              {summary.isRestDay ? "End rest day" : "Rest day"}
            </Button>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--raised)]">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      {/* Routine / Growth Mode Switcher */}
      <UnderlineTabs
        tabs={BOARD_MODES}
        active={boardMode}
        onChange={setBoardMode}
        ariaLabel="Tracking mode"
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
            ariaLabel="Routine schedule filter"
          />

          {tab === "CUSTOM" && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[var(--surface)] px-4 py-3">
              <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <span>From</span>
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="num h-9 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--text)]"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <span>To</span>
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="num h-9 rounded-lg border border-[var(--control)] bg-[var(--ground)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--text)]"
                />
              </label>
              <span className="text-xs text-[var(--faint)]">
                Max 31-day preview. Toggling updates today ({activeDate}).
              </span>
            </div>
          )}

          {filteredQuests.length === 0 ? (
            <div className="space-y-3">
              <EmptyState
                message={
                  initialQuests.length === 0
                    ? "No quests created yet."
                    : "No quests scheduled in this view."
                }
              />
              {initialQuests.length === 0 && (
                <div className="flex justify-center">
                  <Link
                    href="/quests"
                    className="text-xs font-medium text-[var(--text)] underline underline-offset-4"
                  >
                    Create your first quest in Manage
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
                    className="flex min-h-14 items-center justify-between gap-3 py-3"
                  >
                    <button
                      type="button"
                      disabled={toggleDisabled}
                      onClick={() => handleToggle(q.id)}
                      className="flex flex-1 items-start gap-3 text-left disabled:opacity-50"
                    >
                      {q.completed ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                      ) : (
                        <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--control)]" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium ${
                            q.completed
                              ? "text-[var(--faint)] line-through"
                              : "text-[var(--text)]"
                          }`}
                        >
                          {q.title}
                        </div>
                        {q.description && (
                          <p className="mt-0.5 text-xs text-[var(--muted)]">
                            {q.description}
                          </p>
                        )}
                        {dates && (
                          <p className="num mt-1 text-xs text-[var(--faint)]">
                            Due on: {dates.slice(0, 4).join(", ")}
                            {dates.length > 4 ? ` +${dates.length - 4} more` : ""}
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2">
                      {q.category === "BASELINE" && (
                        <StatusPill tone="neutral">Basics</StatusPill>
                      )}
                      <StatusPill tone="neutral">
                        {formatFrequencyLabel(q.frequencyType, q.scheduleConfig)}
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

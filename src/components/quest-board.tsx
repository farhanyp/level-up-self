"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Circle, Pencil, Plus, Trash2 } from "lucide-react";
import type { QuestDTO } from "@/lib/cached-queries";
import { formatFrequencyLabel } from "@/lib/formatters";
import type { TodaySummaryDTO } from "@/services/quest.service";
import {
  archiveQuestAction,
  toggleQuestAction,
  toggleRestDayAction,
} from "@/actions/quest-actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { QuestFormModal } from "./quest-form-modal";
import { useWs } from "./ws-provider";

type TabKey =
  | "TODAY"
  | "DAILY"
  | "EVERY_N_DAYS"
  | "WEEKLY"
  | "MONTHLY"
  | "YEARLY";

const TABS: TabOption<TabKey>[] = [
  { key: "TODAY", label: "Today" },
  { key: "DAILY", label: "Daily" },
  { key: "EVERY_N_DAYS", label: "Interval" },
  { key: "WEEKLY", label: "Weekly" },
  { key: "MONTHLY", label: "Monthly" },
  { key: "YEARLY", label: "Yearly" },
];

export function QuestBoard({
  initialQuests,
  initialSummary,
  activeDate,
  resetHour,
}: {
  initialQuests: QuestDTO[];
  initialSummary: TodaySummaryDTO;
  activeDate: string;
  resetHour: number;
}) {
  const { todaySummary, setTodaySummary } = useWs();
  const summary = todaySummary ?? initialSummary;

  const [tab, setTab] = useState<TabKey>("TODAY");
  const [modalQuest, setModalQuest] = useState<QuestDTO | null | undefined>(
    undefined
  );
  const [isPending, startTransition] = useTransition();

  const pct =
    summary.dueCount > 0
      ? Math.min(100, Math.round((summary.completedCount / summary.dueCount) * 100))
      : 0;

  const filteredQuests = initialQuests.filter((q) => {
    if (tab === "TODAY") return q.isDueToday || q.isFlexible;
    return q.frequencyType === tab;
  });

  const handleToggle = (questId: string) => {
    startTransition(async () => {
      const res = await toggleQuestAction(questId);
      setTodaySummary(res.todaySummary);
    });
  };

  const handleRestDay = () => {
    startTransition(async () => {
      const res = await toggleRestDayAction();
      setTodaySummary(res);
    });
  };

  const handleArchive = (questId: string) => {
    startTransition(async () => {
      const res = await archiveQuestAction(questId);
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
              disabled={isPending}
              onClick={handleRestDay}
            >
              {summary.isRestDay ? "End rest day" : "Rest day"}
            </Button>
            <Button type="button" onClick={() => setModalQuest(null)}>
              <Plus className="h-4 w-4" />
              New quest
            </Button>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--raised)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      {/* Frequency Tabs */}
      <UnderlineTabs tabs={TABS} active={tab} onChange={setTab} />

      {/* Quest List */}
      {filteredQuests.length === 0 ? (
        <EmptyState message="No quests scheduled in this view." />
      ) : (
        <ul className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
          {filteredQuests.map((q) => (
            <li
              key={q.id}
              className="flex min-h-14 items-center justify-between gap-3 py-3"
            >
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleToggle(q.id)}
                className="flex flex-1 items-start gap-3 text-left"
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
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-2">
                <StatusPill tone="neutral">
                  {formatFrequencyLabel(q.frequencyType, q.scheduleConfig)}
                </StatusPill>
                <button
                  type="button"
                  onClick={() => setModalQuest(q)}
                  aria-label={`Edit ${q.title}`}
                  className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleArchive(q.id)}
                  aria-label={`Archive ${q.title}`}
                  className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {modalQuest !== undefined && (
        <QuestFormModal
          activeDate={activeDate}
          initialQuest={modalQuest}
          onClose={() => setModalQuest(undefined)}
        />
      )}
    </div>
  );
}

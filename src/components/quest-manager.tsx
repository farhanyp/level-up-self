"use client";

import { useState, useTransition } from "react";
import { Archive, ChevronDown, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { GrowthMetricDTO, QuestDTO } from "@/lib/cached-queries";
import { formatFrequencyLabel } from "@/lib/formatters";
import {
  archiveQuestAction,
  deleteQuestAction,
  restoreQuestAction,
} from "@/actions/quest-actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { GrowthManager } from "./growth-manager";
import { QuestFormModal } from "./quest-form-modal";
import { useWs } from "./ws-provider";

type TopSection = "ROUTINES" | "GROWTH";
type ManageTab =
  | "ACTIVE"
  | "DAILY"
  | "EVERY_N_DAYS"
  | "WEEKLY"
  | "MONTHLY"
  | "YEARLY"
  | "ARCHIVED";

const SECTION_TABS: TabOption<TopSection>[] = [
  { key: "ROUTINES", label: "Routines" },
  { key: "GROWTH", label: "Growth metrics" },
];

const TABS: TabOption<ManageTab>[] = [
  { key: "ACTIVE", label: "All active" },
  { key: "DAILY", label: "Daily" },
  { key: "EVERY_N_DAYS", label: "Interval" },
  { key: "WEEKLY", label: "Weekly" },
  { key: "MONTHLY", label: "Monthly" },
  { key: "YEARLY", label: "Yearly" },
  { key: "ARCHIVED", label: "Archived" },
];

export function QuestManager({
  initialQuests,
  initialGrowthMetrics,
  preservedQuestLogs = [],
  preservedGrowthLogs = [],
  activeDate,
}: {
  initialQuests: QuestDTO[];
  initialGrowthMetrics: GrowthMetricDTO[];
  preservedQuestLogs?: { id: string; questTitle: string; periodKey: string }[];
  preservedGrowthLogs?: {
    id: string;
    metricTitle: string;
    metricUnit: string;
    activeDate: string;
    value: number;
    note: string | null;
  }[];
  activeDate: string;
}) {
  const { setTodaySummary } = useWs();
  const [section, setSection] = useState<TopSection>("ROUTINES");
  const [tab, setTab] = useState<ManageTab>("ACTIVE");
  const [modalQuest, setModalQuest] = useState<QuestDTO | null | undefined>(
    undefined
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const archivedQuestCount = initialQuests.filter((q) => q.isArchived).length;
  const tabsWithCounts: TabOption<ManageTab>[] = TABS.map((t) =>
    t.key === "ARCHIVED" && archivedQuestCount > 0
      ? { ...t, label: `Archived (${archivedQuestCount})` }
      : t
  );

  const filteredQuests = initialQuests.filter((q) => {
    if (tab === "ARCHIVED") return q.isArchived;
    if (q.isArchived) return false;
    if (tab === "ACTIVE") return true;
    return q.frequencyType === tab;
  });

  const routineOptions = initialQuests
    .filter((q) => !q.isArchived)
    .map((q) => ({ id: q.id, title: q.title }));

  const handleArchive = (questId: string) => {
    setError(null);
    startTransition(async () => {
      try {
        const summary = await archiveQuestAction(questId);
        setTodaySummary(summary);
        setConfirmDeleteId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to archive quest.");
      }
    });
  };

  const handleRestore = (questId: string) => {
    setError(null);
    startTransition(async () => {
      try {
        const summary = await restoreQuestAction(questId);
        setTodaySummary(summary);
        setConfirmDeleteId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to restore quest.");
      }
    });
  };

  const handleDelete = (questId: string) => {
    setError(null);
    startTransition(async () => {
      try {
        const summary = await deleteQuestAction(questId);
        setTodaySummary(summary);
        setConfirmDeleteId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete quest.");
        setConfirmDeleteId(null);
      }
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">Manage</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Configure daily routine quests and progressive growth metrics.
            Deleting an item keeps its past logs, focus sessions, and linked
            data intact.
          </p>
        </div>

        {section === "ROUTINES" && (
          <Button type="button" onClick={() => setModalQuest(null)}>
            <Plus className="h-4 w-4" />
            New quest
          </Button>
        )}
      </div>

      <UnderlineTabs
        tabs={SECTION_TABS}
        active={section}
        onChange={setSection}
        ariaLabel="Manage section"
      />

      {section === "GROWTH" ? (
        <GrowthManager
          initialMetrics={initialGrowthMetrics}
          routineOptions={routineOptions}
          preservedLogs={preservedGrowthLogs}
        />
      ) : (
        <>
          {error && (
            <p
              role="alert"
              aria-live="polite"
              className="rounded-xl bg-[var(--pill-negative-bg)] px-4 py-3 text-sm text-[var(--pill-negative-ink)]"
            >
              {error}
            </p>
          )}

          <UnderlineTabs
            tabs={tabsWithCounts}
            active={tab}
            onChange={(next) => {
              setTab(next);
              setConfirmDeleteId(null);
            }}
            ariaLabel="Routine schedule filter"
          />

          {filteredQuests.length === 0 ? (
            <EmptyState
              message={
                tab === "ARCHIVED"
                  ? "No archived quests."
                  : "No quests configured in this category."
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
              {filteredQuests.map((q) => {
                const counts = [
                  q.logCount ? `${q.logCount} log(s)` : null,
                  q.focusCount ? `${q.focusCount} focus` : null,
                  q.linkedMetricsCount
                    ? `${q.linkedMetricsCount} metric(s)`
                    : null,
                ].filter(Boolean);

                return (
                  <li
                    key={q.id}
                    className="flex min-h-14 flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-sm font-medium ${
                          q.isArchived
                            ? "text-[var(--faint)]"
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
                      {counts.length > 0 && (
                        <p className="num mt-0.5 text-xs text-[var(--faint)]">
                          {counts.join(" · ")}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {q.category === "BASELINE" && (
                        <StatusPill tone="neutral">Basics</StatusPill>
                      )}
                      <StatusPill tone="neutral">
                        {formatFrequencyLabel(q.frequencyType, q.scheduleConfig)}
                      </StatusPill>

                      {q.isArchived ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleRestore(q.id)}
                          aria-label={`Restore ${q.title}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </button>
                      ) : (
                        <>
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
                            title="Archive quest"
                            className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}

                      {confirmDeleteId === q.id ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDelete(q.id)}
                          className="h-7 rounded-full bg-[var(--pill-negative-bg)] px-2.5 text-xs font-medium text-[var(--pill-negative-ink)]"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(q.id)}
                          aria-label={`Delete ${q.title}`}
                          title="Delete quest (logs, focus sessions, and linked metrics are kept)"
                          className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === "ARCHIVED" && preservedQuestLogs.length > 0 && (
            <details className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]">
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                Preserved logs from deleted quests ({preservedQuestLogs.length})
              </summary>
              <ul className="mt-2 divide-y divide-[var(--rule)] text-xs">
                {preservedQuestLogs.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span className="truncate text-[var(--text)]">
                      {l.questTitle}{" "}
                      <span className="text-[var(--faint)]">(deleted)</span>
                    </span>
                    <span className="num shrink-0 text-[var(--muted)]">
                      {l.periodKey}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}

          {modalQuest !== undefined && (
            <QuestFormModal
              activeDate={activeDate}
              initialQuest={modalQuest}
              onClose={() => setModalQuest(undefined)}
            />
          )}
        </>
      )}
    </div>
  );
}

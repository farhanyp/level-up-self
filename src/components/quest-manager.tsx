"use client";

import { useState, useTransition } from "react";
import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import type { GrowthMetricDTO, QuestDTO } from "@/lib/cached-queries";
import { formatFrequencyLabel } from "@/lib/formatters";
import {
  archiveQuestAction,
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
  activeDate,
}: {
  initialQuests: QuestDTO[];
  initialGrowthMetrics: GrowthMetricDTO[];
  activeDate: string;
}) {
  const { setTodaySummary } = useWs();
  const [section, setSection] = useState<TopSection>("ROUTINES");
  const [tab, setTab] = useState<ManageTab>("ACTIVE");
  const [modalQuest, setModalQuest] = useState<QuestDTO | null | undefined>(
    undefined
  );
  const [isPending, startTransition] = useTransition();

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
    startTransition(async () => {
      const summary = await archiveQuestAction(questId);
      setTodaySummary(summary);
    });
  };

  const handleRestore = (questId: string) => {
    startTransition(async () => {
      const summary = await restoreQuestAction(questId);
      setTodaySummary(summary);
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">Manage</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Configure daily routine quests and progressive growth metrics.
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
        />
      ) : (
        <>
          <UnderlineTabs
            tabs={TABS}
            active={tab}
            onChange={setTab}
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
              {filteredQuests.map((q) => (
                <li
                  key={q.id}
                  className="flex min-h-14 items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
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
                          className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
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
        </>
      )}
    </div>
  );
}

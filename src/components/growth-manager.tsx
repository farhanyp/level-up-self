"use client";

import { useState, useTransition } from "react";
import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import type { GrowthMetricDTO } from "@/lib/cached-queries";
import { formatMetricValue } from "@/lib/formatters";
import {
  archiveGrowthMetricAction,
  restoreGrowthMetricAction,
} from "@/actions/growth-actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import {
  GrowthFormModal,
  type RoutineLinkOption,
} from "./growth-form-modal";

type GrowthTab = "ACTIVE" | "ARCHIVED";

const TABS: TabOption<GrowthTab>[] = [
  { key: "ACTIVE", label: "Active" },
  { key: "ARCHIVED", label: "Archived" },
];

export function GrowthManager({
  initialMetrics,
  routineOptions,
}: {
  initialMetrics: GrowthMetricDTO[];
  routineOptions: RoutineLinkOption[];
}) {
  const [tab, setTab] = useState<GrowthTab>("ACTIVE");
  const [modalMetric, setModalMetric] = useState<
    GrowthMetricDTO | null | undefined
  >(undefined);
  const [isPending, startTransition] = useTransition();

  const filtered = initialMetrics.filter((m) =>
    tab === "ARCHIVED" ? m.isArchived : !m.isArchived
  );

  const handleArchive = (id: string) => {
    startTransition(async () => {
      await archiveGrowthMetricAction(id);
    });
  };

  const handleRestore = (id: string) => {
    startTransition(async () => {
      await restoreGrowthMetricAction(id);
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">
          Track progressive numeric milestones (e.g. reading minutes, body
          weight) without affecting daily streaks.
        </p>
        <Button type="button" onClick={() => setModalMetric(null)}>
          <Plus className="h-4 w-4" />
          New metric
        </Button>
      </div>

      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Growth metric filter"
      />

      {filtered.length === 0 ? (
        <EmptyState
          message={
            tab === "ARCHIVED"
              ? "No archived growth metrics."
              : "No growth metrics created yet."
          }
        />
      ) : (
        <ul className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
          {filtered.map((m) => (
            <li
              key={m.id}
              className="flex min-h-14 items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <div
                  className={`text-sm font-medium ${
                    m.isArchived ? "text-[var(--faint)]" : "text-[var(--text)]"
                  }`}
                >
                  {m.title}
                </div>
                <p className="num mt-0.5 text-xs text-[var(--muted)]">
                  {m.direction === "UP" ? "Higher is better" : "Lower is better"}
                  {m.targetValue !== null &&
                    ` · Target ${formatMetricValue(m.targetValue, m.unit)}`}
                  {m.linkedQuestTitle && ` · Linked to ${m.linkedQuestTitle}`}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {m.autoLogFocus && (
                  <StatusPill tone="positive">Auto focus</StatusPill>
                )}
                <StatusPill tone="neutral">{m.unit}</StatusPill>

                {m.isArchived ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleRestore(m.id)}
                    aria-label={`Restore ${m.title}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restore</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setModalMetric(m)}
                      aria-label={`Edit ${m.title}`}
                      className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleArchive(m.id)}
                      aria-label={`Archive ${m.title}`}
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

      {modalMetric !== undefined && (
        <GrowthFormModal
          initialMetric={modalMetric}
          routineOptions={routineOptions}
          onClose={() => setModalMetric(undefined)}
        />
      )}
    </div>
  );
}

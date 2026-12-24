"use client";

import { useState } from "react";
import { ChevronDown, Plus, TrendingDown, TrendingUp } from "lucide-react";
import type { GrowthMetricDTO } from "@/lib/cached-queries";
import { formatMetricValue } from "@/lib/formatters";
import {
  archiveGrowthMetricAction,
  deleteGrowthMetricAction,
  restoreGrowthMetricAction,
} from "@/actions/growth-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ConfirmDeleteButton,
  RowArchiveButton,
  RowEditButton,
  RowRestoreButton,
} from "@/components/ui/row-actions";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { useAsyncAction } from "@/components/ui/use-async-action";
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
  preservedLogs = [],
}: {
  initialMetrics: GrowthMetricDTO[];
  routineOptions: RoutineLinkOption[];
  preservedLogs?: {
    id: string;
    metricTitle: string;
    metricUnit: string;
    activeDate: string;
    value: number;
    note: string | null;
  }[];
}) {
  const [tab, setTab] = useState<GrowthTab>("ACTIVE");
  const [modalMetric, setModalMetric] = useState<
    GrowthMetricDTO | null | undefined
  >(undefined);
  const { error, confirmDeleteId, setConfirmDeleteId, isPending, runAction } =
    useAsyncAction("Action failed.");

  const archivedCount = initialMetrics.filter((m) => m.isArchived).length;
  const tabsWithCounts: TabOption<GrowthTab>[] = TABS.map((t) =>
    t.key === "ARCHIVED" && archivedCount > 0
      ? { ...t, label: `Archived (${archivedCount})` }
      : t
  );

  const filtered = initialMetrics.filter((m) =>
    tab === "ARCHIVED" ? m.isArchived : !m.isArchived
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="num text-xs text-[var(--muted)]">
          {initialMetrics.length - archivedCount} active · {archivedCount} archived
        </p>
        <Button type="button" onClick={() => setModalMetric(null)}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>New metric</span>
        </Button>
      </div>

      {error && <AlertBanner>{error}</AlertBanner>}

      <UnderlineTabs
        tabs={tabsWithCounts}
        active={tab}
        onChange={(next) => {
          setTab(next);
          setConfirmDeleteId(null);
        }}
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
              className="flex min-h-14 flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0 flex-1">
                <div
                  className={`flex items-center gap-1.5 text-sm font-medium ${
                    m.isArchived ? "text-[var(--faint)]" : "text-[var(--text)]"
                  }`}
                >
                  {m.direction === "UP" ? (
                    <TrendingUp
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]"
                    />
                  ) : (
                    <TrendingDown
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]"
                    />
                  )}
                  <span className="truncate">{m.title}</span>
                </div>
                <p className="num mt-0.5 text-xs text-[var(--muted)]">
                  {m.targetValue !== null
                    ? `Target ${formatMetricValue(m.targetValue, m.unit)}`
                    : m.direction === "UP"
                      ? "Higher better"
                      : "Lower better"}
                  {m.linkedQuestTitle && ` · ${m.linkedQuestTitle}`}
                  {m.logCount !== undefined && m.logCount > 0
                    ? ` · ${m.logCount} logs`
                    : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {m.autoLogFocus && (
                  <StatusPill tone="positive">Auto focus</StatusPill>
                )}
                <StatusPill tone="neutral">{m.unit}</StatusPill>

                {m.isArchived ? (
                  <RowRestoreButton
                    label={`Restore ${m.title}`}
                    disabled={isPending}
                    onClick={() =>
                      runAction(() => restoreGrowthMetricAction(m.id), {
                        errorMessage: "Failed to restore metric.",
                      })
                    }
                  />
                ) : (
                  <>
                    <RowEditButton
                      label={`Edit ${m.title}`}
                      onClick={() => setModalMetric(m)}
                    />
                    <RowArchiveButton
                      label={`Archive ${m.title}`}
                      title="Archive metric"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => archiveGrowthMetricAction(m.id), {
                          errorMessage: "Failed to archive metric.",
                        })
                      }
                    />
                  </>
                )}

                <ConfirmDeleteButton
                  confirming={confirmDeleteId === m.id}
                  disabled={isPending}
                  onRequestConfirm={() => setConfirmDeleteId(m.id)}
                  onConfirm={() =>
                    runAction(() => deleteGrowthMetricAction(m.id), {
                      errorMessage: "Failed to delete metric.",
                    })
                  }
                  label={`Delete ${m.title}`}
                  title="Delete metric (logged entries are kept)"
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === "ARCHIVED" && preservedLogs.length > 0 && (
        <details className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]">
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
            Preserved logs from deleted metrics ({preservedLogs.length})
          </summary>
          <ul className="mt-2 divide-y divide-[var(--rule)] text-xs">
            {preservedLogs.map((l) => (
              <li
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <span className="text-[var(--text)]">
                    {l.metricTitle}{" "}
                    <span className="text-[var(--faint)]">(deleted)</span>
                  </span>
                  {l.note && (
                    <span className="ml-2 text-[var(--faint)]">· {l.note}</span>
                  )}
                </div>
                <span className="num shrink-0 text-[var(--muted)]">
                  {formatMetricValue(l.value, l.metricUnit)} · {l.activeDate}
                </span>
              </li>
            ))}
          </ul>
        </details>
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

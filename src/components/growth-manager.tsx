"use client";

import { useState, useTransition } from "react";
import { Archive, ChevronDown, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { GrowthMetricDTO } from "@/lib/cached-queries";
import { formatMetricValue } from "@/lib/formatters";
import {
  archiveGrowthMetricAction,
  deleteGrowthMetricAction,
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const archivedCount = initialMetrics.filter((m) => m.isArchived).length;
  const tabsWithCounts: TabOption<GrowthTab>[] = TABS.map((t) =>
    t.key === "ARCHIVED" && archivedCount > 0
      ? { ...t, label: `Archived (${archivedCount})` }
      : t
  );

  const filtered = initialMetrics.filter((m) =>
    tab === "ARCHIVED" ? m.isArchived : !m.isArchived
  );

  const handleArchive = (id: string) => {
    setError(null);
    startTransition(async () => {
      try {
        await archiveGrowthMetricAction(id);
        setConfirmDeleteId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to archive metric.");
      }
    });
  };

  const handleRestore = (id: string) => {
    setError(null);
    startTransition(async () => {
      try {
        await restoreGrowthMetricAction(id);
        setConfirmDeleteId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to restore metric.");
      }
    });
  };

  const handleDelete = (id: string) => {
    setError(null);
    startTransition(async () => {
      try {
        await deleteGrowthMetricAction(id);
        setConfirmDeleteId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete metric.");
        setConfirmDeleteId(null);
      }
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
                  {m.logCount !== undefined && m.logCount > 0
                    ? ` · ${m.logCount} log(s)`
                    : ""}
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
                      title="Archive metric"
                      className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}

                {confirmDeleteId === m.id ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(m.id)}
                    className="h-7 rounded-full bg-[var(--pill-negative-bg)] px-2.5 text-xs font-medium text-[var(--pill-negative-ink)]"
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(m.id)}
                    aria-label={`Delete ${m.title}`}
                    title="Delete metric (logged entries are kept)"
                    className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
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

"use client";

import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import type { GrowthMetricDTO, QuestDTO } from "@/lib/cached-queries";
import { formatFrequencyId } from "@/lib/ui-labels";
import {
  archiveQuestAction,
  deleteQuestAction,
  restoreQuestAction,
} from "@/actions/quest-actions";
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
  { key: "ROUTINES", label: "Rutinitas" },
  { key: "GROWTH", label: "Target Progres" },
];

const TABS: TabOption<ManageTab>[] = [
  { key: "ACTIVE", label: "Semua aktif" },
  { key: "DAILY", label: "Harian" },
  { key: "EVERY_N_DAYS", label: "Interval" },
  { key: "WEEKLY", label: "Mingguan" },
  { key: "MONTHLY", label: "Bulanan" },
  { key: "YEARLY", label: "Tahunan" },
  { key: "ARCHIVED", label: "Arsip" },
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
  const { error, confirmDeleteId, setConfirmDeleteId, isPending, runAction } =
    useAsyncAction("Gagal menjalankan aksi.");

  const archivedQuestCount = initialQuests.filter((q) => q.isArchived).length;
  const tabsWithCounts: TabOption<ManageTab>[] = TABS.map((t) =>
    t.key === "ARCHIVED" && archivedQuestCount > 0
      ? { ...t, label: `Arsip (${archivedQuestCount})` }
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            Kelola
          </h1>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            {routineOptions.length} aktif · {archivedQuestCount} arsip
          </p>
        </div>

        {section === "ROUTINES" && (
          <Button type="button" onClick={() => setModalQuest(null)}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            <span>Tugas baru</span>
          </Button>
        )}
      </div>

      <UnderlineTabs
        tabs={SECTION_TABS}
        active={section}
        onChange={setSection}
        ariaLabel="Bagian kelola"
      />

      {section === "GROWTH" ? (
        <GrowthManager
          initialMetrics={initialGrowthMetrics}
          routineOptions={routineOptions}
          preservedLogs={preservedGrowthLogs}
        />
      ) : (
        <>
          {error && <AlertBanner>{error}</AlertBanner>}

          <UnderlineTabs
            tabs={tabsWithCounts}
            active={tab}
            onChange={(next) => {
              setTab(next);
              setConfirmDeleteId(null);
            }}
            ariaLabel="Filter jadwal rutinitas"
          />

          {filteredQuests.length === 0 ? (
            <EmptyState
              message={
                tab === "ARCHIVED"
                  ? "Belum ada tugas yang diarsipkan."
                  : "Belum ada tugas di kategori ini."
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
              {filteredQuests.map((q) => {
                const counts = [
                  q.logCount ? `${q.logCount} catatan` : null,
                  q.focusCount ? `${q.focusCount} fokus` : null,
                  q.linkedMetricsCount
                    ? `${q.linkedMetricsCount} target`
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
                        <StatusPill tone="neutral">Dasar</StatusPill>
                      )}
                      <StatusPill tone="neutral">
                        {formatFrequencyId(q.frequencyType, q.scheduleConfig)}
                      </StatusPill>

                      {q.isArchived ? (
                        <RowRestoreButton
                          label={`Pulihkan ${q.title}`}
                          disabled={isPending}
                          onClick={() =>
                            runAction(
                              async () => {
                                setTodaySummary(await restoreQuestAction(q.id));
                              },
                              { errorMessage: "Gagal memulihkan tugas." }
                            )
                          }
                        />
                      ) : (
                        <>
                          <RowEditButton
                            label={`Ubah ${q.title}`}
                            onClick={() => setModalQuest(q)}
                          />
                          <RowArchiveButton
                            label={`Arsipkan ${q.title}`}
                            title="Arsipkan tugas"
                            disabled={isPending}
                            onClick={() =>
                              runAction(
                                async () => {
                                  setTodaySummary(
                                    await archiveQuestAction(q.id)
                                  );
                                },
                                { errorMessage: "Gagal mengarsipkan tugas." }
                              )
                            }
                          />
                        </>
                      )}

                      <ConfirmDeleteButton
                        confirming={confirmDeleteId === q.id}
                        disabled={isPending}
                        onRequestConfirm={() => setConfirmDeleteId(q.id)}
                        onConfirm={() =>
                          runAction(
                            async () => {
                              setTodaySummary(await deleteQuestAction(q.id));
                            },
                            { errorMessage: "Gagal menghapus tugas." }
                          )
                        }
                        label={`Hapus ${q.title}`}
                        title="Hapus tugas (riwayat catatan, fokus, dan target terkait tetap tersimpan)"
                      />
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
                Riwayat dari tugas yang dihapus ({preservedQuestLogs.length})
              </summary>
              <ul className="mt-2 divide-y divide-[var(--rule)] text-xs">
                {preservedQuestLogs.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span className="truncate text-[var(--text)]">
                      {l.questTitle}{" "}
                      <span className="text-[var(--faint)]">(dihapus)</span>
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

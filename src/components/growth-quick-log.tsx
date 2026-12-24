"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { GrowthMetricDTO } from "@/lib/cached-queries";
import {
  formatMetricValue,
  formatSignedDelta,
  parseStringToDecimal,
  sanitizeDecimalInput,
} from "@/lib/formatters";
import { logGrowthEntryAction } from "@/actions/growth-actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { INPUT_SM_CLASS } from "@/components/ui/form-controls";
import { StatusPill } from "@/components/ui/status-pill";

export function GrowthQuickLog({
  metrics,
  activeDate,
}: {
  metrics: GrowthMetricDTO[];
  activeDate: string;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      metrics.map((m) => [
        m.id,
        m.todayValue !== null ? String(m.todayValue) : "",
      ])
    )
  );
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(metrics.map((m) => [m.id, m.todayNote ?? ""]))
  );
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  if (metrics.length === 0) {
    return (
      <div className="space-y-3">
        <EmptyState message="Belum ada target progres." />
        <div className="flex justify-center">
          <Link
            href="/quests"
            className="text-xs font-medium text-[var(--text)] underline underline-offset-4"
          >
            Buat target progres di Kelola
          </Link>
        </div>
      </div>
    );
  }

  const handleSave = (metric: GrowthMetricDTO) => {
    const raw = (drafts[metric.id] ?? "").trim();
    if (!raw || parseStringToDecimal(raw) === null) return;

    setPendingId(metric.id);
    setSavedId(null);
    startTransition(async () => {
      try {
        await logGrowthEntryAction({
          metricId: metric.id,
          value: raw,
          activeDate,
          note: notes[metric.id]?.trim() || undefined,
        });
        setSavedId(metric.id);
      } finally {
        setPendingId(null);
      }
    });
  };

  return (
    <ul className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
      {metrics.map((m) => {
        const deltaTone =
          m.stats.isImproving === true
            ? "text-[var(--positive)]"
            : m.stats.isImproving === false
              ? "text-[var(--negative)]"
              : "text-[var(--faint)]";
        const busy = pendingId === m.id;

        return (
          <li key={m.id} className="space-y-2.5 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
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
                  <span className="text-sm font-medium text-[var(--text)]">
                    {m.title}
                  </span>
                  {m.linkedQuestTitle && (
                    <StatusPill tone="neutral">
                      {m.linkedQuestTitle}
                    </StatusPill>
                  )}
                  {m.autoLogFocus && (
                    <StatusPill tone="positive">Fokus otomatis</StatusPill>
                  )}
                </div>
                <p className="num mt-1 text-xs text-[var(--muted)]">
                  {m.stats.latestValue !== null
                    ? `Terbaru: ${formatMetricValue(m.stats.latestValue, m.unit)}`
                    : "Belum ada catatan"}
                  {m.stats.delta !== null && m.stats.trendStatus !== "INSUFFICIENT" && (
                    <span className={`ml-2 ${deltaTone}`}>
                      {formatSignedDelta(m.stats.delta, m.unit)}
                    </span>
                  )}
                  {m.targetValue !== null && (
                    <span className="ml-2 text-[var(--faint)]">
                      · Target {formatMetricValue(m.targetValue, m.unit)}
                    </span>
                  )}
                </p>
              </div>

              {savedId === m.id && (
                <span className="text-xs text-[var(--positive)]">
                  Tersimpan untuk {activeDate}
                </span>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSave(m);
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <label className="flex items-center gap-1.5 text-xs text-[var(--faint)]">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  aria-label={`Nilai ${m.title} untuk ${activeDate}`}
                  value={drafts[m.id] ?? ""}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [m.id]: sanitizeDecimalInput(e.target.value),
                    }))
                  }
                  placeholder={m.todayValue !== null ? String(m.todayValue) : "0"}
                  className={`num ${INPUT_SM_CLASS} w-24 text-xs`}
                />
                <span>{m.unit}</span>
              </label>

              <input
                type="text"
                maxLength={200}
                aria-label={`Catatan ${m.title} (opsional)`}
                value={notes[m.id] ?? ""}
                onChange={(e) =>
                  setNotes((prev) => ({ ...prev, [m.id]: e.target.value }))
                }
                placeholder="Catatan (opsional)"
                className={`${INPUT_SM_CLASS} min-w-36 flex-1 text-xs`}
              />

              <Button type="submit" variant="secondary" disabled={busy}>
                {m.todayValue !== null ? "Perbarui" : "Catat"}
              </Button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}

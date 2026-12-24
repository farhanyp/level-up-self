"use client";

import { useEffect, useState, useTransition } from "react";
import { Trash2, TrendingDown, TrendingUp } from "lucide-react";
import type { GrowthTrendStatus } from "@/lib/analytics";
import type { DashboardGrowthMetricDTO } from "@/lib/cached-queries";
import {
  formatMetricValue,
  formatSignedDelta,
  parseStringToDecimal,
  sanitizeDecimalInput,
} from "@/lib/formatters";
import {
  deleteGrowthLogAction,
  logGrowthEntryAction,
} from "@/actions/growth-actions";
import { GrowthTrendChart } from "@/components/charts/growth-trend-chart";
import { Button } from "@/components/ui/button";
import { INPUT_SM_CLASS } from "@/components/ui/form-controls";
import { StatusPill } from "@/components/ui/status-pill";
import { formatRate } from "./routine-widgets";

function trendBadge(status: GrowthTrendStatus) {
  if (status === "IMPROVING") {
    return <StatusPill tone="positive">Meningkat</StatusPill>;
  }
  if (status === "REGRESSING") {
    return <StatusPill tone="negative">Menurun</StatusPill>;
  }
  if (status === "PLATEAU") {
    return <StatusPill tone="warning">Stabil</StatusPill>;
  }
  return <StatusPill tone="neutral">Perlu data lagi</StatusPill>;
}

export function GrowthMetricCard({
  metric,
  activeDate,
}: {
  metric: DashboardGrowthMetricDTO;
  activeDate: string;
}) {
  const [val, setVal] = useState(
    metric.todayValue !== null ? String(metric.todayValue) : ""
  );
  const [note, setNote] = useState(metric.todayNote ?? "");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setVal(metric.todayValue !== null ? String(metric.todayValue) : "");
    setNote(metric.todayNote ?? "");
  }, [metric.todayValue, metric.todayNote]);

  const deltaTone =
    metric.stats.isImproving === true
      ? "text-[var(--positive)]"
      : metric.stats.isImproving === false
        ? "text-[var(--negative)]"
        : "text-[var(--faint)]";

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = val.trim();
    if (!trimmed || parseStringToDecimal(trimmed) === null) return;
    startTransition(async () => {
      await logGrowthEntryAction({
        metricId: metric.id,
        value: trimmed,
        activeDate,
        note: note.trim() || undefined,
      });
    });
  };

  const handleDeleteLog = (logId: string) => {
    startTransition(async () => {
      await deleteGrowthLogAction(logId);
    });
  };

  const recentLogs = [...metric.logs].reverse().slice(0, 5);

  const DirectionIcon = metric.direction === "UP" ? TrendingUp : TrendingDown;

  return (
    <section className="space-y-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <DirectionIcon
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[var(--faint)]"
            />
            <h2 className="text-sm font-semibold text-[var(--text)] sm:text-base">
              {metric.title}
            </h2>
            {trendBadge(metric.stats.trendStatus)}
            {metric.autoLogFocus && (
              <StatusPill tone="positive">Fokus otomatis</StatusPill>
            )}
          </div>
          {metric.description && (
            <p className="mt-1 text-xs text-[var(--muted)]">
              {metric.description}
            </p>
          )}
          {metric.linkedRoutine && (
            <p className="num mt-1 text-xs text-[var(--faint)]">
              Rutinitas terkait:{" "}
              <span className="text-[var(--muted)]">
                {metric.linkedRoutine.title}
              </span>{" "}
              · 7 hr {formatRate(metric.linkedRoutine.rate7d)} · 30 hr{" "}
              {formatRate(metric.linkedRoutine.rate30d)}
            </p>
          )}
        </div>

        <div className="text-right">
          <div className="num text-2xl font-medium text-[var(--text)]">
            {metric.stats.latestValue !== null
              ? formatMetricValue(metric.stats.latestValue, metric.unit)
              : "—"}
          </div>
          <div className={`num text-xs ${deltaTone}`}>
            {metric.stats.delta !== null &&
            metric.stats.trendStatus !== "INSUFFICIENT"
              ? `${formatSignedDelta(metric.stats.delta, metric.unit)} dari awal`
              : metric.targetValue !== null
                ? `Target ${formatMetricValue(metric.targetValue, metric.unit)}`
                : "Catatan pertama jadi titik awal"}
          </div>
        </div>
      </div>

      {metric.stats.progressPct !== null && (
        <div className="space-y-1">
          <div className="num flex justify-between text-xs text-[var(--faint)]">
            <span>
              Awal{" "}
              {metric.stats.baselineValue !== null
                ? formatMetricValue(metric.stats.baselineValue, metric.unit)
                : "—"}
            </span>
            <span>
              {metric.stats.progressPct}% menuju{" "}
              {metric.targetValue !== null
                ? formatMetricValue(metric.targetValue, metric.unit)
                : "target"}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--raised)]">
            <div
              className="h-full bg-[var(--accent)]"
              style={{ width: `${metric.stats.progressPct}%` }}
            />
          </div>
        </div>
      )}

      <GrowthTrendChart
        title={metric.title}
        unit={metric.unit}
        logs={metric.logs}
        startValue={metric.startValue}
        targetValue={metric.targetValue}
        trendStatus={metric.stats.trendStatus}
      />

      <form
        onSubmit={handleLog}
        className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3"
      >
        <label className="flex items-center gap-1.5 text-xs text-[var(--faint)]">
          <input
            type="text"
            inputMode="decimal"
            required
            aria-label={`Catat ${metric.title} untuk ${activeDate}`}
            value={val}
            onChange={(e) => setVal(sanitizeDecimalInput(e.target.value))}
            placeholder={
              metric.todayValue !== null ? String(metric.todayValue) : "0"
            }
            className={`num ${INPUT_SM_CLASS} w-24 text-xs`}
          />
          <span>{metric.unit}</span>
        </label>
        <input
          type="text"
          maxLength={200}
          aria-label={`Catatan ${metric.title}`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Catatan (opsional)"
          className={`${INPUT_SM_CLASS} min-w-36 flex-1 text-xs`}
        />
        <Button type="submit" variant="secondary" disabled={isPending}>
          {metric.todayValue !== null ? "Perbarui hari ini" : "Catat hari ini"}
        </Button>
      </form>

      {recentLogs.length > 0 && (
        <ul className="divide-y divide-[var(--rule)] border-t border-[var(--border)] pt-2">
          {recentLogs.map((log) => (
            <li
              key={log.id}
              className="flex items-center justify-between gap-2 py-2 text-xs"
            >
              <div className="num flex min-w-0 items-center gap-2.5">
                <span className="text-[var(--faint)]">{log.activeDate}</span>
                <span className="font-medium text-[var(--text)]">
                  {formatMetricValue(log.value, metric.unit)}
                </span>
                {log.note && (
                  <span className="truncate text-[var(--muted)]">
                    {log.note}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDeleteLog(log.id)}
                aria-label={`Hapus catatan tanggal ${log.activeDate}`}
                className="rounded-full p-1 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

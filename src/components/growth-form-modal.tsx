"use client";

import { useState, useTransition } from "react";
import type { GrowthMetricDTO } from "@/lib/cached-queries";
import {
  createGrowthMetricAction,
  updateGrowthMetricAction,
} from "@/actions/growth-actions";
import type { GrowthDirection } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export interface RoutineLinkOption {
  id: string;
  title: string;
}

export function GrowthFormModal({
  initialMetric,
  routineOptions,
  onClose,
}: {
  initialMetric?: GrowthMetricDTO | null;
  routineOptions: RoutineLinkOption[];
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initialMetric?.title ?? "");
  const [unit, setUnit] = useState(initialMetric?.unit ?? "min");
  const [description, setDescription] = useState(
    initialMetric?.description ?? ""
  );
  const [direction, setDirection] = useState<GrowthDirection>(
    initialMetric?.direction ?? "UP"
  );
  const [startValue, setStartValue] = useState(
    initialMetric?.startValue != null ? String(initialMetric.startValue) : ""
  );
  const [targetValue, setTargetValue] = useState(
    initialMetric?.targetValue != null ? String(initialMetric.targetValue) : ""
  );
  const [linkedQuestId, setLinkedQuestId] = useState(
    initialMetric?.linkedQuestId ?? ""
  );
  const [autoLogFocus, setAutoLogFocus] = useState(
    initialMetric?.autoLogFocus ?? false
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const parseOptional = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !unit.trim()) return;

    const payload = {
      title,
      unit,
      description: description || undefined,
      direction,
      startValue: parseOptional(startValue),
      targetValue: parseOptional(targetValue),
      linkedQuestId: linkedQuestId || null,
      autoLogFocus: Boolean(linkedQuestId && autoLogFocus),
    };

    startTransition(async () => {
      try {
        if (initialMetric) {
          await updateGrowthMetricAction({ id: initialMetric.id, ...payload });
        } else {
          await createGrowthMetricAction(payload);
        }
        onClose();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to save growth metric."
        );
      }
    });
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]";

  return (
    <Modal
      title={initialMetric ? "Edit growth metric" : "New growth metric"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-lg bg-[var(--pill-negative-bg)] px-3 py-2 text-xs text-[var(--pill-negative-ink)]">
            {error}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Reading duration"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Unit
            </label>
            <input
              required
              maxLength={24}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="min / kg"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            Direction
          </label>
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value as GrowthDirection)}
            className={inputClass}
          >
            <option value="UP">Higher is better (e.g. minutes, pages)</option>
            <option value="DOWN">Lower is better (e.g. body weight)</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Start value (optional)
            </label>
            <input
              type="number"
              step="any"
              value={startValue}
              onChange={(e) => setStartValue(e.target.value)}
              placeholder="e.g. 78"
              className={`num ${inputClass}`}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Target value (optional)
            </label>
            <input
              type="number"
              step="any"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              placeholder="e.g. 30"
              className={`num ${inputClass}`}
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            Linked routine (optional)
          </label>
          <select
            value={linkedQuestId}
            onChange={(e) => {
              const next = e.target.value;
              setLinkedQuestId(next);
              if (!next) setAutoLogFocus(false);
            }}
            className={inputClass}
          >
            <option value="">None</option>
            {routineOptions.map((q) => (
              <option key={q.id} value={q.id}>
                {q.title}
              </option>
            ))}
          </select>
        </div>

        {linkedQuestId && (
          <label className="flex items-start gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--ground)] p-3 text-xs text-[var(--muted)]">
            <input
              type="checkbox"
              checked={autoLogFocus}
              onChange={(e) => setAutoLogFocus(e.target.checked)}
              className="mt-0.5 accent-[var(--accent)]"
            />
            <span>
              <strong className="font-medium text-[var(--text)]">
                Auto-log focus minutes
              </strong>
              <br />
              Automatically add completed Focus Timer minutes for this linked
              routine to today&apos;s entry.
            </span>
          </label>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            Description (optional)
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Step up from 15 → 20 → 30 min"
            className={inputClass}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {initialMetric ? "Save changes" : "Save metric"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

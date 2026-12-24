"use client";

import { useState } from "react";
import type { GrowthTrendStatus } from "@/lib/analytics";
import { formatMetricNumber, formatMetricValue } from "@/lib/formatters";
import type { GrowthLogDTO } from "@/services/growth.service";

const SVG_W = 560;
const SVG_H = 152;
const PAD_L = 44;
const PAD_R = 14;
const PAD_T = 16;
const PAD_B = 26;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

function strokeColorForTrend(status: GrowthTrendStatus): string {
  if (status === "IMPROVING") return "var(--positive)";
  if (status === "REGRESSING") return "var(--negative)";
  return "var(--muted)";
}

export function GrowthTrendChart({
  title,
  unit,
  logs,
  startValue,
  targetValue,
  trendStatus,
}: {
  title: string;
  unit: string;
  logs: GrowthLogDTO[];
  startValue: number | null;
  targetValue: number | null;
  trendStatus: GrowthTrendStatus;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  if (logs.length === 0) {
    return (
      <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-[var(--control)] text-xs text-[var(--faint)]">
        Catat data pertama untuk melihat grafik progres.
      </div>
    );
  }

  const allValues = logs.map((l) => l.value);
  if (startValue !== null) allValues.push(startValue);
  if (targetValue !== null) allValues.push(targetValue);

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const span = rawMax - rawMin;
  const pad = span === 0 ? Math.max(1, Math.abs(rawMax) * 0.1) : span * 0.15;
  const minY = rawMin - pad;
  const maxY = rawMax + pad;
  const rangeY = Math.max(0.0001, maxY - minY);

  const xAt = (i: number) =>
    logs.length <= 1 ? PAD_L + PLOT_W / 2 : PAD_L + (PLOT_W * i) / (logs.length - 1);
  const yAt = (v: number) => PAD_T + PLOT_H * (1 - (v - minY) / rangeY);

  const pathD = logs
    .map((l, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(l.value).toFixed(1)}`)
    .join(" ");

  const midTick = (minY + maxY) / 2;
  const yTicks = [minY, midTick, maxY];
  const stroke = strokeColorForTrend(trendStatus);
  const activeLog =
    selectedIdx !== null && logs[selectedIdx]
      ? logs[selectedIdx]
      : logs[logs.length - 1];

  const xLabelStep = logs.length <= 6 ? 1 : Math.ceil(logs.length / 5);

  return (
    <div className="space-y-2">
      <div className="num text-xs text-[var(--muted)]" aria-live="polite">
        <span className="font-medium text-[var(--text)]">
          {activeLog.activeDate}
        </span>
        <span className="mx-1.5 text-[var(--faint)]">·</span>
        <span>{formatMetricValue(activeLog.value, unit)}</span>
        {activeLog.note && (
          <>
            <span className="mx-1.5 text-[var(--faint)]">·</span>
            <span className="text-[var(--faint)]">{activeLog.note}</span>
          </>
        )}
      </div>

      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="num block h-auto w-full"
        role="img"
        aria-label={`Grafik perkembangan ${title}`}
      >
        {yTicks.map((t, idx) => {
          const yy = yAt(t);
          return (
            <g key={idx}>
              <line
                x1={PAD_L}
                x2={SVG_W - PAD_R}
                y1={yy}
                y2={yy}
                stroke="var(--border)"
                strokeWidth={1}
              />
              <text
                x={PAD_L - 8}
                y={yy + 4}
                textAnchor="end"
                fontSize={10}
                fill="var(--faint)"
              >
                {formatMetricNumber(t)}
              </text>
            </g>
          );
        })}

        {targetValue !== null && (
          <g>
            <line
              x1={PAD_L}
              x2={SVG_W - PAD_R}
              y1={yAt(targetValue)}
              y2={yAt(targetValue)}
              stroke="var(--faint)"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
            <text
              x={SVG_W - PAD_R}
              y={Math.max(PAD_T + 10, yAt(targetValue) - 4)}
              textAnchor="end"
              fontSize={10}
              fill="var(--faint)"
            >
              Target {formatMetricValue(targetValue, unit)}
            </text>
          </g>
        )}

        {logs.length > 1 && (
          <path
            d={pathD}
            fill="none"
            stroke={stroke}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {logs.map((l, i) => {
          const cx = xAt(i);
          const cy = yAt(l.value);
          const isSelected = activeLog.id === l.id;
          return (
            <g
              key={l.id}
              tabIndex={0}
              role="button"
              aria-label={`${l.activeDate}: ${formatMetricValue(l.value, unit)}`}
              className="cursor-pointer outline-none"
              onMouseEnter={() => setSelectedIdx(i)}
              onFocus={() => setSelectedIdx(i)}
              onClick={() => setSelectedIdx(i)}
            >
              <circle cx={cx} cy={cy} r={12} fill="transparent" />
              {isSelected && (
                <line
                  x1={cx}
                  x2={cx}
                  y1={PAD_T}
                  y2={PAD_T + PLOT_H}
                  stroke="var(--control)"
                  strokeWidth={1}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isSelected ? 4.5 : logs.length <= 16 ? 3 : 2}
                fill={stroke}
                stroke="var(--surface)"
                strokeWidth={1.5}
              />
            </g>
          );
        })}

        {logs.map((l, i) => {
          const isLast = i === logs.length - 1;
          if (i % xLabelStep !== 0 && !isLast) return null;
          return (
            <text
              key={`lx-${l.id}`}
              x={xAt(i)}
              y={SVG_H - 6}
              textAnchor={i === 0 ? "start" : isLast ? "end" : "middle"}
              fontSize={10}
              fill="var(--faint)"
            >
              {l.activeDate.slice(5)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

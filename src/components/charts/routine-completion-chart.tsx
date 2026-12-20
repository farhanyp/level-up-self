"use client";

import { useState } from "react";
import type { DailyCompletionPoint } from "@/lib/analytics";
import { formatFocusMinutes } from "@/lib/formatters";

type ChartMode = "LINE" | "NORMALIZED" | "VOLUME";

const MODES: { key: ChartMode; label: string }[] = [
  { key: "LINE", label: "Line (%)" },
  { key: "NORMALIZED", label: "100% bar" },
  { key: "VOLUME", label: "Volume" },
];

const SVG_W = 680;
const SVG_H = 196;
const PAD_L = 40;
const PAD_R = 12;
const PAD_T = 16;
const PAD_B = 28;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

function shortDate(dateStr: string): string {
  return dateStr.slice(5); // MM-DD
}

function buildLineSegments(
  points: DailyCompletionPoint[],
  xAt: (i: number) => number,
  yAtPct: (pct: number) => number
): string[] {
  const segments: string[] = [];
  let current: string[] = [];

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.isRestDay || p.rate === null) {
      if (current.length > 0) {
        segments.push(current.join(" "));
        current = [];
      }
      continue;
    }
    const cmd = current.length === 0 ? "M" : "L";
    current.push(`${cmd}${xAt(i).toFixed(1)},${yAtPct(p.rate).toFixed(1)}`);
  }
  if (current.length > 0) segments.push(current.join(" "));
  return segments;
}

export function RoutineCompletionChart({
  points,
  avgDailyRate,
  activeDate,
  title,
}: {
  points: DailyCompletionPoint[];
  avgDailyRate: number | null;
  activeDate: string;
  title: string;
}) {
  const [mode, setMode] = useState<ChartMode>("LINE");
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const count = points.length;
  const maxDue = Math.max(1, ...points.map((p) => p.dueCount));
  const activePoint =
    selectedIdx !== null && points[selectedIdx]
      ? points[selectedIdx]
      : points[points.length - 1] ?? null;

  const slotW = count > 0 ? PLOT_W / count : PLOT_W;
  const barW = Math.max(4, Math.min(28, slotW * 0.68));
  const xCenter = (i: number) => PAD_L + slotW * i + slotW / 2;
  const xLine = (i: number) =>
    count <= 1 ? PAD_L + PLOT_W / 2 : PAD_L + (PLOT_W * i) / (count - 1);
  const yPct = (pct: number) => PAD_T + PLOT_H * (1 - pct / 100);
  const yVol = (v: number) => PAD_T + PLOT_H * (1 - v / maxDue);

  const yTicks =
    mode === "VOLUME"
      ? [0, Math.round(maxDue / 2), maxDue].filter(
          (v, i, arr) => arr.indexOf(v) === i
        )
      : [0, 50, 100];

  const xLabelStep = count <= 7 ? 1 : count <= 14 ? 2 : 5;
  const lineSegments = buildLineSegments(points, xLine, yPct);

  const statusText = (p: DailyCompletionPoint) => {
    if (p.isRestDay) return "Rest day";
    if (p.dueCount === 0) return "No quests scheduled";
    return `${p.completedCount}/${p.dueCount} done · ${p.missedCount} missed · ${p.rate}%`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="num text-xs text-[var(--muted)]" aria-live="polite">
          {activePoint ? (
            <>
              <span className="font-medium text-[var(--text)]">
                {activePoint.date}
                {activePoint.date === activeDate ? " (today)" : ""}
              </span>
              <span className="mx-1.5 text-[var(--faint)]">·</span>
              <span>{statusText(activePoint)}</span>
              {activePoint.focusMinutes > 0 && (
                <>
                  <span className="mx-1.5 text-[var(--faint)]">·</span>
                  <span>{formatFocusMinutes(activePoint.focusMinutes)} focus</span>
                </>
              )}
            </>
          ) : (
            "No days in range"
          )}
        </div>

        <div
          role="group"
          aria-label="Chart display mode"
          className="flex items-center gap-1 rounded-full bg-[var(--ground)] p-0.5"
        >
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMode(m.key)}
              aria-pressed={mode === m.key}
              className={`h-7 rounded-full px-2.5 text-xs font-medium transition-colors ${
                mode === m.key
                  ? "bg-[var(--raised)] text-[var(--text)]"
                  : "text-[var(--faint)] hover:text-[var(--muted)]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="num block h-auto w-full min-w-[300px]"
          role="img"
          aria-label={title}
        >
          {/* Horizontal gridlines & Y ticks */}
          {yTicks.map((t) => {
            const yy = mode === "VOLUME" ? yVol(t) : yPct(t);
            return (
              <g key={t}>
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
                  fontSize={11}
                  fill="var(--faint)"
                >
                  {mode === "VOLUME" ? t : `${t}%`}
                </text>
              </g>
            );
          })}

          {/* Average daily rate reference line */}
          {mode !== "VOLUME" && avgDailyRate !== null && (
            <g>
              <line
                x1={PAD_L}
                x2={SVG_W - PAD_R}
                y1={yPct(avgDailyRate)}
                y2={yPct(avgDailyRate)}
                stroke="var(--faint)"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <text
                x={SVG_W - PAD_R}
                y={Math.max(PAD_T + 10, yPct(avgDailyRate) - 4)}
                textAnchor="end"
                fontSize={10}
                fill="var(--faint)"
              >
                Avg {avgDailyRate}%
              </text>
            </g>
          )}

          {/* Plot geometry */}
          {mode === "LINE" && (
            <g>
              {lineSegments.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}
              {points.map((p, i) => {
                const cx = xLine(i);
                const isSelected = activePoint?.date === p.date;
                const isToday = p.date === activeDate;
                const cy =
                  p.isRestDay || p.rate === null ? yPct(0) : yPct(p.rate);

                return (
                  <g
                    key={p.date}
                    tabIndex={0}
                    role="button"
                    aria-label={`${p.date}: ${statusText(p)}`}
                    className="cursor-pointer outline-none"
                    onMouseEnter={() => setSelectedIdx(i)}
                    onFocus={() => setSelectedIdx(i)}
                    onClick={() => setSelectedIdx(i)}
                  >
                    <rect
                      x={cx - Math.max(8, slotW / 2)}
                      y={PAD_T}
                      width={Math.max(16, slotW)}
                      height={PLOT_H}
                      fill="transparent"
                    />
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
                    {p.isRestDay ? (
                      <circle
                        cx={cx}
                        cy={yPct(0)}
                        r={isSelected ? 5 : 3.5}
                        fill="var(--pill-warning-bg)"
                        stroke="var(--warning)"
                        strokeWidth={1.5}
                      />
                    ) : p.rate !== null ? (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSelected ? 5 : count <= 14 ? 3.5 : 2.5}
                        fill="var(--accent)"
                        stroke={isToday ? "var(--text)" : "var(--surface)"}
                        strokeWidth={1.5}
                        opacity={isToday ? 0.85 : 1}
                      />
                    ) : null}
                  </g>
                );
              })}
            </g>
          )}

          {mode === "NORMALIZED" && (
            <g>
              {points.map((p, i) => {
                const cx = xCenter(i);
                const x = cx - barW / 2;
                const isSelected = activePoint?.date === p.date;
                const isToday = p.date === activeDate;
                const completedH =
                  p.rate !== null ? (PLOT_H * p.rate) / 100 : 0;
                const missedH = p.rate !== null ? PLOT_H - completedH : 0;

                return (
                  <g
                    key={p.date}
                    tabIndex={0}
                    role="button"
                    aria-label={`${p.date}: ${statusText(p)}`}
                    className="cursor-pointer outline-none"
                    onMouseEnter={() => setSelectedIdx(i)}
                    onFocus={() => setSelectedIdx(i)}
                    onClick={() => setSelectedIdx(i)}
                    opacity={isToday ? 0.8 : 1}
                  >
                    {p.isRestDay ? (
                      <rect
                        x={x}
                        y={PAD_T}
                        width={barW}
                        height={PLOT_H}
                        rx={2}
                        fill="var(--pill-warning-bg)"
                        stroke="var(--warning)"
                        strokeWidth={1}
                      />
                    ) : p.dueCount === 0 ? (
                      <rect
                        x={x}
                        y={PAD_T + PLOT_H - 4}
                        width={barW}
                        height={4}
                        rx={1}
                        fill="var(--border)"
                      />
                    ) : (
                      <>
                        {missedH > 0 && (
                          <rect
                            x={x}
                            y={PAD_T}
                            width={barW}
                            height={missedH}
                            rx={2}
                            fill="var(--heat-0)"
                          />
                        )}
                        {completedH > 0 && (
                          <rect
                            x={x}
                            y={PAD_T + missedH}
                            width={barW}
                            height={completedH}
                            rx={2}
                            fill="var(--accent)"
                          />
                        )}
                      </>
                    )}
                    {isSelected && (
                      <rect
                        x={x - 1}
                        y={PAD_T - 1}
                        width={barW + 2}
                        height={PLOT_H + 2}
                        rx={2}
                        fill="none"
                        stroke="var(--text)"
                        strokeWidth={1}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {mode === "VOLUME" && (
            <g>
              {points.map((p, i) => {
                const cx = xCenter(i);
                const x = cx - barW / 2;
                const isSelected = activePoint?.date === p.date;
                const isToday = p.date === activeDate;
                const totalH = (PLOT_H * p.dueCount) / maxDue;
                const completedH = (PLOT_H * p.completedCount) / maxDue;
                const missedH = Math.max(0, totalH - completedH);
                const topY = PAD_T + PLOT_H - totalH;

                return (
                  <g
                    key={p.date}
                    tabIndex={0}
                    role="button"
                    aria-label={`${p.date}: ${statusText(p)}`}
                    className="cursor-pointer outline-none"
                    onMouseEnter={() => setSelectedIdx(i)}
                    onFocus={() => setSelectedIdx(i)}
                    onClick={() => setSelectedIdx(i)}
                    opacity={isToday ? 0.8 : 1}
                  >
                    <rect
                      x={x}
                      y={PAD_T}
                      width={barW}
                      height={PLOT_H}
                      fill="transparent"
                    />
                    {p.isRestDay ? (
                      <rect
                        x={x}
                        y={PAD_T + PLOT_H - Math.max(8, totalH)}
                        width={barW}
                        height={Math.max(8, totalH)}
                        rx={2}
                        fill="var(--pill-warning-bg)"
                        stroke="var(--warning)"
                        strokeWidth={1}
                      />
                    ) : p.dueCount > 0 ? (
                      <>
                        {missedH > 0 && (
                          <rect
                            x={x}
                            y={topY}
                            width={barW}
                            height={missedH}
                            rx={2}
                            fill="var(--heat-0)"
                          />
                        )}
                        {completedH > 0 && (
                          <rect
                            x={x}
                            y={topY + missedH}
                            width={barW}
                            height={completedH}
                            rx={2}
                            fill="var(--accent)"
                          />
                        )}
                      </>
                    ) : null}
                    {isSelected && p.dueCount > 0 && (
                      <rect
                        x={x - 1}
                        y={topY - 1}
                        width={barW + 2}
                        height={totalH + 2}
                        rx={2}
                        fill="none"
                        stroke="var(--text)"
                        strokeWidth={1}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* X-axis date labels */}
          {points.map((p, i) => {
            const isEdge = i === count - 1;
            if (i % xLabelStep !== 0 && !isEdge) return null;
            const xx = mode === "LINE" ? xLine(i) : xCenter(i);
            return (
              <text
                key={`x-${p.date}`}
                x={xx}
                y={SVG_H - 6}
                textAnchor={
                  i === 0 ? "start" : isEdge ? "end" : "middle"
                }
                fontSize={11}
                fill="var(--faint)"
              >
                {shortDate(p.date)}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Minimal inline legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--faint)]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-xs bg-[var(--accent)]" />
          Completed
        </span>
        {mode !== "LINE" && (
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-xs bg-[var(--heat-0)]" />
            Missed
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-xs border border-[var(--warning)] bg-[var(--pill-warning-bg)]" />
          Rest day
        </span>
        {mode !== "VOLUME" && (
          <span className="text-[var(--faint)]">
            Equal weight per day (5/10 = 10/20 = 50%)
          </span>
        )}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import type { CashflowSeriesPoint } from "@/lib/finance-analytics";
import {
  formatCompactRupiah,
  formatRupiah,
  formatSignedRupiah,
} from "@/lib/formatters";

const SVG_W = 680;
const SVG_H = 200;
const PAD_L = 52;
const PAD_R = 12;
const PAD_T = 16;
const PAD_B = 28;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

export function CashflowChart({
  points,
  title,
}: {
  points: CashflowSeriesPoint[];
  title: string;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const count = points.length;
  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.income, p.expense))
  );
  const activePoint =
    selectedIdx !== null && points[selectedIdx]
      ? points[selectedIdx]
      : points.at(-1) ?? null;

  const slotW = count > 0 ? PLOT_W / count : PLOT_W;
  const pairW = Math.max(6, Math.min(28, slotW * 0.72));
  const barW = Math.max(2.5, (pairW - 2) / 2);
  const xCenter = (i: number) => PAD_L + slotW * i + slotW / 2;
  const yAt = (v: number) => PAD_T + PLOT_H * (1 - v / maxVal);

  const yTicks = [0, Math.round(maxVal / 2), maxVal].filter(
    (v, i, arr) => arr.indexOf(v) === i
  );
  const xLabelStep = count <= 12 ? 1 : count <= 20 ? 3 : 5;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="num text-xs text-[var(--muted)]" aria-live="polite">
          {activePoint ? (
            <>
              <span className="font-medium text-[var(--text)]">
                {activePoint.key}
              </span>
              <span className="mx-1.5 text-[var(--faint)]">·</span>
              <span className="text-[var(--positive)]">
                Masuk {formatRupiah(activePoint.income)}
              </span>
              <span className="mx-1.5 text-[var(--faint)]">·</span>
              <span className="text-[var(--negative)]">
                Keluar {formatRupiah(activePoint.expense)}
              </span>
              <span className="mx-1.5 text-[var(--faint)]">·</span>
              <span>Selisih {formatSignedRupiah(activePoint.net)}</span>
            </>
          ) : (
            "Belum ada transaksi di periode ini"
          )}
        </div>

        <div className="flex items-center gap-4 text-xs text-[var(--faint)]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-xs bg-[var(--accent)]" />
            Pemasukan
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-xs bg-[var(--negative)]" />
            Pengeluaran
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="num block h-auto w-full min-w-[300px]"
          role="img"
          aria-label={title}
        >
          {yTicks.map((t) => {
            const yy = yAt(t);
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
                  {formatCompactRupiah(t)}
                </text>
              </g>
            );
          })}

          {points.map((p, i) => {
            const cx = xCenter(i);
            const leftX = cx - pairW / 2;
            const rightX = leftX + barW + 2;
            const incH = (PLOT_H * p.income) / maxVal;
            const expH = (PLOT_H * p.expense) / maxVal;
            const isSelected = activePoint?.key === p.key;

            return (
              <g
                key={p.key}
                tabIndex={0}
                role="button"
                aria-label={`${p.key}: Pemasukan ${formatRupiah(p.income)}, Pengeluaran ${formatRupiah(p.expense)}`}
                className="cursor-pointer outline-none"
                onMouseEnter={() => setSelectedIdx(i)}
                onFocus={() => setSelectedIdx(i)}
                onClick={() => setSelectedIdx(i)}
              >
                <rect
                  x={cx - slotW / 2}
                  y={PAD_T}
                  width={slotW}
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
                {incH > 0 && (
                  <rect
                    x={leftX}
                    y={PAD_T + PLOT_H - incH}
                    width={barW}
                    height={Math.max(2, incH)}
                    rx={1.5}
                    fill="var(--accent)"
                  />
                )}
                {expH > 0 && (
                  <rect
                    x={rightX}
                    y={PAD_T + PLOT_H - expH}
                    width={barW}
                    height={Math.max(2, expH)}
                    rx={1.5}
                    fill="var(--negative)"
                  />
                )}
              </g>
            );
          })}

          {points.map((p, i) => {
            const isEdge = i === count - 1;
            if (i % xLabelStep !== 0 && !isEdge) return null;
            return (
              <text
                key={`x-${p.key}`}
                x={xCenter(i)}
                y={SVG_H - 6}
                textAnchor={i === 0 ? "start" : isEdge ? "end" : "middle"}
                fontSize={11}
                fill="var(--faint)"
              >
                {p.label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

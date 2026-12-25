"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  RotateCcw,
  Target,
  Zap,
} from "lucide-react";
import type { MathPageDTO } from "@/lib/cached-queries";
import {
  formatSecondsShort,
  MATH_CATEGORIES,
  type MathOperationValue,
} from "@/lib/math-engine";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { Fraction } from "./math-fraction";
import { MathGuideModal } from "./math-guide-modal";

export function MathHub({ data }: { data: MathPageDTO }) {
  const [guideOp, setGuideOp] = useState<MathOperationValue | null>(null);

  const statsByOp = new Map(
    data.operationStats.map((stat) => [stat.operation, stat])
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            Latihan Matematika
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Pilih jenis soal yang ingin dilatih hari ini.
          </p>
        </div>

        <Link
          href="/math/history"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--control)] px-3.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)] sm:text-sm"
        >
          <span>Riwayat &amp; analisis</span>
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "Total sesi",
            value: String(data.totalSessions),
            subline:
              data.totalAttempts > 0 ? `${data.totalAttempts} soal` : undefined,
            icon: Target,
          },
          {
            label: "Akurasi",
            value:
              data.totalAttempts > 0 ? `${data.overallAccuracyPct}%` : "—",
            icon: CheckCircle2,
            tone:
              data.totalAttempts === 0
                ? "default"
                : data.overallAccuracyPct >= 90
                  ? "positive"
                  : data.overallAccuracyPct >= 70
                    ? "warning"
                    : "negative",
          },
          {
            label: "Rata-rata",
            value:
              data.totalAttempts > 0
                ? formatSecondsShort(data.overallAvgMs)
                : "—",
            subline: "per soal",
            icon: Clock,
          },
          {
            label: "Rekor cepat",
            value:
              data.bestAvgMs !== null
                ? formatSecondsShort(data.bestAvgMs)
                : "—",
            subline: data.bestAvgMs !== null ? "akurasi ≥ 80%" : undefined,
            icon: Zap,
          },
        ]}
      />

      {data.weakSpots.length > 0 && (
        <Link
          href="/math/weak"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition-colors hover:bg-[var(--raised)]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <RotateCcw
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[var(--warning)]"
            />
            <div className="min-w-0">
              <div className="text-sm font-medium text-[var(--text)]">
                Latih titik lemah ({data.weakSpots.length} soal)
              </div>
              <p className="truncate text-xs text-[var(--muted)]">
                Ulangi soal yang paling sering salah dari riwayatmu.
              </p>
            </div>
          </div>
          <ArrowRight
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-[var(--faint)]"
          />
        </Link>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text)]">
          Pilih kategori latihan ({MATH_CATEGORIES.length})
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MATH_CATEGORIES.map((cat) => {
            const stat =
              cat.operation === "MIXED"
                ? null
                : statsByOp.get(cat.operation) ?? null;

            return (
              <div
                key={cat.slug}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--control)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/math/${cat.slug}`}
                    className="flex min-w-0 flex-1 items-start gap-3"
                  >
                    <span
                      aria-hidden="true"
                      className="num flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--raised)] text-base font-semibold text-[var(--text)]"
                    >
                      {cat.operation === "FRACTION" ? (
                        <Fraction numerator={1} denominator={2} size="sm" />
                      ) : (
                        cat.symbol
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-[var(--text)]">
                        {cat.label}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        {cat.shortDesc}
                      </p>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setGuideOp(cat.operation)}
                    aria-label={`Panduan ${cat.label}`}
                    title={`Panduan ${cat.label}`}
                    className="shrink-0 rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                  >
                    <Info aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>

                <Link
                  href={`/math/${cat.slug}`}
                  className="flex items-center justify-between border-t border-[var(--rule)] pt-2.5 text-xs"
                >
                  <span className="num text-[var(--muted)]">
                    {stat && stat.totalAttempts > 0
                      ? `${stat.accuracyPct}% · ${formatSecondsShort(stat.avgMs)}`
                      : "Mulai latihan"}
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--faint)]"
                  />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {guideOp && (
        <MathGuideModal
          operation={guideOp}
          onClose={() => setGuideOp(null)}
        />
      )}
    </div>
  );
}

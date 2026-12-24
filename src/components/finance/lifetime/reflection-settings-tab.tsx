"use client";

import Link from "next/link";
import type { FinanceLifetimePageDTO } from "@/lib/cached-queries";
import { formatRupiah, sanitizeIntInput } from "@/lib/formatters";
import { formatLifeDuration } from "@/lib/lifetime-analytics";
import { Button } from "@/components/ui/button";
import { INPUT_CLASS, RupiahInput } from "@/components/ui/form-controls";

export function ReflectionSettingsTab({
  formId,
  data,
  incomeRaw,
  onIncomeRawChange,
  workHoursRaw,
  onWorkHoursRawChange,
  bigPurchaseRaw,
  onBigPurchaseRawChange,
  isPending,
  onSaveProfile,
}: {
  formId: string;
  data: FinanceLifetimePageDTO;
  incomeRaw: string;
  onIncomeRawChange: (val: string) => void;
  workHoursRaw: string;
  onWorkHoursRawChange: (val: string) => void;
  bigPurchaseRaw: string;
  onBigPurchaseRawChange: (val: string) => void;
  isPending: boolean;
  onSaveProfile: (e: React.FormEvent) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-base font-semibold text-[var(--text)]">
            Non-essential spending reflection
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Expenses outside categories marked{" "}
            <Link
              href="/finance/categories"
              className="text-[var(--text)] underline"
            >
              Essential
            </Link>
            .
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3.5">
            <div className="text-xs text-[var(--muted)]">Last 7 days</div>
            <div className="num mt-1 text-lg font-medium text-[var(--warning)]">
              {formatLifeDuration(data.reflection.last7DaysCost)}
            </div>
            <div className="num mt-0.5 text-xs text-[var(--faint)]">
              {formatRupiah(data.reflection.last7Amount)} ·{" "}
              {data.reflection.last7Count} tx
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--ground)] p-3.5">
            <div className="text-xs text-[var(--muted)]">Last 30 days</div>
            <div className="num mt-1 text-lg font-medium text-[var(--warning)]">
              {formatLifeDuration(data.reflection.last30DaysCost)}
            </div>
            <div className="num mt-0.5 text-xs text-[var(--faint)]">
              {formatRupiah(data.reflection.last30Amount)} ·{" "}
              {data.reflection.last30Count} tx
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-medium text-[var(--muted)]">
            Top non-essential categories (30d)
          </h3>
          {data.reflection.topCategories30d.length === 0 ? (
            <p className="text-xs text-[var(--faint)]">
              No non-essential expenses in the last 30 days.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--rule)] text-sm">
              {data.reflection.topCategories30d.map((cat) => (
                <li
                  key={cat.categoryKey}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <span className="truncate text-[var(--text)]">
                    {cat.categoryName}
                  </span>
                  <span className="num shrink-0 text-xs text-[var(--muted)]">
                    {formatRupiah(cat.totalAmount)} ·{" "}
                    <span className="text-[var(--warning)]">
                      {formatLifeDuration(cat.daysCost)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <form
        onSubmit={onSaveProfile}
        className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <div>
          <h2 className="text-base font-semibold text-[var(--text)]">
            Work time &amp; purchase brake
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Optional income and work hours let the transaction form show cost in
            work hours.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${formId}-income`}
              className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
            >
              Monthly income (optional)
            </label>
            <RupiahInput
              id={`${formId}-income`}
              value={incomeRaw}
              onValueChange={onIncomeRawChange}
              placeholder="2.000.000"
            />
          </div>

          <div>
            <label
              htmlFor={`${formId}-hours`}
              className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
            >
              Work hours / month (optional)
            </label>
            <input
              id={`${formId}-hours`}
              type="text"
              inputMode="numeric"
              value={workHoursRaw}
              onChange={(e) =>
                onWorkHoursRawChange(sanitizeIntInput(e.target.value))
              }
              placeholder="160"
              className={`num ${INPUT_CLASS}`}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-threshold`}
            className="mb-1.5 block text-xs font-medium text-[var(--muted)]"
          >
            Confirm non-essential purchase threshold (days)
          </label>
          <input
            id={`${formId}-threshold`}
            type="text"
            inputMode="numeric"
            required
            value={bigPurchaseRaw}
            onChange={(e) =>
              onBigPurchaseRawChange(sanitizeIntInput(e.target.value))
            }
            placeholder="3"
            aria-describedby={`${formId}-threshold-help`}
            className={`num ${INPUT_CLASS} max-w-36`}
          />
          <span
            id={`${formId}-threshold-help`}
            className="mt-1 block text-xs text-[var(--muted)]"
          >
            Ask for an extra confirmation in the transaction form when a
            non-essential expense costs at least this many survival days.
          </span>
        </div>

        {data.runway.hourlyWage !== null && (
          <p className="num text-xs text-[var(--muted)]">
            Current work rate: {formatRupiah(Math.round(data.runway.hourlyWage))}
            /hour
          </p>
        )}

        <div className="pt-1">
          <Button type="submit" disabled={isPending}>
            Save settings
          </Button>
        </div>
      </form>
    </div>
  );
}

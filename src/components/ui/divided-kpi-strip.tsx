import type { LucideIcon } from "lucide-react";

export interface KpiItem {
  label: string;
  value: string;
  subline?: string;
  icon?: LucideIcon;
  tone?: "default" | "positive" | "negative" | "warning";
}

const VALUE_TONE: Record<NonNullable<KpiItem["tone"]>, string> = {
  default: "text-[var(--text)]",
  positive: "text-[var(--positive)]",
  negative: "text-[var(--negative)]",
  warning: "text-[var(--warning)]",
};

export function DividedKpiStrip({ items }: { items: KpiItem[] }) {
  const count = items.length;
  const desktopCols =
    count === 1
      ? "sm:grid-cols-1"
      : count === 2
        ? "sm:grid-cols-2"
        : count === 3
          ? "sm:grid-cols-3"
          : "sm:grid-cols-4";

  return (
    <div
      className={`grid grid-cols-2 divide-x divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] ${desktopCols} sm:divide-y-0`}
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        const spanLastOdd =
          count % 2 === 1 && idx === count - 1 ? "col-span-2 sm:col-span-1" : "";

        return (
          <div key={item.label} className={`p-3.5 sm:p-4 ${spanLastOdd}`}>
            <div className="flex items-center gap-1.5 text-xs text-[var(--faint)]">
              {Icon && (
                <Icon
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]"
                />
              )}
              <span className="truncate">{item.label}</span>
            </div>
            <div
              className={`num mt-1 text-xl font-medium sm:text-2xl ${VALUE_TONE[item.tone ?? "default"]}`}
            >
              {item.value}
            </div>
            {item.subline && (
              <div className="num mt-0.5 truncate text-xs text-[var(--muted)]">
                {item.subline}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

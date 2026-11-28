export interface KpiItem {
  label: string;
  value: string;
  subline?: string;
}

export function DividedKpiStrip({ items }: { items: KpiItem[] }) {
  return (
    <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] rounded-2xl bg-[var(--surface)] sm:grid-cols-4 sm:divide-y-0">
      {items.map((item) => (
        <div key={item.label} className="p-5">
          <div className="text-xs text-[var(--faint)]">{item.label}</div>
          <div className="num mt-1.5 text-2xl font-medium text-[var(--text)]">
            {item.value}
          </div>
          {item.subline && (
            <div className="mt-1 text-xs text-[var(--muted)]">{item.subline}</div>
          )}
        </div>
      ))}
    </div>
  );
}

"use client";

export interface TabOption<T extends string> {
  key: T;
  label: string;
}

export function UnderlineTabs<T extends string>({
  tabs,
  active,
  onChange,
  ariaLabel,
}: {
  tabs: TabOption<T>[];
  active: T;
  onChange: (key: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex snap-x snap-proximity gap-5 overflow-x-auto border-b border-[var(--border)]"
    >
      {tabs.map((t) => {
        const isActive = t.key === active;
        return (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={(e) => {
              e.currentTarget.scrollIntoView({
                block: "nearest",
                inline: "nearest",
              });
              onChange(t.key);
            }}
            className={`relative shrink-0 snap-start pb-2.5 text-sm font-medium transition-colors aria-selected:text-[var(--text)] aria-selected:after:absolute aria-selected:after:inset-x-0 aria-selected:after:bottom-0 aria-selected:after:border-b-2 aria-selected:after:border-[var(--text)] aria-selected:after:content-[''] ${
              isActive
                ? "text-[var(--text)]"
                : "text-[var(--faint)] hover:text-[var(--muted)]"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}


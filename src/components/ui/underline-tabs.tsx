"use client";

export interface TabOption<T extends string> {
  key: T;
  label: string;
}

export function UnderlineTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: TabOption<T>[];
  active: T;
  onChange: (key: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="flex gap-5 overflow-x-auto border-b border-[var(--border)]"
    >
      {tabs.map((t) => {
        const isActive = t.key === active;
        return (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(t.key)}
            className={`relative shrink-0 pb-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "text-[var(--text)]"
                : "text-[var(--faint)] hover:text-[var(--muted)]"
            }`}
          >
            {t.label}
            {isActive && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--text)]" />
            )}
          </button>
        );
      })}
    </div>
  );
}

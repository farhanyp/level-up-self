import type { LucideIcon } from "lucide-react";

export function EmptyState({
  message,
  icon: Icon,
}: {
  message: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--control)] px-4 py-3 text-center text-xs text-[var(--faint)] sm:text-sm">
      {Icon && <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />}
      <span>{message}</span>
    </div>
  );
}

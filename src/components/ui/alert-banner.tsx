type AlertTone = "error" | "success";

const TONE_CLASS: Record<AlertTone, string> = {
  error: "bg-[var(--pill-negative-bg)] text-[var(--pill-negative-ink)]",
  success: "bg-[var(--pill-positive-bg)] text-[var(--pill-positive-ink)]",
};

export function AlertBanner({
  tone = "error",
  compact = false,
  children,
}: {
  tone?: AlertTone;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`${
        compact ? "rounded-lg px-3 py-2 text-xs" : "rounded-xl px-4 py-3 text-sm"
      } ${TONE_CLASS[tone]}`}
    >
      {children}
    </p>
  );
}

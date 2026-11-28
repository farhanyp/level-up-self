export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex min-h-12 items-center justify-center rounded-xl border border-dashed border-[var(--control)] px-4 py-3 text-sm text-[var(--faint)]">
      {message}
    </div>
  );
}

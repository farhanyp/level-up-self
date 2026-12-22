import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const STYLES: Record<Variant, string> = {
  primary:
    "bg-[var(--primary-bg)] text-[var(--primary-ink)] hover:bg-[#e6e6e6] disabled:bg-[var(--raised)] disabled:text-[var(--muted)]",
  secondary:
    "border border-[var(--control)] bg-transparent text-[var(--text)] hover:bg-[var(--raised)] disabled:opacity-50",
  danger:
    "border border-[var(--negative)] bg-transparent text-[var(--negative)] hover:bg-[var(--pill-negative-bg)] disabled:opacity-50",
  ghost:
    "bg-transparent text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-50",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed ${STYLES[variant]} ${className}`}
    />
  );
}

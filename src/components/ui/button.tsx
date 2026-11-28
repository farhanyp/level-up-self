import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const STYLES: Record<Variant, string> = {
  primary:
    "bg-[var(--primary-bg)] text-[var(--primary-ink)] hover:bg-[#e6e6e6]",
  secondary:
    "border border-[var(--control)] bg-transparent text-[var(--text)] hover:bg-[var(--raised)]",
  danger:
    "border border-[var(--negative)] bg-transparent text-[var(--negative)] hover:bg-[var(--pill-negative-bg)]",
  ghost: "bg-transparent text-[var(--muted)] hover:text-[var(--text)]",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-40 ${STYLES[variant]} ${className}`}
    />
  );
}

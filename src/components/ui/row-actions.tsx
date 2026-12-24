"use client";

import { Archive, Pencil, RotateCcw, Trash2 } from "lucide-react";

const ICON_BTN_BASE =
  "rounded-full text-[var(--faint)] transition-colors hover:bg-[var(--raised)] disabled:opacity-50";

export function RowEditButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      className={`${ICON_BTN_BASE} p-2 hover:text-[var(--text)]`}
    >
      <Pencil className="h-3.5 w-3.5" />
    </button>
  );
}

export function RowArchiveButton({
  label,
  title,
  onClick,
  disabled,
}: {
  label: string;
  title?: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      title={title}
      className={`${ICON_BTN_BASE} p-2 hover:text-[var(--text)]`}
    >
      <Archive className="h-3.5 w-3.5" />
    </button>
  );
}

export function RowRestoreButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)] disabled:opacity-50"
    >
      <RotateCcw className="h-3.5 w-3.5" />
      <span>Restore</span>
    </button>
  );
}

export function ConfirmDeleteButton({
  confirming,
  onRequestConfirm,
  onConfirm,
  label,
  title,
  disabled,
  size = "md",
}: {
  confirming: boolean;
  onRequestConfirm: () => void;
  onConfirm: () => void;
  label: string;
  title?: string;
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  if (confirming) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onConfirm}
        className={`${
          size === "sm" ? "h-6 px-2" : "h-7 px-2.5"
        } rounded-full bg-[var(--pill-negative-bg)] text-xs font-medium text-[var(--pill-negative-ink)] disabled:opacity-50`}
      >
        Confirm
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onRequestConfirm}
      aria-label={label}
      title={title}
      className={`${ICON_BTN_BASE} ${
        size === "sm" ? "p-1.5" : "p-2"
      } hover:text-[var(--negative)]`}
    >
      <Trash2 className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} />
    </button>
  );
}

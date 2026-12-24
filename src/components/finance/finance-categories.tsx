"use client";

import { useState, useTransition } from "react";
import { Archive, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import type {
  FinanceCategoriesPageDTO,
  FinanceCategoryDTO,
} from "@/lib/cached-queries";
import type { FinanceCategoryTypeValue } from "@/lib/finance-schemas";
import {
  archiveFinanceCategoryAction,
  deleteFinanceCategoryAction,
  restoreFinanceCategoryAction,
} from "@/actions/finance-actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { CategoryFormModal } from "./category-form-modal";

type CategoryTab = "EXPENSE" | "INCOME" | "ARCHIVED";

const TABS: TabOption<CategoryTab>[] = [
  { key: "EXPENSE", label: "Expense" },
  { key: "INCOME", label: "Income" },
  { key: "ARCHIVED", label: "Archived" },
];

export function FinanceCategories({
  data,
}: {
  data: FinanceCategoriesPageDTO;
}) {
  const [tab, setTab] = useState<CategoryTab>("EXPENSE");
  const [modalCategory, setModalCategory] = useState<
    FinanceCategoryDTO | null | undefined
  >(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = data.categories.filter((c) => {
    if (tab === "ARCHIVED") return c.isArchived;
    if (c.isArchived) return false;
    return c.type === tab;
  });

  const defaultType: FinanceCategoryTypeValue =
    tab === "INCOME" ? "INCOME" : "EXPENSE";

  const handleArchive = (id: string) => {
    startTransition(async () => {
      await archiveFinanceCategoryAction(id);
      setConfirmDeleteId(null);
    });
  };

  const handleRestore = (id: string) => {
    startTransition(async () => {
      await restoreFinanceCategoryAction(id);
      setConfirmDeleteId(null);
    });
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      await deleteFinanceCategoryAction(id);
      setConfirmDeleteId(null);
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">
            Categories
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Organize expense and income categories. Deleting a category keeps
            past transactions intact.
          </p>
        </div>

        <Button type="button" onClick={() => setModalCategory(null)}>
          <Plus className="h-4 w-4" />
          New category
        </Button>
      </div>

      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Category type filter"
      />

      {filtered.length === 0 ? (
        <EmptyState
          message={
            tab === "ARCHIVED"
              ? "No archived categories."
              : `No ${tab.toLowerCase()} categories yet.`
          }
        />
      ) : (
        <ul className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
          {filtered.map((c) => (
            <li
              key={c.id}
              className="flex min-h-14 items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <div
                  className={`text-sm font-medium ${
                    c.isArchived ? "text-[var(--faint)]" : "text-[var(--text)]"
                  }`}
                >
                  {c.name}
                </div>
                <p className="num mt-0.5 text-xs text-[var(--muted)]">
                  {c.transactionCount} transaction(s)
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {c.isEssential && (
                  <StatusPill tone="positive">Essential</StatusPill>
                )}
                <StatusPill tone="neutral">
                  {c.type === "EXPENSE" ? "Expense" : "Income"}
                </StatusPill>

                {c.isArchived ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleRestore(c.id)}
                    aria-label={`Restore ${c.name}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restore</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setModalCategory(c)}
                      aria-label={`Edit ${c.name}`}
                      className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleArchive(c.id)}
                      aria-label={`Archive ${c.name}`}
                      title="Archive category"
                      className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}

                {confirmDeleteId === c.id ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(c.id)}
                    className="h-7 rounded-full bg-[var(--pill-negative-bg)] px-2.5 text-xs font-medium text-[var(--pill-negative-ink)]"
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(c.id)}
                    aria-label={`Delete ${c.name}`}
                    title="Delete category (transactions are kept)"
                    className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {modalCategory !== undefined && (
        <CategoryFormModal
          initialCategory={modalCategory}
          defaultType={defaultType}
          onClose={() => setModalCategory(undefined)}
        />
      )}
    </div>
  );
}

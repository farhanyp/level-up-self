"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Tag } from "lucide-react";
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
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ConfirmDeleteButton,
  RowArchiveButton,
  RowEditButton,
  RowRestoreButton,
} from "@/components/ui/row-actions";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { useAsyncAction } from "@/components/ui/use-async-action";
import { CategoryFormModal } from "./category-form-modal";

type CategoryTab = "EXPENSE" | "INCOME" | "ARCHIVED";

const TABS: TabOption<CategoryTab>[] = [
  { key: "EXPENSE", label: "Pengeluaran" },
  { key: "INCOME", label: "Pemasukan" },
  { key: "ARCHIVED", label: "Arsip" },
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
  const { error, confirmDeleteId, setConfirmDeleteId, isPending, runAction } =
    useAsyncAction("Gagal menjalankan aksi.");

  const filtered = data.categories.filter((c) => {
    if (tab === "ARCHIVED") return c.isArchived;
    if (c.isArchived) return false;
    return c.type === tab;
  });

  const defaultType: FinanceCategoryTypeValue =
    tab === "INCOME" ? "INCOME" : "EXPENSE";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            Kategori
          </h1>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            {data.categories.filter((c) => !c.isArchived).length} aktif
          </p>
        </div>

        <Button type="button" onClick={() => setModalCategory(null)}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>Baru</span>
        </Button>
      </div>

      {error && <AlertBanner>{error}</AlertBanner>}

      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Filter jenis kategori"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Tag}
          message={
            tab === "ARCHIVED"
              ? "Belum ada kategori di arsip."
              : tab === "INCOME"
                ? "Belum ada kategori pemasukan."
                : "Belum ada kategori pengeluaran."
          }
        />
      ) : (
        <ul className="divide-y divide-[var(--rule)] border-b border-[var(--rule)]">
          {filtered.map((c) => {
            const DirIcon =
              c.type === "INCOME" ? ArrowDownLeft : ArrowUpRight;
            return (
              <li
                key={c.id}
                className="flex min-h-12 items-center justify-between gap-2.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <DirIcon
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 ${
                      c.type === "INCOME"
                        ? "text-[var(--positive)]"
                        : "text-[var(--negative)]"
                    }`}
                  />
                  <div className="min-w-0">
                    <div
                      className={`truncate text-sm font-medium ${
                        c.isArchived
                          ? "text-[var(--faint)]"
                          : "text-[var(--text)]"
                      }`}
                    >
                      {c.name}
                    </div>
                    <p className="num text-xs text-[var(--faint)]">
                      {c.transactionCount} transaksi
                    </p>
                  </div>
                </div>

              <div className="flex shrink-0 items-center gap-2">
                <StatusPill tone="neutral">
                  {c.type === "EXPENSE" ? "Keluar" : "Masuk"}
                </StatusPill>

                {c.isArchived ? (
                  <RowRestoreButton
                    label={`Pulihkan ${c.name}`}
                    disabled={isPending}
                    onClick={() =>
                      runAction(() => restoreFinanceCategoryAction(c.id))
                    }
                  />
                ) : (
                  <>
                    <RowEditButton
                      label={`Ubah ${c.name}`}
                      onClick={() => setModalCategory(c)}
                    />
                    <RowArchiveButton
                      label={`Arsipkan ${c.name}`}
                      title="Arsipkan kategori"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => archiveFinanceCategoryAction(c.id))
                      }
                    />
                  </>
                )}

                <ConfirmDeleteButton
                  confirming={confirmDeleteId === c.id}
                  disabled={isPending}
                  onRequestConfirm={() => setConfirmDeleteId(c.id)}
                  onConfirm={() =>
                    runAction(() => deleteFinanceCategoryAction(c.id))
                  }
                  label={`Hapus ${c.name}`}
                  title="Hapus kategori (riwayat transaksi tetap tersimpan)"
                />
              </div>
            </li>
            );
          })}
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

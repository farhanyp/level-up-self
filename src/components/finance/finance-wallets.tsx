"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Lock, LockOpen, Plus, Wallet } from "lucide-react";
import type { FinanceWalletsPageDTO, WalletDTO } from "@/lib/cached-queries";
import { WALLET_TYPE_LABELS } from "@/lib/finance-schemas";
import { formatRupiah } from "@/lib/formatters";
import {
  archiveWalletAction,
  deleteWalletAction,
  restoreWalletAction,
  toggleWalletLockAction,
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
import { WALLET_TYPE_ICONS } from "./finance-icons";
import { WalletFormModal } from "./wallet-form-modal";

type WalletTab = "ACTIVE" | "ARCHIVED";

const TABS: TabOption<WalletTab>[] = [
  { key: "ACTIVE", label: "Aktif" },
  { key: "ARCHIVED", label: "Arsip" },
];

export function FinanceWallets({ data }: { data: FinanceWalletsPageDTO }) {
  const [tab, setTab] = useState<WalletTab>("ACTIVE");
  const [modalWallet, setModalWallet] = useState<WalletDTO | null | undefined>(
    undefined
  );
  const { error, confirmDeleteId, setConfirmDeleteId, isPending, runAction } =
    useAsyncAction("Gagal menjalankan aksi.");

  const filteredWallets = data.wallets.filter((w) =>
    tab === "ARCHIVED" ? w.isArchived : !w.isArchived
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            Dompet
          </h1>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            {formatRupiah(data.totalBalance)} · Tersedia{" "}
            {formatRupiah(data.totalAvailableBalance)}
          </p>
        </div>

        <Button type="button" onClick={() => setModalWallet(null)}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>Baru</span>
        </Button>
      </div>

      {error && <AlertBanner>{error}</AlertBanner>}

      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Filter status dompet"
      />

      {filteredWallets.length === 0 ? (
        <EmptyState
          icon={Wallet}
          message={
            tab === "ARCHIVED"
              ? "Belum ada dompet di arsip."
              : "Belum ada dompet."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredWallets.map((w) => {
            const TypeIcon = WALLET_TYPE_ICONS[w.type];
            const targetPct =
              w.monthlyTarget && w.monthlyTarget > 0
                ? Math.min(
                    100,
                    Math.round((w.monthlySpent / w.monthlyTarget) * 100)
                  )
                : null;
            const overTarget =
              w.monthlyTarget !== null && w.monthlySpent > w.monthlyTarget;

            return (
              <div
                key={w.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <TypeIcon
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-[var(--faint)]"
                        />
                        <h2 className="truncate text-sm font-semibold text-[var(--text)] sm:text-base">
                          {w.name}
                        </h2>
                        <StatusPill tone="neutral">
                          {WALLET_TYPE_LABELS[w.type]}
                        </StatusPill>
                        {w.isLocked && (
                          <StatusPill tone="warning">Terkunci</StatusPill>
                        )}
                        {!w.includeInTotal && (
                          <StatusPill tone="neutral">Di luar total</StatusPill>
                        )}
                      </div>
                      {w.description && (
                        <p className="mt-1 truncate text-xs text-[var(--muted)]">
                          {w.description}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {w.isArchived ? (
                        <RowRestoreButton
                          label={`Pulihkan ${w.name}`}
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => restoreWalletAction(w.id))
                          }
                        />
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              runAction(() => toggleWalletLockAction(w.id))
                            }
                            aria-label={
                              w.isLocked ? `Buka kunci ${w.name}` : `Kunci ${w.name}`
                            }
                            title={w.isLocked ? "Buka kunci dompet" : "Kunci dompet"}
                            className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                          >
                            {w.isLocked ? (
                              <LockOpen className="h-3.5 w-3.5" />
                            ) : (
                              <Lock className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <RowEditButton
                            label={`Ubah ${w.name}`}
                            onClick={() => setModalWallet(w)}
                          />
                          <RowArchiveButton
                            label={`Arsipkan ${w.name}`}
                            title="Arsipkan dompet"
                            disabled={isPending}
                            onClick={() =>
                              runAction(() => archiveWalletAction(w.id))
                            }
                          />
                        </>
                      )}

                      <ConfirmDeleteButton
                        confirming={confirmDeleteId === w.id}
                        disabled={isPending}
                        onRequestConfirm={() => setConfirmDeleteId(w.id)}
                        onConfirm={() =>
                          runAction(() => deleteWalletAction(w.id))
                        }
                        label={`Hapus ${w.name}`}
                        title="Hapus dompet (riwayat transaksi tetap tersimpan)"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="num text-2xl font-medium text-[var(--text)]">
                      {formatRupiah(w.currentBalance)}
                    </div>
                    {w.minBalance > 0 && (
                      <div className="num mt-1 flex flex-wrap gap-x-3 text-xs text-[var(--muted)]">
                        <span>Tersedia {formatRupiah(w.availableBalance)}</span>
                        <span className="text-[var(--faint)]">
                          Min {formatRupiah(w.minBalance)}
                        </span>
                        {w.currentBalance < w.minBalance && (
                          <span className="text-[var(--warning)]">
                            Kurang {formatRupiah(w.minBalance - w.currentBalance)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {w.monthlyTarget !== null && targetPct !== null && (
                    <div className="space-y-1.5">
                      <div className="num flex items-center justify-between text-xs text-[var(--muted)]">
                        <span>
                          Terpakai {formatRupiah(w.monthlySpent)} dari{" "}
                          {formatRupiah(w.monthlyTarget)}
                        </span>
                        <span
                          className={
                            overTarget
                              ? "text-[var(--negative)]"
                              : "text-[var(--faint)]"
                          }
                        >
                          {targetPct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--raised)]">
                        <div
                          className={`h-full ${
                            overTarget
                              ? "bg-[var(--negative)]"
                              : "bg-[var(--accent)]"
                          }`}
                          style={{ width: `${targetPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[var(--rule)] pt-3 text-xs">
                  <span className="num text-[var(--faint)]">
                    {w.transactionCount} transaksi
                  </span>
                  <Link
                    href={`/finance/transactions?walletId=${encodeURIComponent(w.id)}`}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)]"
                  >
                    <span>Lihat transaksi</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalWallet !== undefined && (
        <WalletFormModal
          initialWallet={modalWallet}
          onClose={() => setModalWallet(undefined)}
        />
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Plus,
  Search,
  Users,
} from "lucide-react";
import type { DebtPartyDTO, FinanceDebtsPageDTO } from "@/lib/cached-queries";
import type { DebtEntryKindValue } from "@/lib/finance-schemas";
import { formatRupiah, formatSignedRupiah } from "@/lib/formatters";
import {
  archiveDebtPartyAction,
  deleteDebtEntryAction,
  deleteDebtPartyAction,
  restoreDebtPartyAction,
} from "@/actions/finance-actions";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { INPUT_SM_CLASS } from "@/components/ui/form-controls";
import {
  ConfirmDeleteButton,
  RowArchiveButton,
  RowEditButton,
  RowRestoreButton,
} from "@/components/ui/row-actions";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
import { useAsyncAction } from "@/components/ui/use-async-action";
import { DebtEntryFormModal } from "./debt-entry-form-modal";
import { DebtPartyFormModal } from "./debt-party-form-modal";

type DebtTab = "ACTIVE" | "SETTLED" | "ARCHIVED";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function FinanceDebts({ data }: { data: FinanceDebtsPageDTO }) {
  const searchId = useId();
  const [tab, setTab] = useState<DebtTab>("ACTIVE");
  const [query, setQuery] = useState("");
  const [partyModal, setPartyModal] = useState<DebtPartyDTO | null | undefined>(
    undefined
  );
  const [entryModal, setEntryModal] = useState<{
    party: DebtPartyDTO;
    kind: DebtEntryKindValue;
  } | null>(null);
  const { error, confirmDeleteId, setConfirmDeleteId, isPending, runAction } =
    useAsyncAction("Aksi gagal dijalankan.");

  const {
    activeParties,
    settledParties,
    archivedParties,
    totalAddedActive,
    totalRepaidActive,
  } = useMemo(() => {
    const active: DebtPartyDTO[] = [];
    const settled: DebtPartyDTO[] = [];
    const archived: DebtPartyDTO[] = [];
    let added = 0;
    let repaid = 0;

    for (const p of data.parties) {
      if (p.isArchived) {
        archived.push(p);
        continue;
      }
      added += p.totalAdded;
      repaid += p.totalRepaid;
      if (p.netBalance === 0 && p.entryCount > 0) {
        settled.push(p);
      } else {
        active.push(p);
      }
    }

    // Prioritize largest unpaid debt first, then zero-balance new parties, then overpaid
    active.sort((a, b) => b.netBalance - a.netBalance || a.name.localeCompare(b.name));
    settled.sort((a, b) => a.name.localeCompare(b.name));
    archived.sort((a, b) => a.name.localeCompare(b.name));

    return {
      activeParties: active,
      settledParties: settled,
      archivedParties: archived,
      totalAddedActive: added,
      totalRepaidActive: repaid,
    };
  }, [data.parties]);

  const tabs: TabOption<DebtTab>[] = [
    { key: "ACTIVE", label: `Aktif (${activeParties.length})` },
    { key: "SETTLED", label: `Lunas (${settledParties.length})` },
    { key: "ARCHIVED", label: `Arsip (${archivedParties.length})` },
  ];

  const baseList =
    tab === "ACTIVE"
      ? activeParties
      : tab === "SETTLED"
        ? settledParties
        : archivedParties;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.note ?? "").toLowerCase().includes(q)
    );
  }, [baseList, query]);

  const overallPaidPct =
    totalAddedActive > 0
      ? Math.min(100, Math.round((totalRepaidActive / totalAddedActive) * 100))
      : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            Utang
          </h1>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            Kewajiban bayar · {data.openPartiesCount} belum selesai
          </p>
        </div>

        <Button type="button" onClick={() => setPartyModal(null)}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>Orang</span>
        </Button>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "Sisa utang",
            value: formatRupiah(data.totalYouOwe),
            subline:
              totalAddedActive > 0
                ? `Dari ${formatRupiah(totalAddedActive)}`
                : undefined,
            icon: ArrowUpRight,
            tone: data.totalYouOwe > 0 ? "warning" : "default",
          },
          data.totalOwedToMe > 0
            ? {
                label: "Lebih bayar",
                value: formatRupiah(data.totalOwedToMe),
                icon: ArrowDownLeft,
                tone: "positive",
              }
            : {
                label: "Sudah dibayar",
                value: formatRupiah(totalRepaidActive),
                subline:
                  overallPaidPct !== null ? `${overallPaidPct}% terbayar` : undefined,
                icon: CheckCircle2,
                tone:
                  overallPaidPct === 100 && totalAddedActive > 0
                    ? "positive"
                    : "default",
              },
          {
            label: "Belum lunas",
            value: String(data.openPartiesCount),
            subline:
              settledParties.length > 0
                ? `${settledParties.length} sudah lunas`
                : undefined,
            icon: Users,
          },
        ]}
      />

      {error && <AlertBanner>{error}</AlertBanner>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <UnderlineTabs
          tabs={tabs}
          active={tab}
          onChange={setTab}
          ariaLabel="Filter daftar utang"
        />

        {data.parties.length >= 4 && (
          <div className="relative w-full sm:w-56">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--faint)]"
            />
            <label htmlFor={searchId} className="sr-only">
              Cari nama atau catatan
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama..."
              className={`w-full pl-8 text-xs sm:text-sm ${INPUT_SM_CLASS}`}
            />
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        query.trim() ? (
          <EmptyState
            icon={Search}
            message={`Tidak ada pihak yang cocok dengan "${query.trim()}".`}
          />
        ) : (
          <div className="space-y-3">
            <EmptyState
              icon={Users}
              message={
                tab === "ARCHIVED"
                  ? "Belum ada data arsip."
                  : tab === "SETTLED"
                    ? "Belum ada utang yang lunas."
                    : "Belum ada catatan utang aktif."
              }
            />
            {tab === "ACTIVE" && data.parties.length === 0 && (
              <div className="flex justify-center">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setPartyModal(null)}
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  <span>Tambah orang pertama</span>
                </Button>
              </div>
            )}
          </div>
        )
      ) : (
        <ul className="space-y-3">
          {filtered.map((p) => {
            const youOwe = p.netBalance > 0;
            const overpaid = p.netBalance < 0;
            const settled = p.netBalance === 0 && p.entryCount > 0;
            const partyKey = `party:${p.id}`;
            const paidPct =
              p.totalAdded > 0
                ? Math.min(100, Math.round((p.totalRepaid / p.totalAdded) * 100))
                : 0;

            return (
              <li
                key={p.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                {/* Header: Identity + Prominent Balance */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--raised)] text-xs font-semibold text-[var(--text)]"
                    >
                      {getInitials(p.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="truncate text-sm font-semibold text-[var(--text)] sm:text-base">
                          {p.name}
                        </h2>
                        <StatusPill
                          tone={
                            youOwe
                              ? "warning"
                              : overpaid || settled
                                ? "positive"
                                : "neutral"
                          }
                        >
                          {youOwe
                            ? "Belum lunas"
                            : overpaid
                              ? "Lebih bayar"
                              : settled
                                ? "Lunas"
                                : "Baru"}
                        </StatusPill>
                      </div>
                      {p.note && (
                        <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                          {p.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-xs text-[var(--faint)]">
                      {youOwe
                        ? "Sisa utang"
                        : overpaid
                          ? "Lebih bayar"
                          : "Saldo"}
                    </div>
                    <div
                      className={`num text-lg font-medium sm:text-xl ${
                        youOwe
                          ? "text-[var(--warning)]"
                          : overpaid
                            ? "text-[var(--positive)]"
                            : "text-[var(--muted)]"
                      }`}
                    >
                      {formatRupiah(Math.abs(p.netBalance))}
                    </div>
                  </div>
                </div>

                {/* Repayment Progress Bar */}
                {p.totalAdded > 0 && (
                  <div className="mt-3.5 space-y-1.5">
                    <div className="num flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                      <span>
                        Terbayar {formatRupiah(p.totalRepaid)} dari{" "}
                        {formatRupiah(p.totalAdded)}
                      </span>
                      <span
                        className={
                          paidPct >= 100
                            ? "font-medium text-[var(--positive)]"
                            : "text-[var(--faint)]"
                        }
                      >
                        {paidPct}%
                      </span>
                    </div>
                    <progress
                      aria-label={`Progres pelunasan ke ${p.name}`}
                      max={p.totalAdded}
                      value={Math.min(p.totalAdded, p.totalRepaid)}
                      className={`ql-progress ${
                        paidPct >= 100
                          ? "ql-progress-accent"
                          : "ql-progress-warning"
                      }`}
                    />
                  </div>
                )}

                {/* Dedicated Action Footer */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rule)] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!p.isArchived && youOwe && (
                      <Button
                        type="button"
                        onClick={() =>
                          setEntryModal({ party: p, kind: "REPAY" })
                        }
                        className="h-8 px-3.5 text-xs"
                      >
                        <span>Bayar</span>
                      </Button>
                    )}
                    {!p.isArchived && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setEntryModal({ party: p, kind: "ADD" })}
                        className="h-8 px-3 text-xs"
                      >
                        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Utang</span>
                      </Button>
                    )}
                    {p.isArchived && (
                      <RowRestoreButton
                        label={`Pulihkan ${p.name}`}
                        disabled={isPending}
                        onClick={() =>
                          runAction(() => restoreDebtPartyAction(p.id))
                        }
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {!p.isArchived && (
                      <>
                        <RowEditButton
                          label={`Ubah ${p.name}`}
                          onClick={() => setPartyModal(p)}
                        />
                        <RowArchiveButton
                          label={`Arsipkan ${p.name}`}
                          title="Arsipkan orang"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => archiveDebtPartyAction(p.id))
                          }
                        />
                      </>
                    )}
                    <ConfirmDeleteButton
                      confirming={confirmDeleteId === partyKey}
                      disabled={isPending}
                      onRequestConfirm={() => setConfirmDeleteId(partyKey)}
                      onConfirm={() =>
                        runAction(() => deleteDebtPartyAction(p.id))
                      }
                      label={`Hapus ${p.name}`}
                      title="Hapus orang dan catatan utang (transaksi dompet tetap aman)"
                    />
                  </div>
                </div>

                {/* Accessible Animated History Disclosure */}
                {p.entries.length > 0 && (
                  <details className="ql-details group mt-3 border-t border-[var(--rule)] pt-2.5">
                    <summary className="flex cursor-pointer items-center gap-1.5 py-1 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)]">
                      <ChevronRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-open:rotate-90"
                      />
                      <span>Riwayat ({p.entries.length})</span>
                    </summary>

                    <div className="mt-2 space-y-1">
                      <div className="flex justify-end pb-1">
                        <Link
                          href={`/finance/transactions?q=${encodeURIComponent(p.name)}`}
                          className="inline-flex items-center gap-1 text-xs text-[var(--muted)] transition-colors hover:text-[var(--text)]"
                        >
                          <span>Lihat di transaksi</span>
                          <ArrowRight aria-hidden="true" className="h-3 w-3" />
                        </Link>
                      </div>

                      <ul className="divide-y divide-[var(--rule)] rounded-xl bg-[var(--ground)] px-3">
                        {p.entries.map((entry) => {
                          const entryKey = `entry:${entry.id}`;
                          const isAdd = entry.kind === "ADD";
                          return (
                            <li
                              key={entry.id}
                              className="flex items-center justify-between gap-2.5 py-2.5 text-xs"
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-2">
                                {isAdd ? (
                                  <ArrowUpRight
                                    aria-hidden="true"
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warning)]"
                                  />
                                ) : (
                                  <ArrowDownLeft
                                    aria-hidden="true"
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--positive)]"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="truncate font-medium text-[var(--text)]">
                                      {entry.title}
                                    </span>
                                    {entry.transactionId && (
                                      <StatusPill
                                        tone="neutral"
                                        className="h-5 px-1.5"
                                      >
                                        Dompet
                                      </StatusPill>
                                    )}
                                  </div>
                                  <div className="num mt-0.5 truncate text-[var(--faint)]">
                                    {entry.activeDate}
                                    {entry.note ? ` · ${entry.note}` : ""}
                                  </div>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                <span
                                  className={`num font-medium ${
                                    isAdd
                                      ? "text-[var(--warning)]"
                                      : "text-[var(--positive)]"
                                  }`}
                                >
                                  {formatSignedRupiah(
                                    isAdd ? entry.amount : -entry.amount
                                  )}
                                </span>

                                <ConfirmDeleteButton
                                  size="sm"
                                  confirming={confirmDeleteId === entryKey}
                                  disabled={isPending}
                                  onRequestConfirm={() =>
                                    setConfirmDeleteId(entryKey)
                                  }
                                  onConfirm={() =>
                                    runAction(() =>
                                      deleteDebtEntryAction(entry.id)
                                    )
                                  }
                                  label={`Hapus catatan ${entry.title}`}
                                  title={
                                    entry.transactionId
                                      ? "Lepas hubungan utang (transaksi dompet tetap aman)"
                                      : "Hapus catatan utang"
                                  }
                                />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {partyModal !== undefined && (
        <DebtPartyFormModal
          initialParty={partyModal}
          onClose={() => setPartyModal(undefined)}
        />
      )}

      {entryModal && (
        <DebtEntryFormModal
          party={entryModal.party}
          initialKind={entryModal.kind}
          activeDate={data.activeDate}
          onClose={() => setEntryModal(null)}
        />
      )}
    </div>
  );
}

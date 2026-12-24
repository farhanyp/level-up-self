"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Plus,
  User,
  Users,
} from "lucide-react";
import type { DebtPartyDTO, FinanceDebtsPageDTO } from "@/lib/cached-queries";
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

const TABS: TabOption<DebtTab>[] = [
  { key: "ACTIVE", label: "Active" },
  { key: "SETTLED", label: "Settled" },
  { key: "ARCHIVED", label: "Archived" },
];

export function FinanceDebts({ data }: { data: FinanceDebtsPageDTO }) {
  const [tab, setTab] = useState<DebtTab>("ACTIVE");
  const [partyModal, setPartyModal] = useState<DebtPartyDTO | null | undefined>(
    undefined
  );
  const [entryParty, setEntryParty] = useState<DebtPartyDTO | null>(null);
  const { error, confirmDeleteId, setConfirmDeleteId, isPending, runAction } =
    useAsyncAction("Action failed.");

  const filtered = data.parties.filter((p) => {
    if (tab === "ARCHIVED") return p.isArchived;
    if (p.isArchived) return false;
    if (tab === "SETTLED") return p.netBalance === 0 && p.entryCount > 0;
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)] sm:text-2xl">
            Debts
          </h1>
          <p className="num mt-0.5 text-xs text-[var(--muted)]">
            Payable · {data.openPartiesCount} open
          </p>
        </div>

        <Button type="button" onClick={() => setPartyModal(null)}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>Person</span>
        </Button>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "You owe",
            value: formatRupiah(data.totalYouOwe),
            icon: ArrowUpRight,
            tone: data.totalYouOwe > 0 ? "warning" : "default",
          },
          {
            label: "Open",
            value: String(data.openPartiesCount),
            icon: Users,
          },
          {
            label: "Overpaid",
            value: formatRupiah(data.totalOwedToMe),
            icon: ArrowDownLeft,
            tone: data.totalOwedToMe > 0 ? "positive" : "default",
          },
        ]}
      />

      {error && <AlertBanner>{error}</AlertBanner>}

      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Debt list filter"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          message={
            tab === "ARCHIVED"
              ? "No archived people."
              : tab === "SETTLED"
                ? "No settled balances."
                : "No people yet."
          }
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((p) => {
            const youOwe = p.netBalance > 0;
            const overpaid = p.netBalance < 0;
            const partyKey = `party:${p.id}`;

            return (
              <li
                key={p.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <User
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[var(--faint)]"
                      />
                      <h2 className="truncate text-sm font-semibold text-[var(--text)] sm:text-base">
                        {p.name}
                      </h2>
                      <StatusPill
                        tone={
                          youOwe ? "warning" : overpaid ? "positive" : "neutral"
                        }
                      >
                        {youOwe
                          ? "You owe"
                          : overpaid
                            ? "Overpaid"
                            : "Settled"}
                      </StatusPill>
                    </div>
                    {p.note && (
                      <p className="mt-1 truncate text-xs text-[var(--muted)]">
                        {p.note}
                      </p>
                    )}
                    <p className="num mt-2 text-xs text-[var(--muted)]">
                      Borrowed {formatRupiah(p.totalAdded)} · Paid{" "}
                      {formatRupiah(p.totalRepaid)} · {p.entryCount} entry(s)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      className={`num text-xl font-medium ${
                        youOwe
                          ? "text-[var(--warning)]"
                          : overpaid
                            ? "text-[var(--positive)]"
                            : "text-[var(--muted)]"
                      }`}
                    >
                      {formatRupiah(Math.abs(p.netBalance))}
                    </div>

                    <div className="flex items-center gap-1">
                      {!p.isArchived && (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setEntryParty(p)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Entry
                        </Button>
                      )}

                      {p.isArchived ? (
                        <RowRestoreButton
                          label={`Restore ${p.name}`}
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => restoreDebtPartyAction(p.id))
                          }
                        />
                      ) : (
                        <>
                          <RowEditButton
                            label={`Edit ${p.name}`}
                            onClick={() => setPartyModal(p)}
                          />
                          <RowArchiveButton
                            label={`Archive ${p.name}`}
                            title="Archive person"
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
                        label={`Delete ${p.name}`}
                        title="Delete person and debt entries (wallet transactions are kept)"
                      />
                    </div>
                  </div>
                </div>

                {p.entries.length > 0 && (
                  <details className="group mt-4 border-t border-[var(--rule)] pt-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]">
                      <span className="inline-flex items-center gap-1.5">
                        <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                        History ({p.entries.length})
                      </span>
                      <Link
                        href={`/finance/transactions?q=${encodeURIComponent(p.name)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        <span>View in transactions</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </summary>

                    <ul className="mt-2 divide-y divide-[var(--rule)]">
                      {p.entries.map((entry) => {
                        const entryKey = `entry:${entry.id}`;
                        return (
                          <li
                            key={entry.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium text-[var(--text)]">
                                  {entry.title}
                                </span>
                                {entry.transactionId && (
                                  <StatusPill tone="neutral">
                                    Linked tx
                                  </StatusPill>
                                )}
                              </div>
                              <div className="num mt-0.5 text-[var(--faint)]">
                                {entry.activeDate}
                                {entry.note ? ` · ${entry.note}` : ""}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <span
                                className={`num font-medium ${
                                  entry.kind === "ADD"
                                    ? "text-[var(--warning)]"
                                    : "text-[var(--positive)]"
                                }`}
                              >
                                {formatSignedRupiah(
                                  entry.kind === "ADD"
                                    ? entry.amount
                                    : -entry.amount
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
                                label={`Delete entry ${entry.title}`}
                                title={
                                  entry.transactionId
                                    ? "Remove debt link (wallet transaction is kept)"
                                    : "Delete debt entry"
                                }
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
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

      {entryParty && (
        <DebtEntryFormModal
          party={entryParty}
          activeDate={data.activeDate}
          onClose={() => setEntryParty(null)}
        />
      )}
    </div>
  );
}

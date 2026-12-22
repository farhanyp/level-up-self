"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  Archive,
  ArrowRight,
  ChevronDown,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { DebtPartyDTO, FinanceDebtsPageDTO } from "@/lib/cached-queries";
import { formatRupiah, formatSignedRupiah } from "@/lib/formatters";
import {
  archiveDebtPartyAction,
  deleteDebtEntryAction,
  deleteDebtPartyAction,
  restoreDebtPartyAction,
} from "@/actions/finance-actions";
import { Button } from "@/components/ui/button";
import { DividedKpiStrip } from "@/components/ui/divided-kpi-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status-pill";
import { UnderlineTabs, type TabOption } from "@/components/ui/underline-tabs";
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
  const [confirmDeletePartyId, setConfirmDeletePartyId] = useState<string | null>(
    null
  );
  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = useState<string | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = data.parties.filter((p) => {
    if (tab === "ARCHIVED") return p.isArchived;
    if (p.isArchived) return false;
    if (tab === "SETTLED") return p.netBalance === 0 && p.entryCount > 0;
    return true;
  });

  const runAction = (fn: () => Promise<void>) => {
    setError(null);
    startTransition(async () => {
      try {
        await fn();
        setConfirmDeletePartyId(null);
        setConfirmDeleteEntryId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Action failed.");
        setConfirmDeletePartyId(null);
        setConfirmDeleteEntryId(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">Debts</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Track money you owe others when you spend or use their funds.
            Linking a name on a transaction adds to (or pays off) your debt to
            them.
          </p>
        </div>

        <Button type="button" onClick={() => setPartyModal(null)}>
          <Plus className="h-4 w-4" />
          Add person
        </Button>
      </div>

      <DividedKpiStrip
        items={[
          {
            label: "You owe",
            value: formatRupiah(data.totalYouOwe),
            subline: "Active unpaid debt",
          },
          {
            label: "Open people",
            value: String(data.openPartiesCount),
            subline: "With non-zero balance",
          },
          {
            label: "Overpaid / owed to you",
            value: formatRupiah(data.totalOwedToMe),
            subline: "If you paid more than owed",
          },
        ]}
      />

      {error && (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-xl bg-[var(--pill-negative-bg)] px-4 py-3 text-sm text-[var(--pill-negative-ink)]"
        >
          {error}
        </p>
      )}

      <UnderlineTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        ariaLabel="Debt list filter"
      />

      {filtered.length === 0 ? (
        <EmptyState
          message={
            tab === "ARCHIVED"
              ? "No archived people."
              : tab === "SETTLED"
                ? "No settled balances yet."
                : "No people yet. Add someone here or link a new name when recording a transaction."
          }
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((p) => {
            const youOwe = p.netBalance > 0;
            const overpaid = p.netBalance < 0;

            return (
              <li
                key={p.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-medium text-[var(--text)]">
                        {p.name}
                      </h2>
                      <StatusPill
                        tone={youOwe ? "warning" : overpaid ? "positive" : "neutral"}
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
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => restoreDebtPartyAction(p.id))
                          }
                          aria-label={`Restore ${p.name}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--control)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--raised)]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setPartyModal(p)}
                            aria-label={`Edit ${p.name}`}
                            className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              runAction(() => archiveDebtPartyAction(p.id))
                            }
                            aria-label={`Archive ${p.name}`}
                            title="Archive person"
                            className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--text)]"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}

                      {confirmDeletePartyId === p.id ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => deleteDebtPartyAction(p.id))
                          }
                          className="h-7 rounded-full bg-[var(--pill-negative-bg)] px-2.5 text-xs font-medium text-[var(--pill-negative-ink)]"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePartyId(p.id)}
                          aria-label={`Delete ${p.name}`}
                          title="Delete person and debt entries (wallet transactions are kept)"
                          className="rounded-full p-2 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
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
                      {p.entries.map((entry) => (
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
                                <StatusPill tone="neutral">Linked tx</StatusPill>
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

                            {confirmDeleteEntryId === entry.id ? (
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() =>
                                  runAction(() =>
                                    deleteDebtEntryAction(entry.id)
                                  )
                                }
                                className="h-6 rounded-full bg-[var(--pill-negative-bg)] px-2 text-xs font-medium text-[var(--pill-negative-ink)]"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteEntryId(entry.id)}
                                aria-label={`Delete entry ${entry.title}`}
                                title={
                                  entry.transactionId
                                    ? "Remove debt link (wallet transaction is kept)"
                                    : "Delete debt entry"
                                }
                                className="rounded-full p-1.5 text-[var(--faint)] transition-colors hover:bg-[var(--raised)] hover:text-[var(--negative)]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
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

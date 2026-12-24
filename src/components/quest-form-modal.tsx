"use client";

import { useState, useTransition } from "react";
import type { QuestDTO } from "@/lib/cached-queries";
import {
  parseStringToInt,
  sanitizeIntInput,
} from "@/lib/formatters";
import type { FrequencyType, ScheduleConfig } from "@/lib/quest-dates";
import { createQuestAction, updateQuestAction } from "@/actions/quest-actions";
import { Button } from "@/components/ui/button";
import { INPUT_CLASS } from "@/components/ui/form-controls";
import { Modal } from "@/components/ui/modal";

const WEEKDAYS = [
  { id: 1, label: "Sen" },
  { id: 2, label: "Sel" },
  { id: 3, label: "Rab" },
  { id: 4, label: "Kam" },
  { id: 5, label: "Jum" },
  { id: 6, label: "Sab" },
  { id: 7, label: "Min" },
];

export function QuestFormModal({
  activeDate,
  initialQuest,
  onClose,
  onSaved,
}: {
  activeDate: string;
  initialQuest?: QuestDTO | null;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const cfg = (initialQuest?.scheduleConfig ?? {}) as Record<string, unknown>;
  const [title, setTitle] = useState(initialQuest?.title ?? "");
  const [description, setDescription] = useState(initialQuest?.description ?? "");
  const [category, setCategory] = useState<"BASELINE" | "DISCIPLINE">(
    initialQuest?.category ?? "DISCIPLINE"
  );
  const [freq, setFreq] = useState<FrequencyType>(
    initialQuest?.frequencyType ?? "DAILY"
  );
  const [intervalDays, setIntervalDays] = useState(
    typeof cfg.intervalDays === "number" ? String(cfg.intervalDays) : "3"
  );
  const [weeklyMode, setWeeklyMode] = useState<"SPECIFIC_DAYS" | "FLEXIBLE">(
    cfg.mode === "SPECIFIC_DAYS" ? "SPECIFIC_DAYS" : "FLEXIBLE"
  );
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    Array.isArray(cfg.daysOfWeek) ? (cfg.daysOfWeek as number[]) : [1, 3, 5]
  );
  const [monthlyMode, setMonthlyMode] = useState<"SPECIFIC_DATE" | "FLEXIBLE">(
    cfg.mode === "SPECIFIC_DATE" && typeof cfg.dayOfMonth === "number"
      ? "SPECIFIC_DATE"
      : "FLEXIBLE"
  );
  const [dayOfMonth, setDayOfMonth] = useState(
    typeof cfg.dayOfMonth === "number" ? String(cfg.dayOfMonth) : "1"
  );
  const [yearlyMode, setYearlyMode] = useState<"SPECIFIC_DATE" | "FLEXIBLE">(
    cfg.mode === "SPECIFIC_DATE" && typeof cfg.month === "number"
      ? "SPECIFIC_DATE"
      : "FLEXIBLE"
  );
  const [yearlyMonth, setYearlyMonth] = useState(
    typeof cfg.month === "number" ? String(cfg.month) : "1"
  );
  const [yearlyDay, setYearlyDay] = useState(
    typeof cfg.day === "number" ? String(cfg.day) : "1"
  );
  const [isPending, startTransition] = useTransition();

  const buildSchedule = (): ScheduleConfig => {
    if (freq === "EVERY_N_DAYS") {
      const anchorDate =
        typeof cfg.anchorDate === "string" ? cfg.anchorDate : activeDate;
      return {
        intervalDays: parseStringToInt(intervalDays) ?? 3,
        anchorDate,
      };
    }
    if (freq === "WEEKLY") {
      return weeklyMode === "FLEXIBLE"
        ? { mode: "FLEXIBLE" }
        : { mode: "SPECIFIC_DAYS", daysOfWeek };
    }
    if (freq === "MONTHLY") {
      return monthlyMode === "FLEXIBLE"
        ? { mode: "FLEXIBLE" }
        : { mode: "SPECIFIC_DATE", dayOfMonth: parseStringToInt(dayOfMonth) ?? 1 };
    }
    if (freq === "YEARLY") {
      return yearlyMode === "FLEXIBLE"
        ? { mode: "FLEXIBLE" }
        : {
            mode: "SPECIFIC_DATE",
            month: parseStringToInt(yearlyMonth) ?? 1,
            day: parseStringToInt(yearlyDay) ?? 1,
          };
    }
    return {};
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      title,
      description: description || undefined,
      category,
      frequencyType: freq,
      scheduleConfig: buildSchedule(),
    };

    startTransition(async () => {
      if (initialQuest) {
        await updateQuestAction({ id: initialQuest.id, ...payload });
      } else {
        await createQuestAction(payload);
      }
      onSaved?.();
      onClose();
    });
  };

  return (
    <Modal
      title={initialQuest ? "Ubah tugas" : "Tugas baru"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            Judul
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="mis. Olahraga 20 menit"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
            Deskripsi (opsional)
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Catatan atau detail target"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Kategori
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as "BASELINE" | "DISCIPLINE")
              }
              className={INPUT_CLASS}
            >
              <option value="DISCIPLINE">Disiplin</option>
              <option value="BASELINE">Dasar harian</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Jadwal
            </label>
            <select
              value={freq}
              onChange={(e) => setFreq(e.target.value as FrequencyType)}
              className={INPUT_CLASS}
            >
              <option value="DAILY">Harian</option>
              <option value="EVERY_N_DAYS">Tiap beberapa hari</option>
              <option value="WEEKLY">Mingguan</option>
              <option value="MONTHLY">Bulanan</option>
              <option value="YEARLY">Tahunan</option>
            </select>
          </div>
        </div>

        {freq === "EVERY_N_DAYS" && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Ulangi tiap (hari)
            </label>
            <input
              type="text"
              inputMode="numeric"
              required
              value={intervalDays}
              onChange={(e) => setIntervalDays(sanitizeIntInput(e.target.value))}
              className={`num ${INPUT_CLASS}`}
            />
          </div>
        )}

        {freq === "WEEKLY" && (
          <div className="space-y-2.5">
            <select
              value={weeklyMode}
              onChange={(e) =>
                setWeeklyMode(e.target.value as "SPECIFIC_DAYS" | "FLEXIBLE")
              }
              className={INPUT_CLASS}
            >
              <option value="FLEXIBLE">Fleksibel (kapan saja minggu ini)</option>
              <option value="SPECIFIC_DAYS">Hari tertentu</option>
            </select>
            {weeklyMode === "SPECIFIC_DAYS" && (
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((d) => {
                  const active = daysOfWeek.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        setDaysOfWeek((prev) =>
                          active
                            ? prev.filter((x) => x !== d.id)
                            : [...prev, d.id]
                        )
                      }
                      className={`h-8 rounded-full px-3 text-xs font-medium ${
                        active
                          ? "bg-[var(--primary-bg)] text-[var(--primary-ink)]"
                          : "bg-[var(--raised)] text-[var(--muted)]"
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {freq === "MONTHLY" && (
          <div className="space-y-2.5">
            <select
              value={monthlyMode}
              onChange={(e) =>
                setMonthlyMode(e.target.value as "SPECIFIC_DATE" | "FLEXIBLE")
              }
              className={INPUT_CLASS}
            >
              <option value="FLEXIBLE">Fleksibel (kapan saja bulan ini)</option>
              <option value="SPECIFIC_DATE">Tanggal tertentu</option>
            </select>
            {monthlyMode === "SPECIFIC_DATE" && (
              <input
                type="text"
                inputMode="numeric"
                required
                value={dayOfMonth}
                onChange={(e) => setDayOfMonth(sanitizeIntInput(e.target.value))}
                className={`num ${INPUT_CLASS}`}
              />
            )}
          </div>
        )}

        {freq === "YEARLY" && (
          <div className="space-y-2.5">
            <select
              value={yearlyMode}
              onChange={(e) =>
                setYearlyMode(e.target.value as "SPECIFIC_DATE" | "FLEXIBLE")
              }
              className={INPUT_CLASS}
            >
              <option value="FLEXIBLE">Fleksibel (kapan saja tahun ini)</option>
              <option value="SPECIFIC_DATE">Bulan dan tanggal tertentu</option>
            </select>
            {yearlyMode === "SPECIFIC_DATE" && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="Bulan (1-12)"
                  value={yearlyMonth}
                  onChange={(e) => setYearlyMonth(sanitizeIntInput(e.target.value))}
                  className={`num ${INPUT_CLASS}`}
                />
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="Tanggal (1-31)"
                  value={yearlyDay}
                  onChange={(e) => setYearlyDay(sanitizeIntInput(e.target.value))}
                  className={`num ${INPUT_CLASS}`}
                />
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={isPending}>
            {initialQuest ? "Simpan" : "Tambah tugas"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

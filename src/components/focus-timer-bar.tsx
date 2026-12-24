"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square, Timer, Volume2, VolumeX } from "lucide-react";
import {
  formatCountdown,
  getRemainingSeconds,
  parseStringToInt,
  sanitizeIntInput,
} from "@/lib/formatters";
import { playTickSound, unlockFocusAudio } from "@/lib/focus-audio";
import { Button } from "@/components/ui/button";
import { FOCUS_SOUND_STORAGE_KEY, useWs } from "./ws-provider";

const PRESETS = [5, 15, 25, 45, 60];
const QUICK_LABELS = ["Pendinginan", "Reset niat", "Fokus dalam"];

export interface FocusQuestOption {
  id: string;
  title: string;
}

export function FocusTimerBar({ quests }: { quests: FocusQuestOption[] }) {
  const { activeFocus, startFocus, cancelFocus, connected, clockOffsetMs } =
    useWs();
  const [selectedMin, setSelectedMin] = useState(25);
  const [customInput, setCustomInput] = useState("25");
  const [selectedQuestId, setSelectedQuestId] = useState("");
  const [sessionLabel, setSessionLabel] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [remainingSec, setRemainingSec] = useState(0);
  const lastTickedSecRef = useRef<number | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(FOCUS_SOUND_STORAGE_KEY);
    if (saved === "false") setSoundEnabled(false);
  }, []);

  useEffect(() => {
    if (!activeFocus) {
      setRemainingSec(0);
      lastTickedSecRef.current = null;
      return;
    }

    const tick = () => {
      const diff = getRemainingSeconds(activeFocus.endsAt, clockOffsetMs);
      setRemainingSec(diff);

      if (diff > 0 && lastTickedSecRef.current !== diff) {
        lastTickedSecRef.current = diff;
        if (soundEnabled) {
          playTickSound(diff % 2 === 0);
        }
      }
    };

    tick();
    const id = setInterval(tick, 200);

    const onGesture = () => {
      if (soundEnabled) void unlockFocusAudio();
    };
    window.addEventListener("pointerdown", onGesture, { once: true });
    window.addEventListener("keydown", onGesture, { once: true });

    return () => {
      clearInterval(id);
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
  }, [activeFocus, clockOffsetMs, soundEnabled]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem(FOCUS_SOUND_STORAGE_KEY, String(next));
    if (next) {
      void unlockFocusAudio().then((ready) => {
        if (ready) playTickSound(true);
      });
    }
  };

  const applyMinutes = (mins: number) => {
    const clamped = Math.max(1, Math.min(180, Math.round(mins) || 1));
    setSelectedMin(clamped);
    setCustomInput(String(clamped));
  };

  const handleCustomChange = (val: string) => {
    const clean = sanitizeIntInput(val);
    setCustomInput(clean);
    const parsed = parseStringToInt(clean);
    if (parsed !== null && parsed >= 1 && parsed <= 180) {
      setSelectedMin(parsed);
    }
  };

  const handleStart = () => {
    if (soundEnabled) void unlockFocusAudio();
    const parsed = parseStringToInt(customInput) ?? selectedMin;
    const mins = Math.max(1, Math.min(180, parsed));
    setSelectedMin(mins);
    setCustomInput(String(mins));
    startFocus(mins * 60, selectedQuestId || null, sessionLabel.trim() || null);
  };

  const activeQuestTitle = activeFocus?.questId
    ? quests.find((q) => q.id === activeFocus.questId)?.title
    : null;

  return (
    <section
      aria-label="Timer fokus"
      className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <Timer
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 ${
              activeFocus ? "text-[var(--accent)]" : "text-[var(--faint)]"
            }`}
          />
          {activeFocus ? (
            <>
              <span className="num text-xl font-medium text-[var(--accent)] sm:text-2xl">
                {formatCountdown(remainingSec)}
              </span>
              {activeFocus.label && (
                <span className="truncate rounded-md bg-[var(--pill-neutral-bg)] px-2 py-0.5 text-xs font-medium text-[var(--text)]">
                  {activeFocus.label}
                </span>
              )}
              {activeQuestTitle && (
                <span className="truncate text-xs text-[var(--muted)]">
                  {activeQuestTitle}
                </span>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-[var(--text)]">
                Fokus
              </span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  connected ? "bg-[var(--accent)]" : "bg-[var(--warning)]"
                }`}
                aria-label={connected ? "Terhubung" : "Menghubungkan ulang"}
                title={connected ? "Terhubung" : "Menghubungkan ulang"}
              />
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? "Bisukan bunyi detak" : "Nyalakan bunyi detak"}
            title={soundEnabled ? "Detak aktif" : "Bisu"}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors sm:px-3 ${
              soundEnabled
                ? "border-[var(--control)] text-[var(--text)] hover:bg-[var(--raised)]"
                : "border-[var(--border)] text-[var(--faint)] hover:text-[var(--muted)]"
            }`}
          >
            {soundEnabled ? (
              <Volume2 aria-hidden="true" className="h-3.5 w-3.5" />
            ) : (
              <VolumeX aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {soundEnabled ? "Detak" : "Bisu"}
            </span>
          </button>

          {activeFocus ? (
            <Button
              type="button"
              variant="danger"
              onClick={() => cancelFocus(activeFocus.id)}
            >
              <Square aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
              <span>Berhenti</span>
            </Button>
          ) : (
            <Button type="button" disabled={!connected} onClick={handleStart}>
              <Play aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
              <span>Mulai</span>
            </Button>
          )}
        </div>
      </div>

      {!activeFocus && (
        <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            <input
              type="text"
              value={sessionLabel}
              onChange={(e) => setSessionLabel(e.target.value)}
              maxLength={80}
              placeholder="Niat / kegiatan..."
              aria-label="Nama atau niat sesi fokus"
              className="h-8 min-w-0 flex-1 rounded-full border border-[var(--control)] bg-[var(--ground)] px-3 text-xs text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)] sm:max-w-44"
            />
            <div className="flex items-center gap-0.5">
              {QUICK_LABELS.map((tag) => {
                const active = sessionLabel === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSessionLabel(active ? "" : tag)}
                    className={`h-7 rounded-full px-2 text-xs transition-colors ${
                      active
                        ? "bg-[var(--raised)] text-[var(--text)]"
                        : "text-[var(--faint)] hover:text-[var(--muted)]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            {quests.length > 0 && (
              <select
                aria-label="Tautkan sesi fokus ke tugas"
                value={selectedQuestId}
                onChange={(e) => setSelectedQuestId(e.target.value)}
                className="h-8 max-w-36 rounded-full border border-[var(--control)] bg-[var(--ground)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--text)]"
              >
                <option value="">Fokus bebas</option>
                {quests.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-0.5">
              {PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => applyMinutes(m)}
                  className={`num h-8 rounded-full px-2 text-xs font-medium transition-colors ${
                    selectedMin === m
                      ? "bg-[var(--raised)] text-[var(--text)]"
                      : "text-[var(--faint)] hover:text-[var(--muted)]"
                  }`}
                >
                  {m}m
                </button>
              ))}
              <input
                type="text"
                inputMode="numeric"
                value={customInput}
                onChange={(e) => handleCustomChange(e.target.value)}
                aria-label="Durasi fokus kustom (menit)"
                className="num ml-1 h-8 w-12 rounded-full border border-[var(--control)] bg-[var(--ground)] px-2 text-center text-xs text-[var(--text)] outline-none focus:border-[var(--text)]"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

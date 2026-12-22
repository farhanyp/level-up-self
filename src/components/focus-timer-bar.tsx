"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Square, Volume2, VolumeX } from "lucide-react";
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
const QUICK_LABELS = ["Pendinginan", "Reset intention", "Deep work"];

export interface FocusQuestOption {
  id: string;
  title: string;
}

export function FocusTimerBar({ quests }: { quests: FocusQuestOption[] }) {
  const { activeFocus, startFocus, cancelFocus, connected, clockOffsetMs } = useWs();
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
      aria-label="Focus timer"
      className="space-y-3 rounded-2xl bg-[var(--surface)] px-5 py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="text-sm font-medium text-[var(--text)]">
            Focus session
          </span>
          {activeFocus ? (
            <>
              <span className="num text-2xl font-medium text-[var(--accent)]">
                {formatCountdown(remainingSec)}
              </span>
              {activeFocus.label && (
                <span className="rounded-md bg-[var(--pill-neutral-bg)] px-2 py-0.5 text-xs font-medium text-[var(--text)]">
                  {activeFocus.label}
                </span>
              )}
              {activeQuestTitle && (
                <span className="text-xs text-[var(--muted)]">
                  {activeQuestTitle}
                </span>
              )}
            </>
          ) : (
            <span className="text-xs text-[var(--faint)]">
              {connected ? "Live" : "Reconnecting"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? "Mute tick sound" : "Enable tick sound"}
            title={soundEnabled ? "Tick sound on" : "Tick sound off"}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
              soundEnabled
                ? "border-[var(--control)] text-[var(--text)] hover:bg-[var(--raised)]"
                : "border-[var(--border)] text-[var(--faint)] hover:text-[var(--muted)]"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>{soundEnabled ? "Tick on" : "Muted"}</span>
          </button>

          {activeFocus ? (
            <Button
              type="button"
              variant="danger"
              onClick={() => cancelFocus(activeFocus.id)}
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Cancel
            </Button>
          ) : (
            <Button type="button" disabled={!connected} onClick={handleStart}>
              <Play className="h-3.5 w-3.5 fill-current" />
              Start
            </Button>
          )}
        </div>
      </div>

      {!activeFocus && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border)] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={sessionLabel}
              onChange={(e) => setSessionLabel(e.target.value)}
              maxLength={80}
              placeholder="Activity or intention (optional)"
              aria-label="Focus session name or intention"
              className="h-9 w-56 rounded-full border border-[var(--control)] bg-[var(--ground)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--faint)] outline-none focus:border-[var(--text)]"
            />
            <div className="flex flex-wrap items-center gap-1">
              {QUICK_LABELS.map((tag) => {
                const active = sessionLabel === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSessionLabel(active ? "" : tag)}
                    className={`h-7 rounded-full px-2.5 text-xs transition-colors ${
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

          <div className="flex flex-wrap items-center gap-2">
            {quests.length > 0 && (
              <select
                aria-label="Link focus session to quest"
                value={selectedQuestId}
                onChange={(e) => setSelectedQuestId(e.target.value)}
                className="h-9 max-w-44 rounded-full border border-[var(--control)] bg-[var(--ground)] px-3 text-xs text-[var(--text)] outline-none focus:border-[var(--text)]"
              >
                <option value="">Free focus</option>
                {quests.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1">
              {PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => applyMinutes(m)}
                  className={`num h-9 rounded-full px-2.5 text-xs font-medium transition-colors ${
                    selectedMin === m
                      ? "bg-[var(--raised)] text-[var(--text)]"
                      : "text-[var(--faint)] hover:text-[var(--muted)]"
                  }`}
                >
                  {m}m
                </button>
              ))}
              <label className="flex items-center gap-1 pl-1 text-xs text-[var(--faint)]">
                <input
                  type="text"
                  inputMode="numeric"
                  value={customInput}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  aria-label="Custom focus minutes"
                  className="num h-9 w-16 rounded-full border border-[var(--control)] bg-[var(--ground)] px-2.5 text-center text-xs text-[var(--text)] outline-none focus:border-[var(--text)]"
                />
                <span>min</span>
              </label>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

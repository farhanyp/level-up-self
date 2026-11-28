"use client";

import { useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import { formatCountdown } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { useWs } from "./ws-provider";

const PRESETS = [15, 25, 45, 60];

export interface FocusQuestOption {
  id: string;
  title: string;
}

export function FocusTimerBar({ quests }: { quests: FocusQuestOption[] }) {
  const { activeFocus, startFocus, cancelFocus, connected } = useWs();
  const [selectedMin, setSelectedMin] = useState(25);
  const [selectedQuestId, setSelectedQuestId] = useState("");
  const [remainingSec, setRemainingSec] = useState(0);

  useEffect(() => {
    if (!activeFocus) {
      setRemainingSec(0);
      return;
    }

    const tick = () => {
      const diff = Math.max(
        0,
        Math.ceil((new Date(activeFocus.endsAt).getTime() - Date.now()) / 1000)
      );
      setRemainingSec(diff);
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeFocus]);

  const activeQuestTitle = activeFocus?.questId
    ? quests.find((q) => q.id === activeFocus.questId)?.title
    : null;

  return (
    <section
      aria-label="Focus timer"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--surface)] px-5 py-3.5"
    >
      <div className="flex items-baseline gap-3">
        <span className="text-sm font-medium text-[var(--text)]">
          Focus session
        </span>
        {activeFocus ? (
          <>
            <span className="num text-2xl font-medium text-[var(--accent)]">
              {formatCountdown(remainingSec)}
            </span>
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
                onClick={() => setSelectedMin(m)}
                className={`num h-9 rounded-full px-3 text-xs font-medium transition-colors ${
                  selectedMin === m
                    ? "bg-[var(--raised)] text-[var(--text)]"
                    : "text-[var(--faint)] hover:text-[var(--muted)]"
                }`}
              >
                {m}m
              </button>
            ))}
          </div>

          <Button
            type="button"
            disabled={!connected}
            onClick={() =>
              startFocus(selectedMin * 60, selectedQuestId || null)
            }
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Start
          </Button>
        </div>
      )}
    </section>
  );
}

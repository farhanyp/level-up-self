"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { refreshUserCacheAction } from "@/actions/quest-actions";
import { playCompletionChime } from "@/lib/focus-audio";
import type { TodaySummaryDTO } from "@/services/quest.service";
import type { ActiveFocusDTO } from "@/lib/ws-hub";

export const FOCUS_SOUND_STORAGE_KEY = "questlog:focus-tick-sound";

interface QuestSyncedPayload {
  questId: string;
  periodKey: string;
  completed: boolean;
  todaySummary: TodaySummaryDTO;
}

interface WsContextValue {
  connected: boolean;
  activeFocus: ActiveFocusDTO | null;
  clockOffsetMs: number;
  todaySummary: TodaySummaryDTO | null;
  lastQuestSync: QuestSyncedPayload | null;
  startFocus: (
    durationSec: number,
    questId?: string | null,
    label?: string | null
  ) => void;
  cancelFocus: (sessionId: string) => void;
  setTodaySummary: React.Dispatch<React.SetStateAction<TodaySummaryDTO | null>>;
}

const WsContext = createContext<WsContextValue | null>(null);

export function WsProvider({
  initialSummary,
  children,
}: {
  initialSummary?: TodaySummaryDTO;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [connected, setConnected] = useState(false);
  const [activeFocus, setActiveFocus] = useState<ActiveFocusDTO | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [todaySummary, setTodaySummary] = useState<TodaySummaryDTO | null>(
    initialSummary ?? null
  );
  const [lastQuestSync, setLastQuestSync] = useState<QuestSyncedPayload | null>(
    null
  );

  const connect = useCallback(() => {
    if (typeof window === "undefined") return;
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      ws.send(JSON.stringify({ event: "state:sync" }));
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.event === "state:sync") {
          if (typeof msg.payload.serverNow === "string") {
            const serverMs = new Date(msg.payload.serverNow).getTime();
            if (Number.isFinite(serverMs)) {
              setClockOffsetMs(serverMs - Date.now());
            }
          }
          setActiveFocus(msg.payload.activeFocus ?? null);
          if (msg.payload.todaySummary) {
            setTodaySummary(msg.payload.todaySummary);
          }
        } else if (msg.event === "quest:synced") {
          setLastQuestSync(msg.payload);
          setTodaySummary(msg.payload.todaySummary);
          router.refresh();
        } else if (msg.event === "focus:completed") {
          setActiveFocus(null);
          setTodaySummary(msg.payload.todaySummary);
          if (localStorage.getItem(FOCUS_SOUND_STORAGE_KEY) !== "false") {
            playCompletionChime();
          }
          void refreshUserCacheAction().finally(() => router.refresh());
        } else if (msg.event === "system:day_changed") {
          void refreshUserCacheAction().finally(() => router.refresh());
        }
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [router]);

  useEffect(() => {
    connect();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ event: "state:sync" }));
        } else {
          connect();
        }
      }
    };

    const handleOnline = () => {
      connect();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", handleOnline);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", handleOnline);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const startFocus = useCallback(
    (durationSec: number, questId?: string | null, label?: string | null) => {
      if (wsRef.current?.readyState !== WebSocket.OPEN) return;
      wsRef.current.send(
        JSON.stringify({
          event: "focus:start",
          payload: {
            durationSec,
            questId: questId ?? undefined,
            label: label ?? undefined,
          },
        })
      );
    },
    []
  );

  const cancelFocus = useCallback((sessionId: string) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        event: "focus:cancel",
        payload: { sessionId },
      })
    );
  }, []);

  return (
    <WsContext.Provider
      value={{
        connected,
        activeFocus,
        clockOffsetMs,
        todaySummary,
        lastQuestSync,
        startFocus,
        cancelFocus,
        setTodaySummary,
      }}
    >
      {children}
    </WsContext.Provider>
  );
}

export function useWs() {
  const ctx = useContext(WsContext);
  if (!ctx) {
    throw new Error("useWs must be used inside WsProvider");
  }
  return ctx;
}

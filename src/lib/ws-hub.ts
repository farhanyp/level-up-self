import type { WebSocket } from "ws";
import { TZDate } from "@date-fns/tz";
import { getActiveDate } from "./quest-dates";
import { sendPushToUser } from "./push";
import {
  cancelFocusSession,
  completeFocusSession,
  getActiveFocusSession,
  getAllRunningFocusSessions,
  startFocusSession,
} from "@/services/focus.service";
import {
  getTodaySummaryForUser,
  type TodaySummaryDTO,
} from "@/services/quest.service";
import { findDailySummary } from "@/repositories/summary.repository";
import {
  findUserSchedulePrefs,
  findUsersWithResetReminder,
} from "@/repositories/user.repository";

export interface ActiveFocusDTO {
  id: string;
  questId: string | null;
  label: string | null;
  durationSec: number;
  startedAt: string;
  endsAt: string;
  status: "RUNNING";
}

export type WsServerEvent =
  | {
      event: "state:sync";
      payload: {
        activeFocus: ActiveFocusDTO | null;
        todaySummary: TodaySummaryDTO;
        serverNow: string;
      };
    }
  | {
      event: "quest:synced";
      payload: {
        questId: string;
        periodKey: string;
        completed: boolean;
        todaySummary: TodaySummaryDTO;
      };
    }
  | {
      event: "focus:completed";
      payload: {
        sessionId: string;
        durationMin: number;
        label: string | null;
        todaySummary: TodaySummaryDTO;
      };
    }
  | {
      event: "system:day_changed";
      payload: { newActiveDate: string };
    };

class WsHub {
  private clients = new Map<string, Set<WebSocket>>();
  private focusTimers = new Map<string, NodeJS.Timeout>();
  private lastActiveDates = new Map<string, string>();
  private resetNotifiedKeys = new Set<string>();
  private initialized = false;
  private loopTimer: NodeJS.Timeout | null = null;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    const runningSessions = await getAllRunningFocusSessions();
    for (const session of runningSessions) {
      this.scheduleFocusCompletion(
        session.id,
        session.userId,
        session.durationSec,
        session.endsAt
      );
    }

    this.loopTimer = setInterval(() => {
      this.checkDayChangesAndReminders().catch((err) => {
        console.error("[ws-hub] periodic check failed:", err);
      });
    }, 60_000);
  }

  addClient(userId: string, ws: WebSocket): void {
    let set = this.clients.get(userId);
    if (!set) {
      set = new Set();
      this.clients.set(userId, set);
    }
    set.add(ws);

    ws.on("message", (raw) => {
      this.handleClientMessage(userId, ws, raw.toString()).catch((err) => {
        console.error("[ws-hub] message error:", err);
      });
    });

    ws.on("close", () => {
      const userSet = this.clients.get(userId);
      if (userSet) {
        userSet.delete(ws);
        if (userSet.size === 0) this.clients.delete(userId);
      }
    });

    this.sendSyncState(userId, ws).catch((err) => {
      console.error("[ws-hub] initial sync error:", err);
    });
  }

  broadcastToUser(
    userId: string,
    event: WsServerEvent["event"],
    payload: WsServerEvent["payload"]
  ): void {
    const userSet = this.clients.get(userId);
    if (!userSet || userSet.size === 0) return;

    const message = JSON.stringify({ event, payload });
    for (const socket of userSet) {
      if (socket.readyState === 1) socket.send(message);
    }
  }

  private async sendSyncState(userId: string, targetSocket?: WebSocket) {
    const [activeSession, todaySummary, user] = await Promise.all([
      getActiveFocusSession(userId),
      getTodaySummaryForUser(userId),
      findUserSchedulePrefs(userId),
    ]);

    if (user) {
      this.lastActiveDates.set(
        userId,
        getActiveDate(new Date(), user.timezone, user.dailyResetHour)
      );
    }

    const activeFocus: ActiveFocusDTO | null = activeSession
      ? {
          id: activeSession.id,
          questId: activeSession.questId,
          label: activeSession.label ?? null,
          durationSec: activeSession.durationSec,
          startedAt: activeSession.startedAt.toISOString(),
          endsAt: activeSession.endsAt.toISOString(),
          status: "RUNNING",
        }
      : null;

    const payload = {
      activeFocus,
      todaySummary,
      serverNow: new Date().toISOString(),
    };

    if (targetSocket) {
      if (targetSocket.readyState === 1) {
        targetSocket.send(JSON.stringify({ event: "state:sync", payload }));
      }
      return;
    }

    this.broadcastToUser(userId, "state:sync", payload);
  }

  private async handleClientMessage(
    userId: string,
    ws: WebSocket,
    raw: string
  ): Promise<void> {
    let parsed: { event?: string; payload?: Record<string, unknown> };
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }

    if (parsed.event === "state:sync") {
      await this.sendSyncState(userId, ws);
      return;
    }

    if (parsed.event === "focus:start") {
      const durationSec = Number(parsed.payload?.durationSec ?? 1500);
      const questId =
        typeof parsed.payload?.questId === "string" && parsed.payload.questId
          ? parsed.payload.questId
          : null;
      const label =
        typeof parsed.payload?.label === "string" ? parsed.payload.label : null;
      if (!Number.isFinite(durationSec) || durationSec < 60 || durationSec > 10800) {
        return;
      }

      const { session, cancelledIds } = await startFocusSession(
        userId,
        durationSec,
        questId,
        label
      );
      for (const id of cancelledIds) {
        const t = this.focusTimers.get(id);
        if (t) {
          clearTimeout(t);
          this.focusTimers.delete(id);
        }
      }

      this.scheduleFocusCompletion(session.id, userId, durationSec, session.endsAt);
      await this.sendSyncState(userId);
      return;
    }

    if (parsed.event === "focus:cancel") {
      const sessionId =
        typeof parsed.payload?.sessionId === "string"
          ? parsed.payload.sessionId
          : null;
      if (!sessionId) return;

      const timer = this.focusTimers.get(sessionId);
      if (timer) {
        clearTimeout(timer);
        this.focusTimers.delete(sessionId);
      }

      await cancelFocusSession(userId, sessionId);
      await this.sendSyncState(userId);
    }
  }

  private scheduleFocusCompletion(
    sessionId: string,
    userId: string,
    durationSec: number,
    endsAt: Date
  ): void {
    const delayMs = Math.max(0, endsAt.getTime() - Date.now());
    const timer = setTimeout(() => {
      this.handleFocusCompleted(sessionId, userId, durationSec).catch((err) => {
        console.error("[ws-hub] completeFocusSession error:", err);
      });
    }, delayMs);

    this.focusTimers.set(sessionId, timer);
  }

  private async handleFocusCompleted(
    sessionId: string,
    userId: string,
    durationSec: number
  ): Promise<void> {
    this.focusTimers.delete(sessionId);
    const result = await completeFocusSession(sessionId, userId, durationSec);
    if (!result) return;

    this.broadcastToUser(userId, "focus:completed", {
      sessionId,
      durationMin: result.durationMin,
      label: result.label,
      todaySummary: result.todaySummary,
    });

    await sendPushToUser(
      userId,
      {
        title: "Sesi Fokus Selesai",
        body: result.label
          ? `${result.label} — +${result.durationMin} menit fokus tercatat.`
          : `+${result.durationMin} menit fokus tercatat untuk hari ini.`,
        url: "/",
        tag: `focus-${sessionId}`,
      },
      "focus"
    );
  }

  private async checkDayChangesAndReminders(): Promise<void> {
    const now = new Date();

    for (const userId of this.clients.keys()) {
      const user = await findUserSchedulePrefs(userId);
      if (!user) continue;

      const currentActiveDate = getActiveDate(now, user.timezone, user.dailyResetHour);
      const prev = this.lastActiveDates.get(userId);
      if (prev && prev !== currentActiveDate) {
        this.lastActiveDates.set(userId, currentActiveDate);
        this.broadcastToUser(userId, "system:day_changed", {
          newActiveDate: currentActiveDate,
        });
      }
    }

    const usersWithPush = await findUsersWithResetReminder();
    for (const u of usersWithPush) {
      const tzNow = new TZDate(now, u.timezone);
      if (tzNow.getHours() !== (u.dailyResetHour + 22) % 24) continue;

      const activeDate = getActiveDate(now, u.timezone, u.dailyResetHour);
      const key = `${u.id}:${activeDate}`;
      if (this.resetNotifiedKeys.has(key)) continue;

      const summary = await findDailySummary(u.id, activeDate);
      this.resetNotifiedKeys.add(key);

      if (summary && (summary.isDailyClear || summary.isRestDay)) continue;
      const remaining = summary
        ? Math.max(0, summary.dueCount - summary.completedCount)
        : 0;
      if (remaining > 0) {
        await sendPushToUser(
          u.id,
          {
            title: "Reset Harian 2 Jam Lagi",
            body: `${remaining} tugas belum selesai hari ini. Jaga konsistensimu.`,
            url: "/",
            tag: `reset-${activeDate}`,
          },
          "reset"
        );
      }
    }
  }
}

const globalForWs = globalThis as unknown as {
  __questlogWsHub?: WsHub;
};

export function getWsHub(): WsHub {
  if (!globalForWs.__questlogWsHub) {
    globalForWs.__questlogWsHub = new WsHub();
  }
  return globalForWs.__questlogWsHub;
}

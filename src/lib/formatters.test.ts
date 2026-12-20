import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  formatFocusMinutes,
  formatFrequencyLabel,
  formatMetricValue,
  formatSignedDelta,
  getRemainingSeconds,
} from "./formatters";

describe("formatters", () => {
  it("formats countdown mm:ss", () => {
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(1505)).toBe("25:05");
  });

  it("computes remaining seconds compensating for client-server clock skew", () => {
    const serverNow = Date.parse("2026-12-11T17:00:00.000Z");
    const endsAt5m = new Date(serverNow + 5 * 60 * 1000).toISOString();
    const endsAt15m = new Date(serverNow + 15 * 60 * 1000).toISOString();

    // Client clock is 8m15s (495s) ahead of server
    const skewedClientNow = serverNow + 495_000;
    const clockOffsetMs = serverNow - skewedClientNow; // -495_000

    expect(getRemainingSeconds(endsAt5m, clockOffsetMs, skewedClientNow)).toBe(300);
    expect(getRemainingSeconds(endsAt15m, clockOffsetMs, skewedClientNow)).toBe(900);

    // Client clock is 10m behind server
    const slowClientNow = serverNow - 600_000;
    expect(getRemainingSeconds(endsAt5m, serverNow - slowClientNow, slowClientNow)).toBe(300);

    // Past end time clamps to 0
    expect(getRemainingSeconds(endsAt5m, clockOffsetMs, skewedClientNow + 301_000)).toBe(0);
  });

  it("formats focus minutes cleanly", () => {
    expect(formatFocusMinutes(45)).toBe("45m");
    expect(formatFocusMinutes(60)).toBe("1h");
    expect(formatFocusMinutes(95)).toBe("1h 35m");
  });

  it("formats frequency labels", () => {
    expect(formatFrequencyLabel("DAILY", {})).toBe("Daily");
    expect(
      formatFrequencyLabel("EVERY_N_DAYS", {
        intervalDays: 3,
        anchorDate: "2026-11-28",
      })
    ).toBe("Every 3d");
    expect(formatFrequencyLabel("WEEKLY", { mode: "FLEXIBLE" })).toBe(
      "Weekly · Flexible"
    );
  });

  it("formats metric values and signed deltas with true minus", () => {
    expect(formatMetricValue(76.25, "kg")).toBe("76.25 kg");
    expect(formatMetricValue(30, "min")).toBe("30 min");
    expect(formatSignedDelta(15, "min")).toBe("+15 min");
    expect(formatSignedDelta(-1.8, "kg")).toBe("−1.8 kg");
    expect(formatSignedDelta(0, "kg")).toBe("0 kg");
  });
});

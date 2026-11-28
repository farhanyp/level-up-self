import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  formatFocusMinutes,
  formatFrequencyLabel,
} from "./formatters";

describe("formatters", () => {
  it("formats countdown mm:ss", () => {
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(1505)).toBe("25:05");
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
});

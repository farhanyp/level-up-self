import { describe, expect, it } from "vitest";
import {
  formatCompactIdr,
  formatCompactRupiah,
  formatCountdown,
  formatFocusMinutes,
  formatFrequencyLabel,
  formatIdr,
  formatMetricValue,
  formatRupiah,
  formatRupiahInput,
  formatSignedDelta,
  formatSignedIdr,
  formatSignedRupiah,
  getRemainingSeconds,
  parseRupiahToNumber,
  parseStringToDecimal,
  parseStringToInt,
  sanitizeDecimalInput,
  sanitizeDigits,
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

    const skewedClientNow = serverNow + 495_000;
    const clockOffsetMs = serverNow - skewedClientNow;

    expect(getRemainingSeconds(endsAt5m, clockOffsetMs, skewedClientNow)).toBe(300);
    expect(getRemainingSeconds(endsAt15m, clockOffsetMs, skewedClientNow)).toBe(900);

    const slowClientNow = serverNow - 600_000;
    expect(
      getRemainingSeconds(endsAt5m, serverNow - slowClientNow, slowClientNow)
    ).toBe(300);

    expect(
      getRemainingSeconds(endsAt5m, clockOffsetMs, skewedClientNow + 301_000)
    ).toBe(0);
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
    expect(formatMetricValue(1250000, "Rp")).toBe("Rp 1.250.000");
    expect(formatSignedDelta(15, "min")).toBe("+15 min");
    expect(formatSignedDelta(-1.8, "kg")).toBe("−1.8 kg");
    expect(formatSignedDelta(50000, "IDR")).toBe("+Rp 50.000");
    expect(formatSignedDelta(0, "kg")).toBe("0 kg");
  });

  it("formats and parses Rupiah strings and numbers consistently", () => {
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatRupiah(1250000)).toBe("Rp 1.250.000");
    expect(formatRupiah("1.250.000")).toBe("Rp 1.250.000");
    expect(formatRupiah(-50000)).toBe("−Rp 50.000");
    expect(formatIdr(1250000)).toBe("Rp 1.250.000");

    expect(formatSignedRupiah(500000)).toBe("+Rp 500.000");
    expect(formatSignedRupiah("-75000")).toBe("−Rp 75.000");
    expect(formatSignedIdr(0)).toBe("Rp 0");

    expect(formatCompactRupiah(0)).toBe("0");
    expect(formatCompactRupiah(450000)).toBe("450 rb");
    expect(formatCompactIdr(1500000)).toBe("1,5 jt");

    expect(formatRupiahInput("")).toBe("");
    expect(formatRupiahInput("1250000")).toBe("1.250.000");
    expect(formatRupiahInput("Rp 50.000")).toBe("50.000");
    expect(formatRupiahInput(250000)).toBe("250.000");

    expect(parseRupiahToNumber("")).toBe(0);
    expect(parseRupiahToNumber("Rp 1.250.000")).toBe(1250000);
    expect(parseRupiahToNumber("−Rp 50.000")).toBe(-50000);
  });

  it("sanitizes and parses string inputs into integers and decimals", () => {
    expect(sanitizeDigits("abc12.300")).toBe("12300");
    expect(sanitizeDecimalInput("-76,54.2a")).toBe("-76.542");

    expect(parseStringToInt("25")).toBe(25);
    expect(parseStringToInt(" 04 ")).toBe(4);
    expect(parseStringToInt("")).toBeNull();
    expect(parseStringToInt("abc")).toBeNull();

    expect(parseStringToDecimal("76,5")).toBe(76.5);
    expect(parseStringToDecimal("-1.25")).toBe(-1.25);
    expect(parseStringToDecimal("")).toBeNull();
    expect(parseStringToDecimal("-")).toBeNull();
  });
});

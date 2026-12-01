import { describe, it, expect } from "vitest";
import { computeStreak } from "./streak";
import { istanbulDay } from "@/lib/usage/limit";

describe("computeStreak", () => {
  it("counts consecutive days ending today", () => {
    expect(computeStreak(["2026-12-01", "2026-12-02"], "2026-12-02")).toBe(2);
  });
  it("keeps the streak alive if the last practice was yesterday", () => {
    expect(computeStreak(["2026-11-30", "2026-12-01"], "2026-12-02")).toBe(2);
  });
  it("is 0 when the last practice was before yesterday", () => {
    expect(computeStreak(["2026-11-29"], "2026-12-02")).toBe(0);
  });
  it("is 0 with no practice", () => {
    expect(computeStreak([], "2026-12-02")).toBe(0);
  });
  it("stops at a gap and ignores order/duplicates", () => {
    expect(computeStreak(["2026-12-02", "2026-11-28", "2026-12-01", "2026-12-01"], "2026-12-02")).toBe(2);
  });
  it("crosses month boundaries", () => {
    expect(computeStreak(["2026-11-30", "2026-12-01"], "2026-12-01")).toBe(2);
  });
  it("uses Istanbul days near midnight UTC", () => {
    const practiced = istanbulDay(new Date("2026-12-01T21:30:00Z")); // 00:30 in Istanbul, Dec 2
    const today = istanbulDay(new Date("2026-12-01T22:30:00Z"));
    expect(computeStreak([practiced], today)).toBe(1);
  });
});

import { describe, it, expect } from "vitest";
import { istanbulDay, isOverLimit } from "./limit";

describe("istanbulDay", () => {
  it("uses Europe/Istanbul, not UTC", () => {
    expect(istanbulDay(new Date("2026-12-01T22:30:00Z"))).toBe("2026-12-02");
    expect(istanbulDay(new Date("2026-12-01T20:59:00Z"))).toBe("2026-12-01");
  });
});

describe("isOverLimit", () => {
  it("is over at the limit", () => {
    expect(isOverLimit(200, 200)).toBe(true);
  });
  it("is under below the limit", () => {
    expect(isOverLimit(199, 200)).toBe(false);
  });
});

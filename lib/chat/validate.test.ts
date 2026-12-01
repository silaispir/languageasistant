import { describe, it, expect } from "vitest";
import { validateMessage, MAX_MESSAGE_CHARS } from "./validate";

describe("validateMessage", () => {
  it("rejects blank text", () => {
    expect(validateMessage("   ")).toEqual({ ok: false, error: "empty" });
  });
  it("rejects text over 1000 chars", () => {
    expect(MAX_MESSAGE_CHARS).toBe(1000);
    expect(validateMessage("a".repeat(1001))).toEqual({ ok: false, error: "too_long" });
  });
  it("accepts and trims normal text", () => {
    expect(validateMessage("  hi there ")).toEqual({ ok: true, text: "hi there" });
  });
  it("rejects non-strings", () => {
    expect(validateMessage(42 as unknown as string)).toEqual({ ok: false, error: "empty" });
  });
});

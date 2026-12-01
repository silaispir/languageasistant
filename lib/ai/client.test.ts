import { describe, it, expect } from "vitest";
import { pickProvider } from "./client";

describe("pickProvider", () => {
  it("uses Gemini when a Gemini key is set", () => {
    expect(pickProvider({ GEMINI_API_KEY: "g" })).toBe("gemini");
  });
  it("prefers Gemini over Claude when both are set", () => {
    expect(pickProvider({ GEMINI_API_KEY: "g", ANTHROPIC_API_KEY: "a" })).toBe(
      "gemini",
    );
  });
  it("falls back to Claude when only a Claude key is set", () => {
    expect(pickProvider({ ANTHROPIC_API_KEY: "a" })).toBe("claude");
  });
  it("honours an explicit AI_PROVIDER", () => {
    expect(
      pickProvider({
        AI_PROVIDER: "claude",
        GEMINI_API_KEY: "g",
        ANTHROPIC_API_KEY: "a",
      }),
    ).toBe("claude");
  });
  it("treats blank keys as missing and returns null when nothing is configured", () => {
    expect(
      pickProvider({ GEMINI_API_KEY: "  ", ANTHROPIC_API_KEY: "" }),
    ).toBeNull();
  });
});

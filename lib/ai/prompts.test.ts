import { describe, it, expect } from "vitest";
import type { LlmMessage } from "./llm";
import { buildChatSystemPrompt, trimHistory } from "./prompts";
import { CATEGORIES } from "./schemas";

describe("buildChatSystemPrompt", () => {
  it("includes the level, the Turkish-explanation rule and every category", () => {
    const p = buildChatSystemPrompt("B1");
    expect(p).toContain("B1");
    expect(p).toMatch(/explanation_tr/);
    expect(p).toMatch(/Turkish/);
    for (const c of CATEGORIES) expect(p).toContain(c);
  });

  it("tells Mochi to use simple English when the level is unknown", () => {
    expect(buildChatSystemPrompt(null)).toMatch(
      /level is unknown.*simple English/i,
    );
  });

  it("says Turkish input is not a mistake and gets a gentle English suggestion", () => {
    const p = buildChatSystemPrompt("A2");
    expect(p).toMatch(/writes in Turkish/i);
    expect(p).toMatch(/do not (add|record) .*correction/i);
  });

  it("asks for short, emoji-free replies when they are read aloud", () => {
    const p = buildChatSystemPrompt("A2", undefined, true);
    expect(p).toMatch(/read aloud/i);
    expect(p).toMatch(/no emoji/i);
    expect(buildChatSystemPrompt("A2")).not.toMatch(/read aloud/i);
  });

  it("passes the chosen topic through", () => {
    expect(buildChatSystemPrompt("B2", "travel")).toContain("travel");
  });
});

describe("trimHistory", () => {
  const msg = (i: number): LlmMessage => ({
    role: i % 2 === 0 ? "user" : "assistant",
    content: `m${i}`,
  });

  it("keeps at most the last 20 messages, starting with a user message", () => {
    const history = Array.from({ length: 25 }, (_, i) => msg(i));
    const out = trimHistory(history);
    expect(out.length).toBeLessThanOrEqual(20);
    expect(out[0].role).toBe("user");
    expect(out.at(-1)).toEqual(history.at(-1));
  });

  it("drops a leading assistant message", () => {
    const out = trimHistory([msg(1), msg(2)]);
    expect(out).toEqual([msg(2)]);
  });
});

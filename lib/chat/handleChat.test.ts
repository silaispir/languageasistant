import { describe, it, expect, vi } from "vitest";
import { fakeLlm } from "@/lib/ai/fakeLlm";
import { handleChat } from "./handleChat";
import type { ChatStore } from "./store";

const NOW = new Date("2026-12-02T10:00:00Z");

function fakeStore(overrides: Partial<ChatStore> = {}): ChatStore {
  return {
    getUsage: vi.fn().mockResolvedValue(0),
    bumpUsage: vi.fn().mockResolvedValue(1),
    getLevel: vi.fn().mockResolvedValue("B1"),
    getRecent: vi.fn().mockResolvedValue([]),
    saveTurn: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function fakeAnthropic(response: unknown | Error) {
  const { llm, generateJson } = fakeLlm(response);
  return { client: llm, parse: generateJson };
}

const ok = {
  stop_reason: "end_turn",
  parsed_output: {
    reply: "Cool! What did you watch?",
    corrections: [
      { wrong: "goed", correct: "went", explanation_tr: "go düzensiz", category: "past-simple" },
      { wrong: "a cinema", correct: "the cinema", explanation_tr: "belirli", category: "articles" },
    ],
  },
};

describe("handleChat", () => {
  it("tells Mochi the reply is spoken when spoken is true", async () => {
    const { client, parse } = fakeAnthropic(ok);
    await handleChat({ store: fakeStore(), llm: client, now: NOW, limit: 200 }, { text: "hi", spoken: true });
    expect(parse.mock.calls[0][0].system).toMatch(/read aloud/i);
  });

  it("returns 429 at the daily limit without calling Claude", async () => {
    const store = fakeStore({ getUsage: vi.fn().mockResolvedValue(200) });
    const { client, parse } = fakeAnthropic(ok);
    const res = await handleChat({ store, llm: client, now: NOW, limit: 200 }, { text: "hi" });
    expect(res.status).toBe(429);
    expect(res.json).toEqual({ error: "daily_limit" });
    expect(parse).not.toHaveBeenCalled();
  });

  it("returns 400 for too-long text", async () => {
    const store = fakeStore();
    const { client } = fakeAnthropic(ok);
    const res = await handleChat({ store, llm: client, now: NOW, limit: 200 }, { text: "a".repeat(1001) });
    expect(res.status).toBe(400);
    expect(res.json).toEqual({ error: "too_long" });
  });

  it("returns 502 and saves nothing when Claude fails", async () => {
    const store = fakeStore();
    const { client } = fakeAnthropic(new Error("down"));
    const res = await handleChat({ store, llm: client, now: NOW, limit: 200 }, { text: "hi" });
    expect(res.status).toBe(502);
    expect(res.json).toEqual({ error: "ai_failed" });
    expect(store.saveTurn).not.toHaveBeenCalled();
  });

  it("returns 502 and saves nothing on a refusal", async () => {
    const store = fakeStore();
    const { client } = fakeAnthropic({ stop_reason: "refusal", parsed_output: null });
    const res = await handleChat({ store, llm: client, now: NOW, limit: 200 }, { text: "hi" });
    expect(res.status).toBe(502);
    expect(store.saveTurn).not.toHaveBeenCalled();
  });

  it("saves the turn with corrections and Istanbul day on success", async () => {
    const store = fakeStore({
      getRecent: vi.fn().mockResolvedValue([
        { role: "user", content: "hello" },
        { role: "assistant", content: "Hi!" },
      ]),
    });
    const { client, parse } = fakeAnthropic(ok);
    const res = await handleChat(
      { store, llm: client, now: NOW, limit: 200 },
      { text: " I goed to a cinema ", topic: "movies" },
    );
    expect(res.status).toBe(200);
    expect(res.json).toEqual(ok.parsed_output);

    const sent = parse.mock.calls[0][0];
    expect(sent.messages.at(-1)).toEqual({ role: "user", content: "I goed to a cinema" });
    expect(sent.messages).toHaveLength(3);
    expect(sent.system).toContain("movies");

    expect(store.saveTurn).toHaveBeenCalledWith({
      kind: "chat",
      userText: "I goed to a cinema",
      reply: ok.parsed_output.reply,
      corrections: ok.parsed_output.corrections,
      day: "2026-12-02",
    });
  });
});

import { describe, it, expect, vi } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { handlePlacement, type PlacementStore } from "./handlePlacement";
import type { ChatStore } from "@/lib/chat/store";
import type { Mcq } from "@/lib/ai/placement";

const NOW = new Date("2026-12-02T10:00:00Z");
const q = (i: number): Mcq => ({ prompt: `Q${i} ___`, options: ["a", "b", "c", "d"], answerIndex: 2, category: "articles" });
const QUESTIONS = Array.from({ length: 7 }, (_, i) => q(i));

function stores(over: { chat?: Partial<ChatStore>; placement?: Partial<PlacementStore> } = {}) {
  const chatStore: ChatStore = {
    getUsage: vi.fn().mockResolvedValue(0),
    bumpUsage: vi.fn().mockResolvedValue(1),
    getLevel: vi.fn().mockResolvedValue(null),
    getRecent: vi.fn().mockResolvedValue([]),
    saveTurn: vi.fn().mockResolvedValue(undefined),
    ...over.chat,
  };
  const placementStore: PlacementStore = {
    createTest: vi.fn().mockResolvedValue("t1"),
    getTest: vi.fn().mockResolvedValue({ questions: QUESTIONS, createdAt: "2026-12-02T09:00:00Z" }),
    completeTest: vi.fn().mockResolvedValue(undefined),
    setLevel: vi.fn().mockResolvedValue(undefined),
    ...over.placement,
  };
  return { chatStore, placementStore };
}

function anthropic(...responses: unknown[]) {
  const parse = vi.fn();
  responses.forEach((r) => parse.mockResolvedValueOnce(r));
  return { client: { messages: { parse } } as unknown as Anthropic, parse };
}

describe("handlePlacement", () => {
  it("start creates a test and hides the answers from the browser", async () => {
    const s = stores();
    const { client } = anthropic({ stop_reason: "end_turn", parsed_output: { questions: QUESTIONS } });
    const res = await handlePlacement({ ...s, anthropic: client, now: NOW, limit: 200 }, { action: "start" });
    expect(res.status).toBe(200);
    const json = res.json as { testId: string; questions: Record<string, unknown>[] };
    expect(json.testId).toBe("t1");
    expect(json.questions).toHaveLength(7);
    for (const question of json.questions) expect(question).not.toHaveProperty("answerIndex");
    expect(s.placementStore.createTest).toHaveBeenCalledWith(QUESTIONS);
  });

  it("start returns 429 at the daily limit without calling Claude", async () => {
    const s = stores({ chat: { getUsage: vi.fn().mockResolvedValue(200) } });
    const { client, parse } = anthropic();
    const res = await handlePlacement({ ...s, anthropic: client, now: NOW, limit: 200 }, { action: "start" });
    expect(res).toEqual({ status: 429, json: { error: "daily_limit" } });
    expect(parse).not.toHaveBeenCalled();
  });

  it("start charges the generation cost to today's usage", async () => {
    const s = stores();
    const { client } = anthropic({ stop_reason: "end_turn", parsed_output: { questions: QUESTIONS } });
    await handlePlacement({ ...s, anthropic: client, now: NOW, limit: 200 }, { action: "start" });
    expect(s.chatStore.bumpUsage).toHaveBeenCalledWith("2026-12-02", 3);
  });

  it("finish charges one unit", async () => {
    const s = stores();
    const { client } = anthropic({ stop_reason: "end_turn", parsed_output: { level: "B1", summary_tr: "x" } });
    await handlePlacement(
      { ...s, anthropic: client, now: NOW, limit: 200 },
      { action: "finish", testId: "t1", answers: [] },
    );
    expect(s.chatStore.bumpUsage).toHaveBeenCalledWith("2026-12-02", 1);
  });

  it("chat saves the turn as placement and counts toward the daily limit", async () => {
    const s = stores();
    const { client } = anthropic({
      stop_reason: "end_turn",
      parsed_output: { reply: "Nice!", corrections: [] },
    });
    const res = await handlePlacement(
      { ...s, anthropic: client, now: NOW, limit: 200 },
      { action: "chat", testId: "t1", text: "I like cats" },
    );
    expect(res.status).toBe(200);
    expect(s.chatStore.getRecent).toHaveBeenCalledWith("placement", 19, "2026-12-02T09:00:00Z");
    expect(s.chatStore.saveTurn).toHaveBeenCalledWith(expect.objectContaining({ kind: "placement", day: "2026-12-02" }));
  });

  it("chat returns 429 at the limit", async () => {
    const s = stores({ chat: { getUsage: vi.fn().mockResolvedValue(200) } });
    const { client, parse } = anthropic();
    const res = await handlePlacement(
      { ...s, anthropic: client, now: NOW, limit: 200 },
      { action: "chat", testId: "t1", text: "hi" },
    );
    expect(res.status).toBe(429);
    expect(parse).not.toHaveBeenCalled();
  });

  it("finish scores answers, saves the level and returns the summary", async () => {
    const s = stores();
    const { client } = anthropic({
      stop_reason: "end_turn",
      parsed_output: { level: "B2", summary_tr: "Harika gidiyorsun." },
    });
    const answers = [2, 2, 0, 2, null, 1, 2];
    const res = await handlePlacement(
      { ...s, anthropic: client, now: NOW, limit: 200 },
      { action: "finish", testId: "t1", answers },
    );
    expect(res).toEqual({ status: 200, json: { level: "B2", summary_tr: "Harika gidiyorsun." } });
    expect(s.placementStore.completeTest).toHaveBeenCalledWith("t1", answers, 4);
    expect(s.placementStore.setLevel).toHaveBeenCalledWith("B2", NOW);
  });

  it("finish returns 404 for an unknown test", async () => {
    const s = stores({ placement: { getTest: vi.fn().mockResolvedValue(null) } });
    const { client } = anthropic();
    const res = await handlePlacement(
      { ...s, anthropic: client, now: NOW, limit: 200 },
      { action: "finish", testId: "nope", answers: [] },
    );
    expect(res.status).toBe(404);
  });

  it("returns 502 when Claude fails during start", async () => {
    const s = stores();
    const { client } = anthropic({ stop_reason: "refusal", parsed_output: null });
    const res = await handlePlacement({ ...s, anthropic: client, now: NOW, limit: 200 }, { action: "start" });
    expect(res.status).toBe(502);
    expect(s.placementStore.createTest).not.toHaveBeenCalled();
  });
});

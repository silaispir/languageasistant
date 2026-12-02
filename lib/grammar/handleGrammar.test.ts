import { describe, it, expect, vi } from "vitest";
import { fakeLlm } from "@/lib/ai/fakeLlm";
import { handleGrammar, type GrammarStore } from "./handleGrammar";
import type { GrammarQuestion } from "@/lib/ai/grammar";

const NOW = new Date("2026-12-02T10:00:00Z");

const QUESTIONS: GrammarQuestion[] = [
  { type: "mcq", prompt: "I saw ___ cat.", options: ["a", "an", "the", "-"], answerIndex: 0, category: "articles", explanation_tr: "ünsüz → a" },
  { type: "gap", sentence: "Yesterday I ___ home.", answer: "went", category: "past-simple", explanation_tr: "go → went" },
  { type: "gap", sentence: "She ___ here since May.", answer: "has been", category: "present-perfect", explanation_tr: "since → present perfect" },
  { type: "gap", sentence: "They ___ tired.", answer: "are", category: "subject-verb-agreement", explanation_tr: "they → are" },
  { type: "mcq", prompt: "q5 ___", options: ["a", "b", "c", "d"], answerIndex: 1, category: "articles", explanation_tr: "x" },
  { type: "mcq", prompt: "q6 ___", options: ["a", "b", "c", "d"], answerIndex: 1, category: "articles", explanation_tr: "x" },
  { type: "mcq", prompt: "q7 ___", options: ["a", "b", "c", "d"], answerIndex: 1, category: "articles", explanation_tr: "x" },
  { type: "mcq", prompt: "q8 ___", options: ["a", "b", "c", "d"], answerIndex: 1, category: "articles", explanation_tr: "x" },
];

function store(over: Partial<GrammarStore> = {}): GrammarStore {
  return {
    getUsage: vi.fn().mockResolvedValue(0),
    bumpUsage: vi.fn().mockResolvedValue(1),
    getLevel: vi.fn().mockResolvedValue("B1"),
    getRecentMistakes: vi.fn().mockResolvedValue([
      { category: "articles", created_at: "2026-12-01T10:00:00Z", wrong: "a apple", correct: "an apple" },
      { category: "articles", created_at: "2026-12-01T11:00:00Z", wrong: "the my car", correct: "my car" },
      { category: "past-simple", created_at: "2026-12-01T12:00:00Z", wrong: "goed", correct: "went" },
    ]),
    createTest: vi.fn().mockResolvedValue("g1"),
    getTest: vi.fn().mockResolvedValue({ questions: QUESTIONS }),
    completeTest: vi.fn().mockResolvedValue(undefined),
    ...over,
  };
}

function anthropic(...responses: unknown[]) {
  const { llm, generateJson } = fakeLlm(...responses);
  return { client: llm, parse: generateJson };
}

const rawOf = (q: GrammarQuestion) =>
  q.type === "mcq"
    ? { ...q, sentence: "", answer: "" }
    : { ...q, prompt: "", options: [], answerIndex: 0 };

describe("handleGrammar create", () => {
  it("builds the test from top categories and hides answers", async () => {
    const s = store();
    const { client, parse } = anthropic({
      stop_reason: "end_turn",
      parsed_output: { questions: QUESTIONS.map(rawOf) },
    });
    const res = await handleGrammar({ store: s, llm: client, now: NOW, limit: 200 }, { action: "create" });
    expect(res.status).toBe(200);
    const json = res.json as { testId: string; categories: string[]; questions: Record<string, unknown>[] };
    expect(json.testId).toBe("g1");
    expect(json.categories).toEqual(["articles", "past-simple"]);
    for (const q of json.questions) {
      expect(q).not.toHaveProperty("answerIndex");
      expect(q).not.toHaveProperty("answer");
      expect(q).not.toHaveProperty("explanation_tr");
    }
    expect(parse.mock.calls[0][0].messages[0].content).toContain("goed");
  });

  it("returns 429 at the daily limit without calling Claude", async () => {
    const s = store({ getUsage: vi.fn().mockResolvedValue(200) });
    const { client, parse } = anthropic();
    const res = await handleGrammar({ store: s, llm: client, now: NOW, limit: 200 }, { action: "create" });
    expect(res).toEqual({ status: 429, json: { error: "daily_limit" } });
    expect(parse).not.toHaveBeenCalled();
  });

  it("charges the generation cost on create", async () => {
    const s = store();
    const { client } = anthropic({ stop_reason: "end_turn", parsed_output: { questions: QUESTIONS.map(rawOf) } });
    await handleGrammar({ store: s, llm: client, now: NOW, limit: 200 }, { action: "create" });
    expect(s.bumpUsage).toHaveBeenCalledWith("2026-12-02", 3);
  });

  it("writes a general A2 test when there is no level yet", async () => {
    const s = store({ getLevel: vi.fn().mockResolvedValue(null) });
    const { client, parse } = anthropic({ stop_reason: "end_turn", parsed_output: { questions: QUESTIONS.map(rawOf) } });
    const res = await handleGrammar({ store: s, llm: client, now: NOW, limit: 200 }, { action: "create" });
    expect(res.status).toBe(200);
    expect(parse.mock.calls[0][0].messages[0].content).toContain("Learner level: A2");
  });
});

describe("handleGrammar submit", () => {
  it("grades locally where possible and asks Claude only for unclear gaps", async () => {
    const s = store();
    const { client, parse } = anthropic({ stop_reason: "end_turn", parsed_output: { verdicts: [true] } });
    const answers = [0, "WENT.", "has stayed", "", 1, 1, 1, 0];
    const res = await handleGrammar({ store: s, llm: client, now: NOW, limit: 200 }, { action: "submit", testId: "g1", answers });

    expect(parse).toHaveBeenCalledTimes(1);
    expect(parse.mock.calls[0][0].messages[0].content).toContain("has stayed");

    const json = res.json as { score: number; suggestRetest: boolean; results: { correct: boolean; expected: string }[] };
    expect(json.results.map((r) => r.correct)).toEqual([true, true, true, false, true, true, true, false]);
    expect(json.score).toBe(6);
    expect(json.suggestRetest).toBe(false);
    expect(json.results[0].expected).toBe("a");
    expect(json.results[2].expected).toBe("has been");
    expect(s.completeTest).toHaveBeenCalledWith("g1", answers, 6);
    expect(s.bumpUsage).toHaveBeenCalledWith("2026-12-02", 1);
  });

  it("suggests a retest at 7/8", async () => {
    const s = store();
    const { client } = anthropic();
    const answers = [0, "went", "has been", "are", 1, 1, 1, 0];
    const res = await handleGrammar({ store: s, llm: client, now: NOW, limit: 200 }, { action: "submit", testId: "g1", answers });
    expect(res.json).toMatchObject({ score: 7, suggestRetest: true });
    expect(s.bumpUsage).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown test", async () => {
    const s = store({ getTest: vi.fn().mockResolvedValue(null) });
    const { client } = anthropic();
    const res = await handleGrammar({ store: s, llm: client, now: NOW, limit: 200 }, { action: "submit", testId: "x", answers: [] });
    expect(res.status).toBe(404);
  });

  it("returns 502 when the AI judge fails, without saving", async () => {
    const s = store();
    const { client } = anthropic({ stop_reason: "refusal", parsed_output: null });
    const answers = [0, "goed", "", "", 1, 1, 1, 1];
    const res = await handleGrammar({ store: s, llm: client, now: NOW, limit: 200 }, { action: "submit", testId: "g1", answers });
    expect(res.status).toBe(502);
    expect(s.completeTest).not.toHaveBeenCalled();
  });
});

describe("handleGrammar check", () => {
  const deps = (s: GrammarStore, client: ReturnType<typeof anthropic>["client"]) => ({ store: s, llm: client, now: NOW, limit: 200 });

  it("grades one multiple-choice answer right away, without Claude", async () => {
    const { client, parse } = anthropic();
    const right = await handleGrammar(deps(store(), client), { action: "check", testId: "g1", index: 0, answer: 0 });
    expect(right).toEqual({ status: 200, json: { correct: true, expected: "a", explanation_tr: "ünsüz → a" } });
    const wrong = await handleGrammar(deps(store(), client), { action: "check", testId: "g1", index: 4, answer: 0 });
    expect(wrong.json).toMatchObject({ correct: false, expected: "b" });
    expect(parse).not.toHaveBeenCalled();
  });

  it("asks Claude only for an unclear gap answer and charges for it", async () => {
    const s = store();
    const { client, parse } = anthropic({ stop_reason: "end_turn", parsed_output: { verdicts: [true] } });
    const res = await handleGrammar(deps(s, client), { action: "check", testId: "g1", index: 2, answer: "has stayed" });
    expect(res.json).toMatchObject({ correct: true, expected: "has been" });
    expect(parse).toHaveBeenCalledTimes(1);
    expect(s.bumpUsage).toHaveBeenCalledWith("2026-12-02", 1);
  });

  it("rejects a bad index", async () => {
    const { client } = anthropic();
    const res = await handleGrammar(deps(store(), client), { action: "check", testId: "g1", index: 99, answer: 0 });
    expect(res.status).toBe(400);
  });
});

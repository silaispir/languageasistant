import { describe, it, expect } from "vitest";
import { fakeLlm } from "./fakeLlm";
import { generateGrammarTest, judgeGaps } from "./grammar";

function fakeClient(response: unknown) {
  const { llm, generateJson } = fakeLlm(response);
  return { client: llm, parse: generateJson };
}

const mcq = (i: number) => ({
  type: "mcq" as const,
  prompt: `p${i} ___`,
  options: ["a", "b", "c", "d"],
  answerIndex: 0,
  category: "articles",
  explanation_tr: "x",
  sentence: "",
  answer: "",
});
const gap = (i: number) => ({
  type: "gap" as const,
  prompt: "",
  options: [],
  answerIndex: 0,
  sentence: `I ___ home ${i}.`,
  answer: "went",
  category: "past-simple",
  explanation_tr: "y",
});

describe("generateGrammarTest", () => {
  const args = {
    level: "B1" as const,
    categories: ["articles"],
    examples: [{ wrong: "goed", correct: "went" }],
  };

  it("returns 8 questions with at least 3 gaps", async () => {
    const questions = [
      mcq(1),
      mcq(2),
      mcq(3),
      mcq(4),
      mcq(5),
      gap(1),
      gap(2),
      gap(3),
    ];
    const { client, parse } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { questions },
    });
    const out = await generateGrammarTest(client, args);
    expect(out).toHaveLength(8);
    expect(out.filter((q) => q.type === "gap")).toHaveLength(3);
    expect(out[0]).toEqual({
      type: "mcq",
      prompt: "p1 ___",
      options: ["a", "b", "c", "d"],
      answerIndex: 0,
      category: "articles",
      explanation_tr: "x",
    });
    expect(out[5]).toEqual({
      type: "gap",
      sentence: "I ___ home 1.",
      answer: "went",
      category: "past-simple",
      explanation_tr: "y",
    });
    expect(parse.mock.calls[0][0].messages[0].content).toContain("goed");
  });

  it("rejects 7 questions", async () => {
    const questions = [mcq(1), mcq(2), mcq(3), mcq(4), gap(1), gap(2), gap(3)];
    const { client } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { questions },
    });
    await expect(generateGrammarTest(client, args)).rejects.toMatchObject({
      name: "AiError",
      kind: "parse",
    });
  });

  it("rejects fewer than 3 gaps", async () => {
    const questions = [
      mcq(1),
      mcq(2),
      mcq(3),
      mcq(4),
      mcq(5),
      mcq(6),
      gap(1),
      gap(2),
    ];
    const { client } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { questions },
    });
    await expect(generateGrammarTest(client, args)).rejects.toMatchObject({
      kind: "parse",
    });
  });

  it("asks for general topics when there are no categories", async () => {
    const questions = [
      mcq(1),
      mcq(2),
      mcq(3),
      mcq(4),
      mcq(5),
      gap(1),
      gap(2),
      gap(3),
    ];
    const { client, parse } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { questions },
    });
    await generateGrammarTest(client, {
      level: "A2",
      categories: [],
      examples: [],
    });
    expect(parse.mock.calls[0][0].messages[0].content).toMatch(/general/i);
  });
});

describe("judgeGaps", () => {
  it("returns one verdict per item", async () => {
    const { client } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { verdicts: [true, false] },
    });
    const out = await judgeGaps(client, [
      { sentence: "I ___ there.", expected: "went", given: "travelled" },
      { sentence: "She ___ happy.", expected: "is", given: "are" },
    ]);
    expect(out).toEqual([true, false]);
  });

  it("rejects a verdict count mismatch", async () => {
    const { client } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { verdicts: [true] },
    });
    await expect(
      judgeGaps(client, [
        { sentence: "a", expected: "b", given: "c" },
        { sentence: "d", expected: "e", given: "f" },
      ]),
    ).rejects.toMatchObject({ kind: "parse" });
  });

  it("does not call Claude for an empty list", async () => {
    const { client, parse } = fakeClient({});
    await expect(judgeGaps(client, [])).resolves.toEqual([]);
    expect(parse).not.toHaveBeenCalled();
  });
});

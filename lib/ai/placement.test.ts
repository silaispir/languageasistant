import { describe, it, expect } from "vitest";
import { fakeLlm } from "./fakeLlm";
import {
  evaluatePlacement,
  generatePlacementQuestions,
  type Mcq,
} from "./placement";

function fakeClient(response: unknown) {
  const { llm, generateJson } = fakeLlm(response);
  return { client: llm, parse: generateJson };
}

const q = (i: number): Mcq => ({
  prompt: `Q${i}`,
  options: ["a", "b", "c", "d"],
  answerIndex: 1,
  category: "articles",
});

describe("evaluatePlacement", () => {
  it("returns the level and Turkish summary", async () => {
    const { client, parse } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { level: "B1", summary_tr: "Günlük konularda rahatsın." },
    });
    const out = await evaluatePlacement(client, {
      transcript: [{ role: "user", content: "I like music" }],
      mcq: [{ question: q(0), chosen: 1 }],
    });
    expect(out).toEqual({
      level: "B1",
      summary_tr: "Günlük konularda rahatsın.",
    });
    expect(parse.mock.calls[0][0].effort).toBe("medium");
  });

  it("rejects an invalid level as a parse error", async () => {
    const { client } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { level: "Z9", summary_tr: "x" },
    });
    await expect(
      evaluatePlacement(client, { transcript: [], mcq: [] }),
    ).rejects.toMatchObject({ name: "AiError", kind: "parse" });
  });
});

describe("generatePlacementQuestions", () => {
  it("returns 7 questions", async () => {
    const questions = Array.from({ length: 7 }, (_, i) => q(i));
    const { client } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { questions },
    });
    await expect(generatePlacementQuestions(client)).resolves.toHaveLength(7);
  });

  it("rejects a wrong number of questions", async () => {
    const { client } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { questions: [q(0), q(1)] },
    });
    await expect(generatePlacementQuestions(client)).rejects.toMatchObject({
      kind: "parse",
    });
  });
});

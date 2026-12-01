import { describe, it, expect } from "vitest";
import { fakeLlm } from "./fakeLlm";
import type { LlmMessage } from "./llm";
import { chatTurn } from "./chat";
import { AiError } from "./errors";

function fakeClient(response: unknown) {
  const { llm, generateJson } = fakeLlm(response);
  return { client: llm, parse: generateJson };
}

const c = (n: number) => ({
  wrong: `w${n}`,
  correct: `c${n}`,
  explanation_tr: `a${n}`,
  category: "past-simple",
});

const history: LlmMessage[] = [{ role: "user", content: "I goed home" }];

describe("chatTurn", () => {
  it("returns at most 2 corrections", async () => {
    const { client } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { reply: "Nice!", corrections: [c(1), c(2), c(3)] },
    });
    const out = await chatTurn(client, { history, level: "B1" });
    expect(out.reply).toBe("Nice!");
    expect(out.corrections).toEqual([c(1), c(2)]);
  });

  it("asks for low effort", async () => {
    const { client, parse } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { reply: "Hi", corrections: [] },
    });
    await chatTurn(client, { history, level: null });
    const args = parse.mock.calls[0][0];
    expect(args.effort).toBe("low");
    expect(args.maxTokens).toBe(2000);
  });

  it("throws a refusal AiError on stop_reason refusal", async () => {
    const { client } = fakeClient({
      stop_reason: "refusal",
      parsed_output: null,
    });
    await expect(
      chatTurn(client, { history, level: "B1" }),
    ).rejects.toMatchObject({
      name: "AiError",
      kind: "refusal",
    });
  });

  it("throws a parse AiError when parsed_output is null", async () => {
    const { client } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: null,
    });
    await expect(
      chatTurn(client, { history, level: "B1" }),
    ).rejects.toMatchObject({ kind: "parse" });
  });

  it("wraps API failures as api AiError", async () => {
    const { client } = fakeClient(new Error("boom"));
    const err = await chatTurn(client, { history, level: "B1" }).catch(
      (e) => e,
    );
    expect(err).toBeInstanceOf(AiError);
    expect(err.kind).toBe("api");
  });
});

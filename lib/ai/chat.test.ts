import { describe, it, expect, vi } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { chatTurn } from "./chat";
import { AiError } from "./errors";

function fakeClient(response: unknown) {
  const parse = vi.fn().mockResolvedValue(response);
  return { client: { messages: { parse } } as unknown as Anthropic, parse };
}

const c = (n: number) => ({
  wrong: `w${n}`,
  correct: `c${n}`,
  explanation_tr: `a${n}`,
  category: "past-simple",
});

const history: Anthropic.MessageParam[] = [{ role: "user", content: "I goed home" }];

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

  it("uses the Haiku model with low effort", async () => {
    const { client, parse } = fakeClient({
      stop_reason: "end_turn",
      parsed_output: { reply: "Hi", corrections: [] },
    });
    await chatTurn(client, { history, level: null });
    const args = parse.mock.calls[0][0];
    expect(args.model).toBe("claude-haiku-5-5");
    expect(args.output_config.effort).toBe("low");
  });

  it("throws a refusal AiError on stop_reason refusal", async () => {
    const { client } = fakeClient({ stop_reason: "refusal", parsed_output: null });
    await expect(chatTurn(client, { history, level: "B1" })).rejects.toMatchObject({
      name: "AiError",
      kind: "refusal",
    });
  });

  it("throws a parse AiError when parsed_output is null", async () => {
    const { client } = fakeClient({ stop_reason: "end_turn", parsed_output: null });
    await expect(chatTurn(client, { history, level: "B1" })).rejects.toMatchObject({ kind: "parse" });
  });

  it("wraps API failures as api AiError", async () => {
    const parse = vi.fn().mockRejectedValue(new Error("boom"));
    const client = { messages: { parse } } as unknown as Anthropic;
    const err = await chatTurn(client, { history, level: "B1" }).catch((e) => e);
    expect(err).toBeInstanceOf(AiError);
    expect(err.kind).toBe("api");
  });
});

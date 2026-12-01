import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { createClaudeClient } from "./claude";

const Schema = z.object({ reply: z.string() });

function fakeAnthropic(response: unknown | Error) {
  const parse =
    response instanceof Error
      ? vi.fn().mockRejectedValue(response)
      : vi.fn().mockResolvedValue(response);
  return { client: { messages: { parse } } as unknown as Anthropic, parse };
}

const req = {
  system: "sys",
  messages: [{ role: "user" as const, content: "hi" }],
  schema: Schema,
  maxTokens: 800,
  effort: "low" as const,
};

describe("Claude LlmClient", () => {
  it("calls messages.parse with model, system, messages, effort and returns parsed output", async () => {
    const { client, parse } = fakeAnthropic({
      stop_reason: "end_turn",
      parsed_output: { reply: "ok" },
    });
    await expect(createClaudeClient(client).generateJson(req)).resolves.toEqual(
      { reply: "ok" },
    );
    const args = parse.mock.calls[0][0];
    expect(args.model).toBe("claude-haiku-5-5");
    expect(args.system).toBe("sys");
    expect(args.messages).toEqual([{ role: "user", content: "hi" }]);
    expect(args.max_tokens).toBe(800);
    expect(args.output_config.effort).toBe("low");
  });

  it("maps refusal, missing output and API failure to AiError kinds", async () => {
    const refusal = fakeAnthropic({
      stop_reason: "refusal",
      parsed_output: null,
    });
    await expect(
      createClaudeClient(refusal.client).generateJson(req),
    ).rejects.toMatchObject({ kind: "refusal" });
    const empty = fakeAnthropic({
      stop_reason: "end_turn",
      parsed_output: null,
    });
    await expect(
      createClaudeClient(empty.client).generateJson(req),
    ).rejects.toMatchObject({ kind: "parse" });
    const down = fakeAnthropic(new Error("boom"));
    await expect(
      createClaudeClient(down.client).generateJson(req),
    ).rejects.toMatchObject({ kind: "api" });
  });
});

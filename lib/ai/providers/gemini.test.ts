import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import type { GoogleGenAI } from "@google/genai";
import { createGeminiClient } from "./gemini";

const Schema = z.object({ reply: z.string(), n: z.number() });

function fakeGenAI(response: unknown | Error) {
  const generateContent =
    response instanceof Error
      ? vi.fn().mockRejectedValue(response)
      : vi.fn().mockResolvedValue(response);
  return {
    genai: { models: { generateContent } } as unknown as GoogleGenAI,
    generateContent,
  };
}

const req = {
  system: "You are Mochi.",
  messages: [
    { role: "user" as const, content: "hi" },
    { role: "assistant" as const, content: "Hello!" },
    { role: "user" as const, content: "I goed home" },
  ],
  schema: Schema,
  maxTokens: 500,
};

describe("Gemini LlmClient", () => {
  it("sends system, mapped roles and a JSON schema, and parses the reply", async () => {
    const { genai, generateContent } = fakeGenAI({
      text: '{"reply":"Nice!","n":2}',
      candidates: [{ finishReason: "STOP" }],
    });
    const out = await createGeminiClient(genai, "gemini-test").generateJson(
      req,
    );
    expect(out).toEqual({ reply: "Nice!", n: 2 });

    const args = generateContent.mock.calls[0][0];
    expect(args.model).toBe("gemini-test");
    expect(args.contents).toEqual([
      { role: "user", parts: [{ text: "hi" }] },
      { role: "model", parts: [{ text: "Hello!" }] },
      { role: "user", parts: [{ text: "I goed home" }] },
    ]);
    expect(args.config.systemInstruction).toBe("You are Mochi.");
    expect(args.config.responseMimeType).toBe("application/json");
    expect(args.config.responseJsonSchema).toMatchObject({
      type: "object",
      required: ["reply", "n"],
    });
    expect(args.config.maxOutputTokens).toBe(500);
  });

  it("maps a safety stop to a refusal", async () => {
    const { genai } = fakeGenAI({
      text: undefined,
      candidates: [{ finishReason: "SAFETY" }],
    });
    await expect(
      createGeminiClient(genai, "m").generateJson(req),
    ).rejects.toMatchObject({
      name: "AiError",
      kind: "refusal",
    });
  });

  it("maps a blocked prompt to a refusal", async () => {
    const { genai } = fakeGenAI({
      text: undefined,
      candidates: [],
      promptFeedback: { blockReason: "SAFETY" },
    });
    await expect(
      createGeminiClient(genai, "m").generateJson(req),
    ).rejects.toMatchObject({ kind: "refusal" });
  });

  it("maps invalid JSON or schema mismatch to a parse error", async () => {
    const bad = fakeGenAI({
      text: "not json",
      candidates: [{ finishReason: "STOP" }],
    });
    await expect(
      createGeminiClient(bad.genai, "m").generateJson(req),
    ).rejects.toMatchObject({ kind: "parse" });
    const wrong = fakeGenAI({
      text: '{"reply":1}',
      candidates: [{ finishReason: "STOP" }],
    });
    await expect(
      createGeminiClient(wrong.genai, "m").generateJson(req),
    ).rejects.toMatchObject({ kind: "parse" });
  });

  it("maps network/API failures (incl. quota errors) to an api error", async () => {
    const { genai } = fakeGenAI(new Error("429 RESOURCE_EXHAUSTED"));
    await expect(
      createGeminiClient(genai, "m").generateJson(req),
    ).rejects.toMatchObject({ kind: "api" });
  });
});

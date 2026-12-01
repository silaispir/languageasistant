import type { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { AiError } from "../errors";
import type { LlmClient } from "../llm";

/** Free-tier friendly default; override with GEMINI_MODEL. */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

const REFUSAL_REASONS = new Set([
  "SAFETY",
  "PROHIBITED_CONTENT",
  "BLOCKLIST",
  "SPII",
  "RECITATION",
]);

export function createGeminiClient(
  genai: GoogleGenAI,
  model: string,
): LlmClient {
  return {
    async generateJson({ system, messages, schema, maxTokens }) {
      let res;
      try {
        res = await genai.models.generateContent({
          model,
          contents: messages.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
          config: {
            systemInstruction: system,
            responseMimeType: "application/json",
            responseJsonSchema: z.toJSONSchema(schema),
            maxOutputTokens: maxTokens,
          },
        });
      } catch (e) {
        throw new AiError("api", "Gemini request failed", { cause: e });
      }

      const finish = res.candidates?.[0]?.finishReason as string | undefined;
      if (
        res.promptFeedback?.blockReason ||
        (finish && REFUSAL_REASONS.has(finish))
      ) {
        throw new AiError(
          "refusal",
          `Gemini declined the request (${res.promptFeedback?.blockReason ?? finish})`,
        );
      }

      let json: unknown;
      try {
        json = JSON.parse(res.text ?? "");
      } catch {
        throw new AiError(
          "parse",
          `Gemini returned non-JSON output (finish: ${finish ?? "?"})`,
        );
      }
      const parsed = schema.safeParse(json);
      if (!parsed.success)
        throw new AiError("parse", "Gemini output did not match the schema");
      return parsed.data;
    },
  };
}

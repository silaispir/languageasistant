import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import { AiError } from "./errors";
import type { LlmClient } from "./llm";
import { createClaudeClient } from "./providers/claude";
import { createGeminiClient, DEFAULT_GEMINI_MODEL } from "./providers/gemini";

export type Provider = "gemini" | "claude";

type Env = Record<string, string | undefined>;

const has = (v: string | undefined) => Boolean(v && v.trim());

/** Gemini (free tier) when its key is set, otherwise Claude; AI_PROVIDER forces one. */
export function pickProvider(env: Env): Provider | null {
  const forced = env.AI_PROVIDER?.trim().toLowerCase();
  if (forced === "gemini" || forced === "claude") return forced;
  if (has(env.GEMINI_API_KEY)) return "gemini";
  if (has(env.ANTHROPIC_API_KEY)) return "claude";
  return null;
}

let instance: LlmClient | null = null;

/** Server-only singleton for the configured AI provider. */
export function getLlm(): LlmClient {
  if (instance) return instance;
  const env = process.env;
  switch (pickProvider(env)) {
    case "gemini":
      instance = createGeminiClient(
        new GoogleGenAI({ apiKey: env.GEMINI_API_KEY!.trim() }),
        env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
      );
      break;
    case "claude":
      instance = createClaudeClient(new Anthropic());
      break;
    default:
      // No key yet: every AI call fails cleanly (502 + retry in the UI) instead of crashing.
      return {
        generateJson<T>(): Promise<T> {
          return Promise.reject(
            new AiError(
              "api",
              "No AI provider configured (set GEMINI_API_KEY)",
            ),
          );
        },
      };
  }
  return instance;
}

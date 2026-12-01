import type { z } from "zod";

/** Plain chat message, independent of any provider SDK. */
export type LlmMessage = { role: "user" | "assistant"; content: string };

export type JsonRequest<T> = {
  system: string;
  messages: LlmMessage[];
  /** The reply must be JSON matching this schema. */
  schema: z.ZodType<T>;
  maxTokens: number;
  /** Reasoning depth hint; providers that don't support it ignore it. */
  effort?: "low" | "medium";
};

/**
 * The one thing the app needs from an AI model: a structured JSON reply.
 * Implementations throw AiError ("api" | "refusal" | "parse") on failure.
 */
export interface LlmClient {
  generateJson<T>(req: JsonRequest<T>): Promise<T>;
}

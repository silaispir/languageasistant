// Test helper (not used by the app): an LlmClient that replays canned results.
import { vi } from "vitest";
import { AiError } from "./errors";
import type { LlmClient } from "./llm";

/**
 * Each result is consumed by one generateJson call, in order:
 * - { parsed_output: X } → resolves X
 * - { stop_reason: "refusal" } → AiError("refusal")
 * - { parsed_output: null } → AiError("parse")
 * - an Error → AiError("api")
 */
export function fakeLlm(...results: unknown[]) {
  const generateJson = vi.fn();
  for (const r of results) {
    if (r instanceof Error) {
      generateJson.mockRejectedValueOnce(new AiError("api", r.message));
      continue;
    }
    const { stop_reason, parsed_output } = r as {
      stop_reason?: string;
      parsed_output?: unknown;
    };
    if (stop_reason === "refusal")
      generateJson.mockRejectedValueOnce(new AiError("refusal", "refused"));
    else if (parsed_output == null)
      generateJson.mockRejectedValueOnce(new AiError("parse", "no output"));
    else generateJson.mockResolvedValueOnce(parsed_output);
  }
  return { llm: { generateJson } as unknown as LlmClient, generateJson };
}

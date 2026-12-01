import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { runParsed } from "../errors";
import type { LlmClient } from "../llm";

/** Approved in the design: Haiku keeps cost low and replies fast. */
export const CLAUDE_MODEL = "claude-haiku-5-5";

export function createClaudeClient(client: Anthropic): LlmClient {
  return {
    generateJson({ system, messages, schema, maxTokens, effort = "low" }) {
      return runParsed(() =>
        client.messages.parse({
          model: CLAUDE_MODEL,
          max_tokens: maxTokens,
          system,
          messages,
          output_config: { format: zodOutputFormat(schema), effort },
        }),
      );
    },
  };
}

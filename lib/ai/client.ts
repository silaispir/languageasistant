import Anthropic from "@anthropic-ai/sdk";

/** Approved in the design: Haiku keeps cost low and replies fast. */
export const MODEL = "claude-haiku-5-5";

let instance: Anthropic | null = null;

/** Server-only singleton. Reads ANTHROPIC_API_KEY from the environment. */
export function getAnthropic(): Anthropic {
  instance ??= new Anthropic();
  return instance;
}

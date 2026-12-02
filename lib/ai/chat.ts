import type { LlmClient, LlmMessage } from "./llm";
import { buildChatSystemPrompt, MAX_CORRECTIONS, trimHistory } from "./prompts";
import { ChatTurnSchema, type ChatTurn, type Level } from "./schemas";

export async function chatTurn(
  llm: LlmClient,
  args: { history: LlmMessage[]; level: Level | null; topic?: string; spoken?: boolean },
): Promise<ChatTurn> {
  const out = await llm.generateJson({
    system: buildChatSystemPrompt(args.level, args.topic, args.spoken),
    messages: trimHistory(args.history),
    schema: ChatTurnSchema,
    maxTokens: 2000,
    effort: "low",
  });
  return {
    reply: out.reply,
    corrections: out.corrections.slice(0, MAX_CORRECTIONS),
  };
}

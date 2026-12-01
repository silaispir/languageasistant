import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MODEL } from "./client";
import { runParsed } from "./errors";
import { buildChatSystemPrompt, MAX_CORRECTIONS, trimHistory } from "./prompts";
import { ChatTurnSchema, type ChatTurn, type Level } from "./schemas";

export async function chatTurn(
  client: Anthropic,
  args: { history: Anthropic.MessageParam[]; level: Level | null; topic?: string },
): Promise<ChatTurn> {
  const out = await runParsed(() =>
    client.messages.parse({
      model: MODEL,
      max_tokens: 2000,
      system: buildChatSystemPrompt(args.level, args.topic),
      messages: trimHistory(args.history),
      output_config: { format: zodOutputFormat(ChatTurnSchema), effort: "low" },
    }),
  );
  return { reply: out.reply, corrections: out.corrections.slice(0, MAX_CORRECTIONS) };
}

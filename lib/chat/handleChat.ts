import type { LlmClient } from "@/lib/ai/llm";
import { chatTurn } from "@/lib/ai/chat";
import { AiError } from "@/lib/ai/errors";
import { istanbulDay, isOverLimit } from "@/lib/usage/limit";
import type { ChatStore } from "./store";
import { validateMessage } from "./validate";

export type ChatDeps = { store: ChatStore; llm: LlmClient; now: Date; limit: number };
export type HandlerResult = { status: number; json: unknown };

export const HISTORY_LIMIT = 20;

export async function handleChat(deps: ChatDeps, body: unknown): Promise<HandlerResult> {
  const { text, topic, spoken } = (body ?? {}) as { text?: unknown; topic?: unknown; spoken?: unknown };
  const valid = validateMessage(text);
  if (!valid.ok) return { status: 400, json: { error: valid.error } };

  const day = istanbulDay(deps.now);
  if (isOverLimit(await deps.store.getUsage(day), deps.limit)) {
    return { status: 429, json: { error: "daily_limit" } };
  }

  const [level, recent] = await Promise.all([
    deps.store.getLevel(),
    deps.store.getRecent("chat", HISTORY_LIMIT - 1),
  ]);

  let turn;
  try {
    turn = await chatTurn(deps.llm, {
      history: [...recent, { role: "user", content: valid.text }],
      level,
      topic: typeof topic === "string" && topic.trim() ? topic.trim().slice(0, 60) : undefined,
      spoken: spoken === true,
    });
  } catch (e) {
    if (e instanceof AiError) {
      console.error("chat ai error", e.kind, e.cause ?? "");
      return { status: 502, json: { error: "ai_failed" } };
    }
    throw e;
  }

  await deps.store.saveTurn({
    kind: "chat",
    userText: valid.text,
    reply: turn.reply,
    corrections: turn.corrections,
    day,
  });

  return { status: 200, json: turn };
}

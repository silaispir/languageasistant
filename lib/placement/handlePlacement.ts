import type Anthropic from "@anthropic-ai/sdk";
import { chatTurn } from "@/lib/ai/chat";
import { AiError } from "@/lib/ai/errors";
import { evaluatePlacement, generatePlacementQuestions, type Mcq } from "@/lib/ai/placement";
import type { Level } from "@/lib/ai/schemas";
import type { ChatStore } from "@/lib/chat/store";
import { validateMessage } from "@/lib/chat/validate";
import type { HandlerResult } from "@/lib/chat/handleChat";
import { GENERATION_COST, istanbulDay, isOverLimit } from "@/lib/usage/limit";

export interface PlacementStore {
  createTest(questions: Mcq[]): Promise<string>;
  getTest(id: string): Promise<{ questions: Mcq[]; createdAt: string } | null>;
  completeTest(id: string, answers: (number | null)[], score: number): Promise<void>;
  setLevel(level: Level, now: Date): Promise<void>;
}

export type PlacementDeps = {
  chatStore: ChatStore;
  placementStore: PlacementStore;
  anthropic: Anthropic;
  now: Date;
  limit: number;
};

/** What the browser sees: no answer key. */
export type PublicMcq = Omit<Mcq, "answerIndex">;

const aiFailed: HandlerResult = { status: 502, json: { error: "ai_failed" } };

async function guard(fn: () => Promise<HandlerResult>): Promise<HandlerResult> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AiError) {
      console.error("placement ai error", e.kind, e.cause ?? "");
      return aiFailed;
    }
    throw e;
  }
}

export async function handlePlacement(deps: PlacementDeps, body: unknown): Promise<HandlerResult> {
  const b = (body ?? {}) as { action?: unknown; testId?: unknown; text?: unknown; answers?: unknown };
  const day = istanbulDay(deps.now);

  if (b.action === "start") {
    if (isOverLimit(await deps.chatStore.getUsage(day), deps.limit)) {
      return { status: 429, json: { error: "daily_limit" } };
    }
    return guard(async () => {
      const questions = await generatePlacementQuestions(deps.anthropic);
      await deps.chatStore.bumpUsage(day, GENERATION_COST);
      const testId = await deps.placementStore.createTest(questions);
      const publicQuestions: PublicMcq[] = questions.map((q) => ({
        prompt: q.prompt,
        options: q.options,
        category: q.category,
      }));
      return { status: 200, json: { testId, questions: publicQuestions } };
    });
  }

  if (typeof b.testId !== "string") return { status: 400, json: { error: "bad_request" } };
  const test = await deps.placementStore.getTest(b.testId);
  if (!test) return { status: 404, json: { error: "not_found" } };

  if (b.action === "chat") {
    const valid = validateMessage(b.text);
    if (!valid.ok) return { status: 400, json: { error: valid.error } };
    if (isOverLimit(await deps.chatStore.getUsage(day), deps.limit)) {
      return { status: 429, json: { error: "daily_limit" } };
    }
    return guard(async () => {
      const recent = await deps.chatStore.getRecent("placement", 19, test.createdAt);
      const turn = await chatTurn(deps.anthropic, {
        history: [...recent, { role: "user", content: valid.text }],
        level: null,
      });
      await deps.chatStore.saveTurn({
        kind: "placement",
        userText: valid.text,
        reply: turn.reply,
        corrections: turn.corrections,
        day,
      });
      return { status: 200, json: turn };
    });
  }

  if (b.action === "finish") {
    const raw = Array.isArray(b.answers) ? b.answers : [];
    const answers = test.questions.map((_, i) => {
      const a = raw[i];
      return typeof a === "number" && Number.isInteger(a) && a >= 0 && a <= 3 ? a : null;
    });
    return guard(async () => {
      const transcript = await deps.chatStore.getRecent("placement", 40, test.createdAt);
      const result = await evaluatePlacement(deps.anthropic, {
        transcript,
        mcq: test.questions.map((question, i) => ({ question, chosen: answers[i] })),
      });
      await deps.chatStore.bumpUsage(day, 1);
      const score = test.questions.filter((q, i) => answers[i] === q.answerIndex).length;
      await deps.placementStore.completeTest(b.testId as string, answers, score);
      await deps.placementStore.setLevel(result.level, deps.now);
      return { status: 200, json: result };
    });
  }

  return { status: 400, json: { error: "bad_request" } };
}

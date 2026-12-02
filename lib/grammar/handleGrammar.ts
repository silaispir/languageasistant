import type { LlmClient } from "@/lib/ai/llm";
import { AiError } from "@/lib/ai/errors";
import { generateGrammarTest, judgeGaps, type GrammarQuestion } from "@/lib/ai/grammar";
import type { Level } from "@/lib/ai/schemas";
import type { HandlerResult } from "@/lib/chat/handleChat";
import type { UsageStore } from "@/lib/chat/store";
import { GENERATION_COST, istanbulDay, isOverLimit } from "@/lib/usage/limit";
import { gradeGapLocal, gradeMcq, shouldSuggestRetest } from "./grade";
import { pickTopCategories } from "./pick";

export type MistakeRow = { category: string; created_at: string; wrong: string; correct: string };

export interface GrammarStore extends UsageStore {
  getLevel(): Promise<Level | null>;
  getRecentMistakes(): Promise<MistakeRow[]>;
  createTest(questions: GrammarQuestion[]): Promise<string>;
  getTest(id: string): Promise<{ questions: GrammarQuestion[] } | null>;
  completeTest(id: string, answers: unknown[], score: number): Promise<void>;
}

export type GrammarDeps = { store: GrammarStore; llm: LlmClient; now: Date; limit: number };

/** What the browser sees: no answers, no explanations until submit. */
export type PublicGrammarQuestion =
  | { type: "mcq"; prompt: string; options: string[]; category: string }
  | { type: "gap"; sentence: string; category: string };

export type GrammarResult = { correct: boolean; expected: string; explanation_tr: string };

const MAX_EXAMPLES = 6;
const DEFAULT_LEVEL: Level = "A2";

function toPublic(q: GrammarQuestion): PublicGrammarQuestion {
  return q.type === "mcq"
    ? { type: "mcq", prompt: q.prompt, options: q.options, category: q.category }
    : { type: "gap", sentence: q.sentence, category: q.category };
}

async function guard(fn: () => Promise<HandlerResult>): Promise<HandlerResult> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AiError) {
      console.error("grammar ai error", e.kind, e.cause ?? "");
      return { status: 502, json: { error: "ai_failed" } };
    }
    throw e;
  }
}

export async function handleGrammar(deps: GrammarDeps, body: unknown): Promise<HandlerResult> {
  const b = (body ?? {}) as { action?: unknown; testId?: unknown; answers?: unknown };
  const day = istanbulDay(deps.now);

  if (b.action === "create") {
    // No placement yet: a general A2 test still works, so the tab is never locked.
    const level = (await deps.store.getLevel()) ?? DEFAULT_LEVEL;
    if (isOverLimit(await deps.store.getUsage(day), deps.limit)) {
      return { status: 429, json: { error: "daily_limit" } };
    }
    const mistakes = await deps.store.getRecentMistakes();
    const categories = pickTopCategories(mistakes, deps.now);
    const examples = mistakes
      .filter((m) => categories.includes(m.category))
      .slice(0, MAX_EXAMPLES)
      .map(({ wrong, correct }) => ({ wrong, correct }));

    return guard(async () => {
      const questions = await generateGrammarTest(deps.llm, { level, categories, examples });
      await deps.store.bumpUsage(day, GENERATION_COST);
      const testId = await deps.store.createTest(questions);
      return { status: 200, json: { testId, categories, questions: questions.map(toPublic) } };
    });
  }

  if (b.action === "check") {
    // Duolingo-style instant feedback for one question.
    const { index, answer } = body as { index?: unknown; answer?: unknown };
    if (typeof b.testId !== "string") return { status: 400, json: { error: "bad_request" } };
    const test = await deps.store.getTest(b.testId);
    if (!test) return { status: 404, json: { error: "not_found" } };
    if (typeof index !== "number" || !Number.isInteger(index) || !test.questions[index]) {
      return { status: 400, json: { error: "bad_request" } };
    }
    const q = test.questions[index];

    return guard(async () => {
      let verdict: boolean | "ask_ai" =
        q.type === "mcq"
          ? gradeMcq(q, typeof answer === "number" ? answer : null)
          : gradeGapLocal(q, typeof answer === "string" ? answer : "");
      if (verdict === "ask_ai" && q.type === "gap") {
        [verdict] = await judgeGaps(deps.llm, [{ sentence: q.sentence, expected: q.answer, given: String(answer) }]);
        await deps.store.bumpUsage(day, 1);
      }
      const result: GrammarResult = {
        correct: verdict === true,
        expected: q.type === "mcq" ? q.options[q.answerIndex] : q.answer,
        explanation_tr: q.explanation_tr,
      };
      return { status: 200, json: result };
    });
  }

  if (b.action === "submit") {
    if (typeof b.testId !== "string") return { status: 400, json: { error: "bad_request" } };
    const test = await deps.store.getTest(b.testId);
    if (!test) return { status: 404, json: { error: "not_found" } };
    const answers = Array.isArray(b.answers) ? b.answers : [];

    return guard(async () => {
      const verdicts: (boolean | "ask_ai")[] = test.questions.map((q, i) => {
        const a = answers[i];
        if (q.type === "mcq") return gradeMcq(q, typeof a === "number" ? a : null);
        return gradeGapLocal(q, typeof a === "string" ? a : "");
      });

      const unclear = test.questions
        .map((q, i) => ({ q, i }))
        .filter(({ i }) => verdicts[i] === "ask_ai");
      const judged = await judgeGaps(
        deps.llm,
        unclear.map(({ q, i }) => ({
          sentence: q.type === "gap" ? q.sentence : "",
          expected: q.type === "gap" ? q.answer : "",
          given: String(answers[i]),
        })),
      );
      unclear.forEach(({ i }, k) => (verdicts[i] = judged[k]));
      if (unclear.length > 0) await deps.store.bumpUsage(day, 1);

      const results: GrammarResult[] = test.questions.map((q, i) => ({
        correct: verdicts[i] === true,
        expected: q.type === "mcq" ? q.options[q.answerIndex] : q.answer,
        explanation_tr: q.explanation_tr,
      }));
      const score = results.filter((r) => r.correct).length;
      await deps.store.completeTest(b.testId as string, answers, score);
      return {
        status: 200,
        json: { results, score, suggestRetest: shouldSuggestRetest(score, results.length) },
      };
    });
  }

  return { status: 400, json: { error: "bad_request" } };
}

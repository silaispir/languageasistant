import { z } from "zod";
import { AiError } from "./errors";
import type { LlmClient, LlmMessage } from "./llm";
import { CATEGORIES, LEVELS } from "./schemas";
import { PLACEMENT_MCQ_COUNT } from "@/lib/placement/flow";

// Output schemas stay simple (no length constraints) for structured outputs;
// the strict checks below run on the parsed result.
export const McqSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()),
  answerIndex: z.number().int(),
  category: z.string(),
});
export type Mcq = z.infer<typeof McqSchema>;

const StrictMcq = McqSchema.extend({
  options: z.array(z.string()).length(4),
  answerIndex: z.number().int().min(0).max(3),
});

const QuestionsSchema = z.object({ questions: z.array(McqSchema) });

export const PlacementResultSchema = z.object({
  level: z.enum(LEVELS),
  summary_tr: z.string(),
});
export type PlacementResult = z.infer<typeof PlacementResultSchema>;

const RawResultSchema = z.object({ level: z.string(), summary_tr: z.string() });

export function strictMcqs(questions: unknown[], count: number): Mcq[] {
  const parsed = z.array(StrictMcq).length(count).safeParse(questions);
  if (!parsed.success)
    throw new AiError("parse", "Bad multiple-choice questions");
  return parsed.data;
}

export async function generatePlacementQuestions(
  llm: LlmClient,
): Promise<Mcq[]> {
  const out = await llm.generateJson({
    maxTokens: 4000,
    system:
      "You write short English grammar multiple-choice questions for a CEFR placement test taken by a Turkish speaker.",
    messages: [
      {
        role: "user",
        content: [
          `Write exactly ${PLACEMENT_MCQ_COUNT} questions that get harder from A1 to C1.`,
          "Each: a one-sentence prompt with a blank (___), exactly 4 options, answerIndex (0-3) of the single correct option, and a category.",
          `category must be one of: ${CATEGORIES.join(", ")}.`,
          "Vary the grammar topics. Vary the position of the correct answer.",
        ].join("\n"),
      },
    ],
    schema: QuestionsSchema,
    effort: "low",
  });
  return strictMcqs(out.questions, PLACEMENT_MCQ_COUNT);
}

export async function evaluatePlacement(
  llm: LlmClient,
  args: {
    transcript: LlmMessage[];
    mcq: { question: Mcq; chosen: number | null }[];
  },
): Promise<PlacementResult> {
  const chat = args.transcript
    .filter((m) => m.role === "user")
    .map((m, i) => `${i + 1}. ${m.content}`)
    .join("\n");
  const answers = args.mcq
    .map(({ question, chosen }, i) => {
      const picked = chosen == null ? "(skipped)" : question.options[chosen];
      const right = question.options[question.answerIndex];
      return `${i + 1}. ${question.prompt} — picked: ${picked} — correct: ${right}`;
    })
    .join("\n");

  const out = await llm.generateJson({
    maxTokens: 2000,
    system:
      "You are an experienced CEFR examiner. Estimate a learner's overall written English level from their chat messages and grammar answers.",
    messages: [
      {
        role: "user",
        content: [
          "Learner's chat messages:",
          chat || "(none)",
          "",
          "Grammar answers:",
          answers || "(none)",
          "",
          `Give level (one of ${LEVELS.join(", ")}) and summary_tr: 1-2 friendly sentences in Turkish about strengths and what to work on.`,
        ].join("\n"),
      },
    ],
    schema: RawResultSchema,
    effort: "medium",
  });

  const parsed = PlacementResultSchema.safeParse(out);
  if (!parsed.success) throw new AiError("parse", "Invalid level");
  return parsed.data;
}

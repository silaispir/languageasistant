import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { MODEL } from "./client";
import { AiError, runParsed } from "./errors";
import { CATEGORIES, type Level } from "./schemas";

export const GRAMMAR_TEST_SIZE = 8;
const MIN_GAPS = 3;

export type GrammarMcq = {
  type: "mcq";
  prompt: string;
  options: string[];
  answerIndex: number;
  category: string;
  explanation_tr: string;
};
export type GrammarGap = {
  type: "gap";
  sentence: string;
  answer: string;
  category: string;
  explanation_tr: string;
};
export type GrammarQuestion = GrammarMcq | GrammarGap;

// One flat shape for structured output; normalised into the union below.
const RawQuestion = z.object({
  type: z.enum(["mcq", "gap"]),
  prompt: z.string(),
  options: z.array(z.string()),
  answerIndex: z.number().int(),
  sentence: z.string(),
  answer: z.string(),
  category: z.string(),
  explanation_tr: z.string(),
});
const RawTest = z.object({ questions: z.array(RawQuestion) });

function normalize(raw: z.infer<typeof RawQuestion>): GrammarQuestion {
  const base = { category: raw.category, explanation_tr: raw.explanation_tr };
  if (raw.type === "gap") {
    if (!raw.sentence.includes("___") || raw.answer.trim() === "") throw new AiError("parse", "Bad gap question");
    return { type: "gap", sentence: raw.sentence, answer: raw.answer, ...base };
  }
  if (raw.options.length !== 4 || raw.answerIndex < 0 || raw.answerIndex > 3) {
    throw new AiError("parse", "Bad multiple-choice question");
  }
  return { type: "mcq", prompt: raw.prompt, options: raw.options, answerIndex: raw.answerIndex, ...base };
}

export async function generateGrammarTest(
  client: Anthropic,
  args: { level: Level; categories: string[]; examples: { wrong: string; correct: string }[] },
): Promise<GrammarQuestion[]> {
  const focus =
    args.categories.length > 0
      ? [
          `Focus on these grammar areas: ${args.categories.join(", ")}.`,
          "The learner recently made these mistakes; write NEW sentences that practise the same rules (do not copy them):",
          ...args.examples.map((e) => `- "${e.wrong}" → "${e.correct}"`),
        ].join("\n")
      : `The learner has no recorded mistakes yet: write a general test of common grammar for level ${args.level}.`;

  const out = await runParsed(() =>
    client.messages.parse({
      model: MODEL,
      max_tokens: 6000,
      system:
        "You write short, clear English grammar practice questions for a Turkish-speaking learner. Explanations are in Turkish.",
      messages: [
        {
          role: "user",
          content: [
            `Learner level: ${args.level}.`,
            focus,
            "",
            `Write exactly ${GRAMMAR_TEST_SIZE} questions: at least ${MIN_GAPS} of type "gap" and the rest of type "mcq".`,
            '- mcq: prompt with a blank (___), exactly 4 options, answerIndex 0-3. Leave sentence and answer as "".',
            '- gap: sentence containing ___, answer = the single best word or phrase for the blank. Leave prompt "", options [], answerIndex 0.',
            "- explanation_tr: one short Turkish sentence explaining the rule.",
            `- category: one of ${CATEGORIES.join(", ")}.`,
          ].join("\n"),
        },
      ],
      output_config: { format: zodOutputFormat(RawTest), effort: "low" },
    }),
  );

  const questions = out.questions.map(normalize);
  if (questions.length !== GRAMMAR_TEST_SIZE) throw new AiError("parse", "Wrong number of questions");
  if (questions.filter((q) => q.type === "gap").length < MIN_GAPS) throw new AiError("parse", "Too few gaps");
  return questions;
}

const Verdicts = z.object({ verdicts: z.array(z.boolean()) });

/** Judges free-text gap answers that didn't match exactly, in one call. */
export async function judgeGaps(
  client: Anthropic,
  items: { sentence: string; expected: string; given: string }[],
): Promise<boolean[]> {
  if (items.length === 0) return [];
  const list = items
    .map((it, i) => `${i + 1}. Sentence: ${it.sentence}\n   Expected: ${it.expected}\n   Learner wrote: ${it.given}`)
    .join("\n");
  const out = await runParsed(() =>
    client.messages.parse({
      model: MODEL,
      max_tokens: 1000,
      system: "You grade English grammar gap-fill answers. Accept any answer that is grammatically correct and natural in the sentence; ignore capitalisation and minor spelling slips that don't change the grammar.",
      messages: [
        { role: "user", content: `Return one verdict per item, in order (${items.length} total).\n${list}` },
      ],
      output_config: { format: zodOutputFormat(Verdicts), effort: "low" },
    }),
  );
  if (out.verdicts.length !== items.length) throw new AiError("parse", "Verdict count mismatch");
  return out.verdicts;
}

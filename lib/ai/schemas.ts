import { z } from "zod";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Level = (typeof LEVELS)[number];

export const CATEGORIES = [
  "past-simple",
  "present-perfect",
  "present-simple",
  "future",
  "articles",
  "prepositions",
  "plurals",
  "word-order",
  "subject-verb-agreement",
  "comparatives",
  "conditionals",
  "modals",
  "vocabulary",
  "spelling",
  "other",
] as const;

export const CorrectionSchema = z.object({
  wrong: z.string(),
  correct: z.string(),
  explanation_tr: z.string(),
  category: z.string(),
});

export const ChatTurnSchema = z.object({
  reply: z.string(),
  corrections: z.array(CorrectionSchema),
});

export type Correction = z.infer<typeof CorrectionSchema>;
export type ChatTurn = z.infer<typeof ChatTurnSchema>;

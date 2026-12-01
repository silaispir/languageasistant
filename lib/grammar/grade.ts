export function normalizeGap(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!?,;:]+$/, "")
    .trim();
}

/** true on an exact (normalised) match, false when blank, otherwise let Claude decide. */
export function gradeGapLocal(q: { answer: string }, given: string): boolean | "ask_ai" {
  const g = normalizeGap(given);
  if (g === "") return false;
  return g === normalizeGap(q.answer) ? true : "ask_ai";
}

export function gradeMcq(q: { answerIndex: number }, chosen: number | null): boolean {
  return chosen === q.answerIndex;
}

export function shouldSuggestRetest(score: number, total: number): boolean {
  return total > 0 && score / total >= 0.875;
}

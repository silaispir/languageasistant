export type PlacementStep = { type: "chat" } | { type: "mcq"; index: number } | { type: "done" };

export const PLACEMENT_MCQ_COUNT = 7;

/** 8 chat turns with 7 multiple-choice cards mixed in, then the result. */
export function placementPlan(): PlacementStep[] {
  const chat = { type: "chat" } as const;
  const steps: PlacementStep[] = [chat];
  for (let i = 0; i < PLACEMENT_MCQ_COUNT; i++) {
    steps.push(chat, { type: "mcq", index: i });
  }
  steps.push({ type: "done" });
  return steps;
}

import type { Correction } from "@/lib/ai/schemas";

export type UiMessage = { role: "user" | "assistant"; content: string; corrections: Correction[];
  /** Arrived in this session (animate + celebrate), not loaded from history. */
  fresh?: boolean;
};

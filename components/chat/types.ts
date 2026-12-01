import type { Correction } from "@/lib/ai/schemas";

export type UiMessage = { role: "user" | "assistant"; content: string; corrections: Correction[] };

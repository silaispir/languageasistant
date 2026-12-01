import type { ServerSupabase } from "@/lib/supabase/server";
import type { GrammarQuestion } from "@/lib/ai/grammar";
import { createChatStore } from "@/lib/chat/store";
import type { GrammarStore, MistakeRow } from "./handleGrammar";

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export function createGrammarStore(supabase: ServerSupabase, userId: string, now: Date): GrammarStore {
  const chat = createChatStore(supabase, userId);
  return {
    getLevel: () => chat.getLevel(),
    getUsage: (day) => chat.getUsage(day),
    bumpUsage: (day, amount) => chat.bumpUsage(day, amount),

    async getRecentMistakes() {
      const since = new Date(now.getTime() - 14 * 86_400_000).toISOString();
      const { data, error } = await supabase
        .from("mistakes")
        .select("category, created_at, wrong, correct")
        .eq("user_id", userId)
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(200);
      check(error);
      return (data ?? []) as MistakeRow[];
    },

    async createTest(questions) {
      const { data, error } = await supabase
        .from("tests")
        .insert({ user_id: userId, kind: "grammar", questions })
        .select("id")
        .single();
      check(error);
      return data!.id as string;
    },

    async getTest(id) {
      const { data, error } = await supabase
        .from("tests")
        .select("questions")
        .eq("id", id)
        .eq("user_id", userId)
        .eq("kind", "grammar")
        .maybeSingle();
      check(error);
      return data ? { questions: data.questions as GrammarQuestion[] } : null;
    },

    async completeTest(id, answers, score) {
      check(
        (
          await supabase
            .from("tests")
            .update({ answers, score, completed_at: new Date().toISOString() })
            .eq("id", id)
            .eq("user_id", userId)
        ).error,
      );
    },
  };
}

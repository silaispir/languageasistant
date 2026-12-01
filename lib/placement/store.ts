import type { ServerSupabase } from "@/lib/supabase/server";
import type { Mcq } from "@/lib/ai/placement";
import type { PlacementStore } from "./handlePlacement";

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export function createPlacementStore(supabase: ServerSupabase, userId: string): PlacementStore {
  return {
    async createTest(questions) {
      const { data, error } = await supabase
        .from("tests")
        .insert({ user_id: userId, kind: "placement", questions })
        .select("id")
        .single();
      check(error);
      return data!.id as string;
    },

    async getTest(id) {
      const { data, error } = await supabase
        .from("tests")
        .select("questions, created_at")
        .eq("id", id)
        .eq("user_id", userId)
        .eq("kind", "placement")
        .maybeSingle();
      check(error);
      return data ? { questions: data.questions as Mcq[], createdAt: data.created_at as string } : null;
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

    async setLevel(level, now) {
      check(
        (
          await supabase
            .from("profiles")
            .upsert({ user_id: userId, level, level_tested_at: now.toISOString() }, { onConflict: "user_id" })
        ).error,
      );
    },
  };
}

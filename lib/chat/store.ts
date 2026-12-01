import type Anthropic from "@anthropic-ai/sdk";
import type { ServerSupabase } from "@/lib/supabase/server";
import { LEVELS, type Correction, type Level } from "@/lib/ai/schemas";

export type MessageKind = "chat" | "placement";

export type SavedTurn = {
  kind: MessageKind;
  userText: string;
  reply: string;
  corrections: Correction[];
  day: string;
};

/** Everything the chat flow needs from the database, so it can be faked in tests. */
export interface ChatStore {
  getUsage(day: string): Promise<number>;
  getLevel(): Promise<Level | null>;
  /** Most recent messages of `kind`, oldest first; only those created at/after `since` when given. */
  getRecent(kind: MessageKind, limit: number, since?: string): Promise<Anthropic.MessageParam[]>;
  /** Writes both messages, mistakes (chat only), bumps usage and marks the practice day. */
  saveTurn(turn: SavedTurn): Promise<void>;
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export function createChatStore(supabase: ServerSupabase, userId: string): ChatStore {
  return {
    async getUsage(day) {
      const { data, error } = await supabase
        .from("usage_daily")
        .select("count")
        .eq("user_id", userId)
        .eq("day", day)
        .maybeSingle();
      check(error);
      return data?.count ?? 0;
    },

    async getLevel() {
      const { data, error } = await supabase
        .from("profiles")
        .select("level")
        .eq("user_id", userId)
        .maybeSingle();
      check(error);
      const level = data?.level as Level | null | undefined;
      return level && LEVELS.includes(level) ? level : null;
    },

    async getRecent(kind, limit, since) {
      let query = supabase
        .from("messages")
        .select("role, content")
        .eq("user_id", userId)
        .eq("kind", kind);
      if (since) query = query.gte("created_at", since);
      const { data, error } = await query.order("id", { ascending: false }).limit(limit);
      check(error);
      return (data ?? [])
        .reverse()
        .map((m) => ({ role: m.role as "user" | "assistant", content: m.content as string }));
    },

    async saveTurn({ kind, userText, reply, corrections, day }) {
      check(
        (
          await supabase.from("messages").insert([
            { user_id: userId, role: "user", content: userText, kind },
            { user_id: userId, role: "assistant", content: reply, corrections, kind },
          ])
        ).error,
      );

      if (kind === "chat" && corrections.length > 0) {
        check(
          (
            await supabase.from("mistakes").insert(
              corrections.map((c) => ({
                user_id: userId,
                category: c.category,
                wrong: c.wrong,
                correct: c.correct,
                explanation_tr: c.explanation_tr,
              })),
            )
          ).error,
        );
      }

      const current = await this.getUsage(day);
      check(
        (
          await supabase
            .from("usage_daily")
            .upsert({ user_id: userId, day, count: current + 1 }, { onConflict: "user_id,day" })
        ).error,
      );

      check(
        (
          await supabase
            .from("practice_days")
            .upsert({ user_id: userId, day }, { onConflict: "user_id,day", ignoreDuplicates: true })
        ).error,
      );
    },
  };
}

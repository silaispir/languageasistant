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

/** Daily quota counter (Europe/Istanbul days). */
export interface UsageStore {
  getUsage(day: string): Promise<number>;
  /** Atomically adds `amount` to today's count and returns the new total. */
  bumpUsage(day: string, amount: number): Promise<number>;
}

/** Everything the chat flow needs from the database, so it can be faked in tests. */
export interface ChatStore extends UsageStore {
  getLevel(): Promise<Level | null>;
  /** Most recent messages of `kind`, oldest first; only those created at/after `since` when given. */
  getRecent(kind: MessageKind, limit: number, since?: string): Promise<Anthropic.MessageParam[]>;
  /** One transaction: both messages, mistakes (chat only), +1 usage, practice day. */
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
      const { error } = await supabase.rpc("save_turn", {
        p_kind: kind,
        p_user_text: userText,
        p_reply: reply,
        p_corrections: corrections,
        p_day: day,
      });
      check(error);
    },

    async bumpUsage(day, amount) {
      const { data, error } = await supabase.rpc("bump_usage", { p_day: day, p_amount: amount });
      check(error);
      return data as number;
    },
  };
}

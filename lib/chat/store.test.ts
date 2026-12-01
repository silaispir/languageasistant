import { describe, it, expect, vi } from "vitest";
import { createChatStore } from "./store";
import type { ServerSupabase } from "@/lib/supabase/server";

const correction = { wrong: "goed", correct: "went", explanation_tr: "go → went", category: "past-simple" };

function fakeSupabase(rpcResult: { data: unknown; error: { message: string } | null }) {
  const rpc = vi.fn().mockResolvedValue(rpcResult);
  const from = vi.fn(() => {
    throw new Error("saveTurn must not write tables directly");
  });
  return { supabase: { rpc, from } as unknown as ServerSupabase, rpc, from };
}

describe("ChatStore.saveTurn", () => {
  it("saves the whole turn in one save_turn transaction", async () => {
    const { supabase, rpc } = fakeSupabase({ data: null, error: null });
    await createChatStore(supabase, "u1").saveTurn({
      kind: "chat",
      userText: "I goed home",
      reply: "Nice!",
      corrections: [correction],
      day: "2026-12-02",
    });
    expect(rpc).toHaveBeenCalledWith("save_turn", {
      p_kind: "chat",
      p_user_text: "I goed home",
      p_reply: "Nice!",
      p_corrections: [correction],
      p_day: "2026-12-02",
    });
  });

  it("throws when the database rejects the turn", async () => {
    const { supabase } = fakeSupabase({ data: null, error: { message: "boom" } });
    await expect(
      createChatStore(supabase, "u1").saveTurn({
        kind: "chat",
        userText: "x",
        reply: "y",
        corrections: [],
        day: "2026-12-02",
      }),
    ).rejects.toThrow("boom");
  });
});

describe("ChatStore.bumpUsage", () => {
  it("adds the amount atomically through bump_usage", async () => {
    const { supabase, rpc } = fakeSupabase({ data: 7, error: null });
    await expect(createChatStore(supabase, "u1").bumpUsage("2026-12-02", 3)).resolves.toBe(7);
    expect(rpc).toHaveBeenCalledWith("bump_usage", { p_day: "2026-12-02", p_amount: 3 });
  });
});

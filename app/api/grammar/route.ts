import { NextResponse } from "next/server";
import { getAllowedUser } from "@/lib/auth/session";
import { getLlm } from "@/lib/ai/client";
import { handleGrammar } from "@/lib/grammar/handleGrammar";
import { createGrammarStore } from "@/lib/grammar/store";
import { dailyLimit } from "@/lib/usage/limit";

export async function POST(request: Request) {
  const auth = await getAllowedUser();
  if (!auth)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const now = new Date();
  const body = await request.json().catch(() => null);
  const res = await handleGrammar(
    {
      store: createGrammarStore(auth.supabase, auth.userId, now),
      llm: getLlm(),
      now,
      limit: dailyLimit(),
    },
    body,
  );
  return NextResponse.json(res.json, { status: res.status });
}

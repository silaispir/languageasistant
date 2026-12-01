import { NextResponse } from "next/server";
import { getAllowedUser } from "@/lib/auth/session";
import { getAnthropic } from "@/lib/ai/client";
import { createChatStore } from "@/lib/chat/store";
import { handlePlacement } from "@/lib/placement/handlePlacement";
import { createPlacementStore } from "@/lib/placement/store";
import { dailyLimit } from "@/lib/usage/limit";

export async function POST(request: Request) {
  const auth = await getAllowedUser();
  if (!auth) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const res = await handlePlacement(
    {
      chatStore: createChatStore(auth.supabase, auth.userId),
      placementStore: createPlacementStore(auth.supabase, auth.userId),
      anthropic: getAnthropic(),
      now: new Date(),
      limit: dailyLimit(),
    },
    body,
  );
  return NextResponse.json(res.json, { status: res.status });
}

import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ChatView } from "@/components/chat/ChatView";
import type { UiMessage } from "@/components/chat/types";
import { PixelLoading } from "@/components/pixel/PixelLoading";
import { getAllowedUser } from "@/lib/auth/session";
import { createChatStore } from "@/lib/chat/store";
import type { Correction } from "@/lib/ai/schemas";

export default function ChatPage() {
  return (
    <Suspense fallback={<PixelLoading />}>
      <ChatLoader />
    </Suspense>
  );
}

async function ChatLoader() {
  // Per-user data: always render at request time (Supabase reads the clock).
  await connection();
  const auth = await getAllowedUser();
  if (!auth) redirect("/login");

  // No level yet is fine: Mochi starts with simple English.
  const level = await createChatStore(auth.supabase, auth.userId).getLevel();

  const { data } = await auth.supabase
    .from("messages")
    .select("role, content, corrections")
    .eq("user_id", auth.userId)
    .eq("kind", "chat")
    .order("id", { ascending: false })
    .limit(50);

  const initial: UiMessage[] = (data ?? []).reverse().map((m) => ({
    role: m.role as UiMessage["role"],
    content: m.content as string,
    corrections: (m.corrections as Correction[] | null) ?? [],
  }));

  return <ChatView initialMessages={initial} level={level} />;
}

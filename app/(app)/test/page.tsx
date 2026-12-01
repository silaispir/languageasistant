import { redirect } from "next/navigation";
import { GrammarTestView } from "@/components/grammar/GrammarTestView";
import { getAllowedUser } from "@/lib/auth/session";
import { createChatStore } from "@/lib/chat/store";

export default async function TestPage() {
  const auth = await getAllowedUser();
  if (!auth) redirect("/login");
  const level = await createChatStore(auth.supabase, auth.userId).getLevel();
  return <GrammarTestView level={level} />;
}

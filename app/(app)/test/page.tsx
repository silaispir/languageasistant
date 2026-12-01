import { Suspense } from "react";
import { redirect } from "next/navigation";
import { GrammarTestView } from "@/components/grammar/GrammarTestView";
import { PixelLoading } from "@/components/pixel/PixelLoading";
import { getAllowedUser } from "@/lib/auth/session";
import { createChatStore } from "@/lib/chat/store";

export default function TestPage() {
  return (
    <Suspense fallback={<PixelLoading />}>
      <TestLoader />
    </Suspense>
  );
}

async function TestLoader() {
  const auth = await getAllowedUser();
  if (!auth) redirect("/login");
  const level = await createChatStore(auth.supabase, auth.userId).getLevel();
  return <GrammarTestView level={level} />;
}

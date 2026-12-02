import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PixelLoading } from "@/components/pixel/PixelLoading";
import { SpeakView } from "@/components/speak/SpeakView";
import { getAllowedUser } from "@/lib/auth/session";
import { createChatStore } from "@/lib/chat/store";

export default function SpeakPage() {
  return (
    <Suspense fallback={<PixelLoading />}>
      <SpeakLoader />
    </Suspense>
  );
}

async function SpeakLoader() {
  // Per-user data: always render at request time (Supabase reads the clock).
  await connection();
  const auth = await getAllowedUser();
  if (!auth) redirect("/login");
  const level = await createChatStore(auth.supabase, auth.userId).getLevel();
  return <SpeakView level={level} />;
}

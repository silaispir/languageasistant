import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { HomeView } from "@/components/home/HomeView";
import { PixelLoading } from "@/components/pixel/PixelLoading";
import { getAllowedUser } from "@/lib/auth/session";
import { createChatStore } from "@/lib/chat/store";
import { computeStreak } from "@/lib/progress/streak";
import { istanbulDay } from "@/lib/usage/limit";

/** App start screen: Mochi + "Başla", then the main menu. */
export default function HomePage() {
  return (
    <Suspense fallback={<PixelLoading />}>
      <HomeLoader />
    </Suspense>
  );
}

async function HomeLoader() {
  // Per-user data: always render at request time (Supabase reads the clock).
  await connection();
  const auth = await getAllowedUser();
  if (!auth) redirect("/login");

  const [level, days] = await Promise.all([
    createChatStore(auth.supabase, auth.userId).getLevel(),
    auth.supabase
      .from("practice_days")
      .select("day")
      .eq("user_id", auth.userId)
      .order("day", { ascending: false })
      .limit(400),
  ]);
  const streak = computeStreak((days.data ?? []).map((d) => d.day as string), istanbulDay(new Date()));
  return <HomeView level={level} streak={streak} />;
}

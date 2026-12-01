import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PixelLoading } from "@/components/pixel/PixelLoading";
import { ProgressView, type ProgressData } from "@/components/progress/ProgressView";
import { getAllowedUser } from "@/lib/auth/session";
import { LEVELS, type Level } from "@/lib/ai/schemas";
import { computeStreak } from "@/lib/progress/streak";
import { topCategoryCounts } from "@/lib/progress/summary";
import { istanbulDay } from "@/lib/usage/limit";

export default function ProgressPage() {
  return (
    <Suspense fallback={<PixelLoading />}>
      <ProgressLoader />
    </Suspense>
  );
}

async function ProgressLoader() {
  // Per-user data: always render at request time (Supabase reads the clock).
  await connection();
  const auth = await getAllowedUser();
  if (!auth) redirect("/login");
  const { supabase, userId } = auth;

  const [profile, days, mistakes, tests] = await Promise.all([
    supabase.from("profiles").select("level, level_tested_at").eq("user_id", userId).maybeSingle(),
    supabase.from("practice_days").select("day").eq("user_id", userId).order("day", { ascending: false }).limit(400),
    supabase.from("mistakes").select("category").eq("user_id", userId).order("created_at", { ascending: false }).limit(1000),
    supabase
      .from("tests")
      .select("score, questions, completed_at")
      .eq("user_id", userId)
      .eq("kind", "grammar")
      .not("completed_at", "is", null)
      .order("completed_at", { ascending: false })
      .limit(5),
  ]);

  const level = profile.data?.level as Level | null | undefined;
  const data: ProgressData = {
    level: level && LEVELS.includes(level) ? level : null,
    levelTestedAt: (profile.data?.level_tested_at as string | null) ?? null,
    streak: computeStreak((days.data ?? []).map((d) => d.day as string), istanbulDay(new Date())),
    topMistakes: topCategoryCounts((mistakes.data ?? []) as { category: string }[], 5),
    recentTests: (tests.data ?? []).map((t) => ({
      score: (t.score as number) ?? 0,
      total: Array.isArray(t.questions) ? t.questions.length : 8,
      date: t.completed_at as string,
    })),
  };

  return <ProgressView data={data} />;
}

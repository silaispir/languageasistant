import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PixelLoading } from "@/components/pixel/PixelLoading";
import { PlacementView } from "@/components/placement/PlacementView";
import { getAllowedUser } from "@/lib/auth/session";

export default function PlacementPage() {
  return (
    <Suspense fallback={<PixelLoading />}>
      <PlacementLoader />
    </Suspense>
  );
}

async function PlacementLoader() {
  // Per-user data: always render at request time (Supabase reads the clock).
  await connection();
  if (!(await getAllowedUser())) redirect("/login");
  return <PlacementView />;
}

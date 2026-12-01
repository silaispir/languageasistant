import { Suspense } from "react";
import { redirect } from "next/navigation";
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
  if (!(await getAllowedUser())) redirect("/login");
  return <PlacementView />;
}

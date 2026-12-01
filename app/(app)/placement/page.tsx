import { redirect } from "next/navigation";
import { PlacementView } from "@/components/placement/PlacementView";
import { getAllowedUser } from "@/lib/auth/session";

export default async function PlacementPage() {
  if (!(await getAllowedUser())) redirect("/login");
  return <PlacementView />;
}

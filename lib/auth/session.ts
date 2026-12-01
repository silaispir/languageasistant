import { createServerSupabase, type ServerSupabase } from "@/lib/supabase/server";
import { isAllowedEmail } from "./allowlist";

/**
 * For route handlers and pages: the signed-in, allow-listed user, or null.
 * proxy.ts only does optimistic redirects, so every API route checks again here.
 */
export async function getAllowedUser(): Promise<{ supabase: ServerSupabase; userId: string } | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user || !isAllowedEmail(user.email, process.env.ALLOWED_EMAILS ?? "")) return null;
  return { supabase, userId: user.id };
}

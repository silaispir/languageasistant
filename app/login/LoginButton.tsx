"use client";

import { createBrowserSupabase } from "@/lib/supabase/client";
import { PixelButton } from "@/components/pixel/PixelButton";

export function LoginButton() {
  async function signIn() {
    const supabase = createBrowserSupabase();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }
  return <PixelButton onClick={signIn}>Google ile giriş</PixelButton>;
}

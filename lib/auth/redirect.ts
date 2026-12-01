import { NextResponse } from "next/server";

/**
 * Redirect that keeps the cookies Supabase wrote on `from` (token refresh, sign-out).
 * A bare NextResponse.redirect would drop them.
 */
export function redirectKeepingCookies(from: NextResponse, url: URL): NextResponse {
  const res = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) res.cookies.set(cookie);
  return res;
}

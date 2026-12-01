import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isAllowedEmail } from "@/lib/auth/allowlist";
import { redirectKeepingCookies } from "@/lib/auth/redirect";

const PUBLIC_PATHS = ["/login", "/auth/callback"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(toSet) {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Refreshes the session cookie when needed.
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const path = request.nextUrl.pathname;

  if (PUBLIC_PATHS.some((p) => path.startsWith(p))) return response;
  if (path.startsWith("/api/")) return response; // API routes check access themselves

  if (!user) {
    return redirectKeepingCookies(response, new URL("/login", request.url));
  }
  if (!isAllowedEmail(user.email, process.env.ALLOWED_EMAILS ?? "")) {
    await supabase.auth.signOut();
    // `response` now carries the cleared session cookies.
    return redirectKeepingCookies(response, new URL("/login?denied=1", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|fonts/|icons/|manifest.webmanifest).*)"],
};

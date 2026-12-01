// @vitest-environment node
import { describe, it, expect } from "vitest";
import { NextResponse } from "next/server";
import { redirectKeepingCookies } from "./redirect";

describe("redirectKeepingCookies", () => {
  it("copies cookies set by Supabase (refresh / sign-out) onto the redirect", () => {
    const from = NextResponse.next();
    from.cookies.set("sb-access-token", "", { maxAge: 0, path: "/" });
    from.cookies.set("sb-refresh-token", "new", { path: "/" });

    const res = redirectKeepingCookies(from, new URL("http://localhost/login?denied=1"));

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost/login?denied=1");
    expect(res.cookies.get("sb-access-token")?.value).toBe("");
    expect(res.cookies.get("sb-refresh-token")?.value).toBe("new");
  });
});

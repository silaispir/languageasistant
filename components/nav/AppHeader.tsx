import Link from "next/link";
import { Mochi } from "@/components/mochi/Mochi";
import type { MochiMood } from "@/components/mochi/sprites";
import type { Level } from "@/lib/ai/schemas";

export function AppHeader({ mood = "idle", level }: { mood?: MochiMood; level: Level | null }) {
  return (
    <header
      style={{
        background: "var(--head)",
        borderBottom: "4px solid var(--ink)",
        padding: 10,
        display: "flex",
        gap: 10,
        alignItems: "center",
      }}
    >
      <Link
        href="/"
        aria-label="Ana menü"
        style={{ display: "flex", gap: 10, alignItems: "center", color: "inherit", textDecoration: "none" }}
      >
        <span key={mood} className={mood === "happy" ? "anim-jump" : undefined} style={{ display: "block" }}>
          <Mochi mood={mood} scale={3} />
        </span>
        <span className="px-title" style={{ fontSize: 11 }}>
          ‹ Mochi
        </span>
      </Link>
      <div
        aria-label="Seviye"
        style={{
          marginLeft: "auto",
          fontFamily: "var(--font-pixel)",
          fontSize: 9,
          background: "#fff",
          border: "3px solid var(--ink)",
          padding: 5,
        }}
      >
        {level ?? "?"}
      </div>
    </header>
  );
}

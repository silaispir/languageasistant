"use client";

import Link from "next/link";
import { useState } from "react";
import { Sparkles } from "@/components/fx/Sparkles";
import { Mochi } from "@/components/mochi/Mochi";
import { PixelButton } from "@/components/pixel/PixelButton";
import type { Level } from "@/lib/ai/schemas";

export const MENU = [
  { href: "/chat", icon: "💬", label: "Sohbet", desc: "Mochi ile yazışarak pratik yap", color: "#ffd3e4" },
  { href: "/speak", icon: "🎤", label: "Konuş", desc: "Sesli konuş, Mochi sesli cevap versin", color: "#d9ccff" },
  { href: "/test", icon: "✏️", label: "Test", desc: "Gramer testi ve seviye testi", color: "#fff1b8" },
  { href: "/progress", icon: "🏆", label: "İlerleme", desc: "Serin, seviyen ve hataların", color: "#c8f0d8" },
] as const;

type Props = { level: Level | null; streak: number };

export function HomeView({ level, streak }: Props) {
  const [started, setStarted] = useState(false);

  return (
    <main
      style={{
        minHeight: "100dvh",
        maxWidth: 520,
        margin: "0 auto",
        padding: 20,
        display: "grid",
        alignContent: "center",
        justifyItems: "center",
        gap: 18,
      }}
    >
      <div className={started ? "anim-float" : "anim-bounce"} style={{ display: "grid", justifyItems: "center" }}>
        {started && <Sparkles key="start" count={12} distance={90} />}
        <Mochi mood={started ? "happy" : "idle"} scale={started ? 6 : 10} />
      </div>

      {!started ? (
        <div className="anim-pop" style={{ display: "grid", gap: 14, justifyItems: "center", textAlign: "center" }}>
          <div className="px-title" style={{ fontSize: 16 }}>
            Mochi English
          </div>
          <p style={{ margin: 0, maxWidth: 280 }}>Her gün biraz İngilizce, Mochi ile birlikte! 🐾</p>
          <PixelButton className="anim-pulse" style={{ fontSize: 14, padding: "16px 36px" }} onClick={() => setStarted(true)}>
            Başla
          </PixelButton>
        </div>
      ) : (
        <>
          <div className="anim-pop" style={{ display: "flex", gap: 10, fontFamily: "var(--font-pixel)", fontSize: 10 }}>
            <span className="px-panel" style={{ padding: "6px 10px", boxShadow: "3px 3px 0 var(--ink)" }}>
              Seviye {level ?? "?"}
            </span>
            <span className="px-panel" style={{ padding: "6px 10px", boxShadow: "3px 3px 0 var(--ink)" }}>
              <span className="anim-flicker">🔥</span> {streak} gün
            </span>
          </div>
          <nav aria-label="Ana menü" style={{ display: "grid", gap: 14, width: "100%" }}>
            {MENU.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                className="menu-card anim-pop"
                style={{ animationDelay: `${120 + i * 110}ms` }}
              >
                <span className="icon" style={{ background: item.color }} aria-hidden>
                  {item.icon}
                </span>
                <span style={{ display: "grid", gap: 4 }}>
                  <span className="px-title" style={{ fontSize: 12 }}>
                    {item.label}
                  </span>
                  <span>{item.desc}</span>
                </span>
              </Link>
            ))}
          </nav>
        </>
      )}
    </main>
  );
}

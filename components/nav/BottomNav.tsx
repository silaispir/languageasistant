"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/chat", label: "Sohbet" },
  { href: "/test", label: "Test" },
  { href: "/progress", label: "İlerleme" },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      style={{
        display: "flex",
        gap: 8,
        padding: 10,
        borderTop: "4px solid var(--ink)",
        background: "var(--soft)",
      }}
    >
      {ITEMS.map((item) => {
        const active = path.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`px-button ${active ? "" : "secondary"}`}
            style={{ flex: 1, textAlign: "center", textDecoration: "none" }}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

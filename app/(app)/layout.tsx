import { BottomNav } from "@/components/nav/BottomNav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div
      style={{
        height: "100dvh",
        maxWidth: 520,
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        borderLeft: "4px solid var(--ink)",
        borderRight: "4px solid var(--ink)",
        background: "var(--bg)",
      }}
    >
      <main style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>{children}</main>
      <BottomNav />
    </div>
  );
}

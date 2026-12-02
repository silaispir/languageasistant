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
        background: "rgba(255, 233, 242, 0.86)",
      }}
    >
      <main style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>{children}</main>
      <BottomNav />
    </div>
  );
}

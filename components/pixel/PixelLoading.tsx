import { Mochi } from "@/components/mochi/Mochi";

export function PixelLoading() {
  return (
    <div style={{ flex: 1, display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ display: "grid", gap: 12, justifyItems: "center" }}>
        <Mochi mood="thinking" scale={6} />
        <div className="px-title" style={{ fontSize: 10 }}>
          Yükleniyor...
        </div>
      </div>
    </div>
  );
}

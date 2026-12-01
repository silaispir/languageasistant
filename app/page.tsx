import { Mochi } from "@/components/mochi/Mochi";
import { PixelBox } from "@/components/pixel/PixelBox";

export default function Home() {
  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: 24 }}>
      <PixelBox style={{ padding: 24, display: "grid", gap: 16, justifyItems: "center" }}>
        <Mochi mood="idle" scale={8} />
        <div className="px-title">Mochi English</div>
      </PixelBox>
    </main>
  );
}

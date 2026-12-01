import { Suspense } from "react";
import { Mochi } from "@/components/mochi/Mochi";
import { PixelBox } from "@/components/pixel/PixelBox";
import { LoginButton } from "./LoginButton";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: 24 }}>
      <PixelBox
        style={{ padding: 28, display: "grid", gap: 18, justifyItems: "center", maxWidth: 340, textAlign: "center" }}
      >
        <Mochi mood="happy" scale={8} />
        <div className="px-title">Mochi English</div>
        <p style={{ margin: 0 }}>Merhaba! Benimle İngilizce pratik yapmak için giriş yap.</p>
        <LoginButton />
        <Suspense fallback={null}>
          <LoginNotice searchParams={searchParams} />
        </Suspense>
      </PixelBox>
    </main>
  );
}

async function LoginNotice({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  if (params.denied) {
    return <PixelBox variant="note">Bu hesabın erişim izni yok. Başka bir Google hesabıyla dene.</PixelBox>;
  }
  if (params.error) return <PixelBox variant="note">Giriş tamamlanamadı, tekrar dene.</PixelBox>;
  return null;
}

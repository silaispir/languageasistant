import { Mochi } from "@/components/mochi/Mochi";
import { PixelBox } from "@/components/pixel/PixelBox";
import { LoginButton } from "./LoginButton";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: 24 }}>
      <PixelBox
        style={{ padding: 28, display: "grid", gap: 18, justifyItems: "center", maxWidth: 340, textAlign: "center" }}
      >
        <Mochi mood="happy" scale={8} />
        <div className="px-title">Mochi English</div>
        <p style={{ margin: 0 }}>Merhaba! Benimle İngilizce pratik yapmak için giriş yap.</p>
        <LoginButton />
        {params.denied && (
          <PixelBox variant="note">Bu hesabın erişim izni yok. Başka bir Google hesabıyla dene.</PixelBox>
        )}
        {params.error && <PixelBox variant="note">Giriş tamamlanamadı, tekrar dene.</PixelBox>}
      </PixelBox>
    </main>
  );
}

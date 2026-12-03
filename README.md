# Mochi English 🐾

Mochi adında pixel bir kediyle yazarak İngilizce sohbet pratiği. Mochi seviyeni belirler, hatalarını nazikçe düzeltir ve hatalarından gramer testleri hazırlar.

- **Sohbet:** Mochi seviyene uygun yazar; hataların cevabın altında sarı notta, Türkçe açıklamayla çıkar (mesaj başına en fazla 2).
- **Seviye testi:** ~8 mesajlık sohbet + 7 çoktan seçmeli soru → A1–C2 seviyen ve kısa bir Türkçe özet.
- **Gramer testi:** Son 14 günde en sık yaptığın hata türlerinden 8 soru.
- **İlerleme:** Seviye, seri, en sık hatalar, son test puanları.

Teknik: Next.js 16 (Vercel), Supabase (Google girişi + Postgres), yapay zekâ olarak Gemini (ücretsiz) ya da Claude Haiku 5.5 (ücretli).

---

## Kurulum (bir kerelik)

İhtiyacın olanlar: **Google AI Studio** (ücretsiz Gemini anahtarı), **Supabase**, **Vercel**. Hepsi ücretsiz başlar. İstersen Gemini yerine ücretli **Claude** da kullanabilirsin.

### 1. Yapay zekâ anahtarı

**Ücretsiz (önerilen): Gemini**
1. <https://aistudio.google.com/apikey> → Google hesabınla gir → **Create API key**.
2. Anahtarı `GEMINI_API_KEY` olarak kullan. Kart gerekmez; ücretsiz kotada günlük istek sınırı vardır ve gönderilen mesajlar Google'ın modellerini geliştirmek için kullanılabilir.
3. Model varsayılan olarak `gemini-3.5-flash-lite`; değiştirmek için `GEMINI_MODEL`.

**Ücretli alternatif: Claude**
1. <https://console.anthropic.com> → **API Keys** → **Create Key**, faturalamadan küçük bir kredi yükle.
2. Anahtarı `ANTHROPIC_API_KEY` olarak kullan ve `GEMINI_API_KEY`'i boş bırak (ya da `AI_PROVIDER=claude`).

### 2. Supabase projesi

1. <https://supabase.com> → **New project** (bölge olarak Frankfurt yakın olur).
2. **SQL Editor** → `supabase/migrations/0001_init.sql` dosyasının içeriğini yapıştır → **Run**.
3. **Project Settings → API** sayfasından şunları not et:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` anahtarı → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3. Google ile giriş

1. <https://console.cloud.google.com> → yeni proje → **APIs & Services → OAuth consent screen** → External, uygulama adı "Mochi English", kendi e-postanı test kullanıcısı olarak ekle.
2. **Credentials → Create credentials → OAuth client ID** → *Web application*.
   - **Authorized redirect URIs:** Supabase'te **Authentication → Providers → Google** sayfasında yazan *Callback URL* (ör. `https://xxxx.supabase.co/auth/v1/callback`).
3. Çıkan **Client ID** ve **Client secret**'ı Supabase'te **Authentication → Providers → Google** sayfasına gir ve Google'ı aç.

### 4. Bilgisayarda çalıştırma (isteğe bağlı)

`.env.example` dosyasını `.env.local` adıyla kopyala ve doldur:

```
GEMINI_API_KEY=...
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
ALLOWED_EMAILS=senin@gmail.com
DAILY_MESSAGE_LIMIT=200
```

Supabase'te **Authentication → URL Configuration → Redirect URLs** listesine `http://localhost:3000/auth/callback` ekle. Sonra:

```powershell
npm install
```

```powershell
npm run dev
```

<http://localhost:3000> adresini aç.

### 5. Vercel'e yayınlama

1. <https://vercel.com> → **Add New → Project** → GitHub'daki `languageasistant` reposunu seç.
2. **Environment Variables** kısmına 4. adımdaki değişkenleri gir → **Deploy**.
3. Yayın adresini (ör. `https://mochi-english.vercel.app`) Supabase'te **Authentication → URL Configuration**'a ekle:
   - **Site URL:** yayın adresi
   - **Redirect URLs:** `https://<yayın-adresi>/auth/callback`

`ALLOWED_EMAILS` listesinde olmayan biri Google ile giriş yapsa bile uygulamaya giremez; böylece API kredini sadece sen kullanırsın. Herkesin girebilmesi için `ALLOWED_EMAILS=*` yaz (her kullanıcı yine `DAILY_MESSAGE_LIMIT` ile sınırlı kalır).

---

## Uygulama gibi açmak

**Bilgisayarda:** pixel Mochi ikonlu, telefon boyutunda bir pencere olarak açılan masaüstü + Başlat menüsü kısayolu:

```powershell
powershell -ExecutionPolicy Bypass -File desktop\install-shortcut.ps1 -Url https://<yayın-adresi>
```

Chrome yoksa Edge kullanılır. İkon `desktop/mochi.ico` (`npm run icons` ile yeniden üretilir).

**Telefonda:** yayın adresini Chrome/Safari'de aç → **Ana ekrana ekle**. Mochi ikonuyla uygulama gibi açılır.

---

## Geliştirme

```powershell
npm test
```

```powershell
npm run build
```

- `npm run icons` — Mochi sprite'ından uygulama ikonlarını yeniden üretir.
- Kod yapısı: `lib/` iş mantığı (Claude çağrıları, puanlama, limit, seri), `components/` arayüz, `app/` sayfalar ve API route'ları.
- Tasarım ve plan: `docs/superpowers/`.

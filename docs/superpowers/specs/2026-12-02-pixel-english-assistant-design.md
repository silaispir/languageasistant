# Pixel İngilizce Asistan — Tasarım

Tarih: 2026-12-02
Durum: Taslak, onay bekliyor

## Amaç ve neden

Sıla için yazarak İngilizce **konuşma pratiği** yapabileceği kişisel bir asistan.
Asıl amaç sohbet pratiği. Seviye tespiti ve gramer testleri sohbeti destekleyen
yan parçalar. Asistan tatlı bir pixel karakter, arayüz de pastel pixel tarzında.
Uygulamayı açmak keyifli olsun ve her gün kısa kısa kullanılsın.

## Hedefler

- Yapay zekâ ile serbest, yazılı İngilizce sohbet.
- Sohbeti bölmeden hataları nazikçe düzeltmek: kısa bir not ve Türkçe açıklama.
- İlk açılışta seviye tespiti (A1–C2).
- Kişinin kendi hatalarından üretilen gramer testleri.
- İlerlemenin (seviye, hatalar, test sonuçları, sohbetler) telefon ve
  bilgisayar arasında senkron olması.
- Bilgisayarda kısayolla uygulama penceresi gibi açılması, telefonda tarayıcıdan
  rahat kullanılması.

## Hedef dışı

- Sesli konuşma (konuşma ve dinleme). Sadece yazı.
- İngilizce dışında diller.
- Çok kullanıcılı / sosyal özellikler, ödeme.
- Yerel mobil uygulama (App Store / Play Store).

## Olmaması gerekenler (çalışsa bile başarısızlık sayılır)

- Düzeltmelerin sohbeti bölmesi, her mesajda ders anlatır gibi uzun açıklamalar.
- Okul sınavı hissi. Seviye testi bile sohbet gibi hissettirmeli.
- Herkese açık bir giriş yüzünden yabancıların API kredisini harcaması.
- Pixel tarzın yarım kalması (normal bir sohbet uygulamasına pembe boya
  sürülmüş gibi görünmesi).

## Kısıtlar

- Yapay zekâ: Claude API. Anahtar yalnızca sunucuda tutulur, tarayıcıya asla
  gitmez.
- Maliyet düşük kalmalı (hedef aylık birkaç dolar).
- Barındırma: Vercel. Sıla'nın Lunadoku'su da orada.

## Seçilen yaklaşım ve diğerleri

1. **Web uygulaması + sunucu, Vercel'de (SEÇİLDİ).** Her cihazdan erişilir,
   kurulum gerekmez, anahtar sunucuda güvende kalır. Konuşma pratiğini her gün
   ve telefondan da yapabilmek için en uygun yol.
2. Masaüstü uygulaması (Electron, Pixel Pink gibi). Telefondan erişilemediği
   için elendi.
3. Yapay zekâsız, hazır içerikli uygulama. Gerçek sohbet olmadığı için asıl
   amaca ters, elendi.

## Sıla'nın verdiği kararlar

- Yazılı sohbet. Asıl amaç konuşma pratiği.
- Yaklaşım 1 (web + sunucu).
- Görünüm: **Pastel Pembe** taslağı (`.superpowers/mockups/stil-secenekleri.html`,
  seçenek A). Kalın koyu (#3a2340) çerçeveler, pembe ve lila zemin, sert pixel
  gölgeler, Press Start 2P (başlıklar ve düğmeler) ile VT323 (metin) yazı
  tipleri. Üstte karakter ve seviye rozeti, ortada sohbet, altta yazma kutusu.
- İlerleme her yerde aynı: giriş gerekir, veriler sunucuda saklanır.

## Claude'un önerdiği kararlar (Sıla düzeltebilir)

- **Karakter:** "Mochi" adında 16×16 pixel bir kedi (taslaktaki). Beklerken
  göz kırpma, yazarken "düşünme" ve doğru cevapta sevinme gibi 2–3 karelik
  küçük animasyonları olur.
- **Seviye tespiti, sohbet şeklinde:** Mochi yaklaşık 8 mesajlık kısa bir
  sohbet yapar, araya 6–8 çoktan seçmeli gramer sorusu serpiştirir (sohbet
  içinde kart olarak çıkar). Sonunda bir CEFR seviyesi ve 1–2 cümlelik Türkçe
  bir özet verir. Test istendiği zaman tekrarlanabilir.
- **Sohbet:** Mochi seviyeye uygun bir soruyla başlar. İstenirse üstte birkaç
  konu çipi olur (günlük hayat, seyahat, iş görüşmesi, film/dizi). Mochi
  seviyeye uygun kelime ve uzunlukta yazar.
- **Düzeltmeler:** Her kullanıcı mesajı için model, cevabın yanında yapılandırılmış
  bir düzeltme listesi döndürür: yanlış kısım, doğrusu, kısa Türkçe açıklama ve
  gramer kategorisi (ör. `past-simple`, `articles`, `prepositions`). Düzeltme,
  Mochi'nin cevabının altında sarı kesik çizgili bir notta gösterilir. Hata
  yoksa not çıkmaz. Mesaj başına en fazla 2 düzeltme gösterilir, en önemlileri
  seçilir.
- **Gramer testleri:** "Test" ekranı, kayıtlı hatalardan en sık görülen
  kategorileri seçer. Claude o kategorilerden ve kullanıcının kendi hatalı
  cümlelerinden esinlenerek 8 soruluk bir test üretir (çoktan seçmeli ve boşluk
  doldurma). Çoktan seçmeliler yerel olarak puanlanır, boşluk doldurmalar Claude
  ile kontrol edilir. Yanlış cevaplarda Türkçe açıklama gösterilir. Hiç hata
  kaydı yoksa test seviyeye göre genel konulardan üretilir.
- **Seviye güncellemesi:** Seviye yalnızca seviye testiyle değişir. Gramer
  testleri değiştirmez, ama iyi sonuçlarda "seviye testini tekrar dene" önerisi
  çıkar.
- **İlerleme ekranı:** Mevcut seviye, en sık yapılan 5 hata kategorisi, son test
  puanları ve kaç gün üst üste pratik yapıldığı (seri).
- **Erişim kısıtı:** Google ile giriş olur, ama yalnızca izin listesindeki
  e-postalar (ortam değişkeninde tutulur) kullanabilir. Ayrıca kişi başına günlük
  mesaj limiti olur (varsayılan 200) ki maliyet kontrolden çıkmasın.
- **Açıklama dili:** Düzeltme ve test açıklamaları Türkçe, sohbet İngilizce.

## Teknik tercihler (Claude'un kararı)

- **Next.js (App Router, TypeScript)**, Vercel'de. API anahtarı sunucu
  tarafındaki route handler'larda kullanılır.
- **Supabase:** Google ile giriş ve Postgres veritabanı tek yerde, ücretsiz
  katman yeterli.
- **Claude modeli:** `claude-haiku-5-5`, düşük maliyet ve hızlı cevap için.
  Seviye değerlendirmesi gibi ağır işler gerekirse daha güçlü bir modele
  geçilebilir. Cevaplar akış (stream) olarak gelir. Modele sohbetin son
  ~20 mesajı bağlam olarak gönderilir.
- **Pixel görseller:** Mochi kodla (grid → canvas) ya da küçük PNG sprite'larla
  çizilir, `image-rendering: pixelated`. Yazı tipleri sitenin kendi
  dosyalarından yüklenir (dışarıya bağımlı olmasın).
- **Mobil:** Tek sütunlu, telefona uygun düzen. PWA manifesti eklenir, böylece
  telefonda ana ekrana eklenebilir ve bilgisayarda uygulama penceresi gibi açılır.

## Veri (taslak)

- `profiles`: kullanıcı, mevcut seviye, seviye testi tarihi, seri bilgisi.
- `conversations` / `messages`: sohbetler ve mesajlar, mesajlara bağlı düzeltmeler.
- `mistakes`: kategori, yanlış metin, doğrusu, açıklama, tarih (testler bunu kullanır).
- `tests` / `test_answers`: üretilen testler, cevaplar, puan.

## Ekranlar

1. Giriş (pixel tarzında, "Google ile giriş").
2. İlk açılış: Mochi kendini tanıtır, seviye testi başlar.
3. Sohbet (ana ekran).
4. Gramer testi.
5. İlerleme.

Gezinme: alt kısımda üç pixel düğme (Sohbet / Test / İlerleme).

## Geliştiriciye bırakılanlar

- Prompt'ların tam metni ve yapılandırılmış çıktı şeması.
- Tablo kolonlarının ayrıntıları ve dizin yapısı.
- Mochi animasyonlarının kare kare çizimi (yukarıdaki stile uygun olmak şartıyla).
- Hata durumları (API hatası, limit doldu) için pixel tarzında mesajlar.

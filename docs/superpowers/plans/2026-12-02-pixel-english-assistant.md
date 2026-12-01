# Pixel İngilizce Asistan — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mochi adında pixel bir kedinin seninle yazılı İngilizce sohbet ettiği, seviyeni belirlediği ve hatalarından gramer testi ürettiği, Pastel Pembe pixel arayüzlü bir web uygulaması.

**Architecture:** Next.js (App Router) uygulaması Vercel'de çalışır. Claude çağrıları yalnızca sunucu tarafındaki route handler'larda yapılır. Supabase hem Google ile girişi hem de Postgres veritabanını sağlar. Saf iş mantığı (prompt kurma, puanlama, seri, limit, izin listesi) `lib/` altında, test edilebilir fonksiyonlar halinde durur. Claude'a giden her çağrı, testte sahte (fake) bir client verilebilsin diye client'ı parametre olarak alır.

**Tech Stack:** Next.js 15 + TypeScript, `@anthropic-ai/sdk` + `zod` (yapılandırılmış çıktı), `@supabase/supabase-js` + `@supabase/ssr`, Vitest + Testing Library, Vercel.

**Spec:** `docs/superpowers/specs/2026-12-02-pixel-english-assistant-design.md`

## Global Constraints

- Model: `claude-haiku-5-5` (Sıla tasarımda onayladı). Model adı tek bir sabitte durur: `lib/ai/client.ts` → `MODEL`.
- API anahtarı (`ANTHROPIC_API_KEY`) ve Supabase service key yalnızca sunucuda kullanılır. `NEXT_PUBLIC_` önekiyle asla açığa çıkmaz.
- Erişim: `ALLOWED_EMAILS` ortam değişkeni (virgülle ayrılmış). Listede olmayan giriş yapsa bile uygulamaya erişemez.
- Günlük mesaj limiti: `DAILY_MESSAGE_LIMIT`, varsayılan `200`. Gün sınırı Europe/Istanbul saat dilimine göre.
- Mesaj başına en fazla **2** düzeltme gösterilir.
- Seviyeler: `A1 | A2 | B1 | B2 | C1 | C2`.
- Seviye testi: yaklaşık **8** sohbet mesajı ve araya serpiştirilmiş **6–8** çoktan seçmeli soru.
- Gramer testi: **8** soru (çoktan seçmeli + boşluk doldurma).
- Bağlam: modele sohbetin son **20** mesajı gönderilir.
- Açıklamalar Türkçe, sohbet İngilizce.
- Görünüm: Pastel Pembe. Renkler `#3a2340` (çerçeve/metin), `#ffe9f2` (zemin), `#ffb3d1` (başlık), `#c9b8ff` (kullanıcı balonu), `#fff6c9` (düzeltme notu), `#ff7fb0` (düğme). Yazı tipleri Press Start 2P (başlık/düğme) ve VT323 (metin), `public/fonts/` altından yüklenir. Referans: `.superpowers/mockups/stil-secenekleri.html`, seçenek A.
- **Tasarımdan sapma (Claude'un kararı):** Sohbet cevapları stream edilmez. Cevap ve düzeltmeler tek bir yapılandırılmış JSON olarak gelir (`messages.parse` + zod). Beklerken Mochi'nin "düşünme" animasyonu oynar. Sebep: düzeltmelerin cevapla birlikte güvenilir şekilde gelmesi. Haiku hızlı olduğu için bekleme kısa.

## Review Focus

1. **Kullanıcı Türkçe ya da karışık yazarsa:** Mochi kızmaz. Kısa bir İngilizce karşılık önerir ve sohbete devam eder. Türkçe yazmak "hata" olarak kaydedilmez (Task 3 testi).
2. **Claude hatası, zaman aşımı ya da `stop_reason: "refusal"`:** Kullanıcının mesajı kaybolmaz, ekranda pixel tarzı bir hata ve "tekrar dene" düğmesi çıkar, kota düşülmez (Task 4 testi).
3. **Çok uzun mesaj:** 1000 karakter üstü istemcide engellenir, sunucuda da 400 döner (Task 4 testi).
4. **Günlük limit doldu:** Sunucu 429 döner, Mochi "yarın görüşürüz" der, mesaj kutusu kapanır (Task 4 testi).
5. **Seri hesabı gece yarısı civarında:** Europe/Istanbul'a göre hesaplanır. UTC'de gün değişse bile İstanbul'da aynı günse seri bozulmaz (Task 8 testi).

---

### Task 1: Proje iskeleti, pixel tema ve Mochi

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `vitest.setup.ts`, `.env.example`
- Create: `app/layout.tsx`, `app/globals.css`, `public/fonts/PressStart2P-Regular.ttf`, `public/fonts/VT323-Regular.ttf`
- Create: `components/pixel/PixelBox.tsx`, `components/pixel/PixelButton.tsx`
- Create: `components/mochi/sprites.ts`, `components/mochi/Mochi.tsx`
- Test: `components/mochi/sprites.test.ts`, `components/mochi/Mochi.test.tsx`

**Interfaces:**
- Produces:
  - `type MochiMood = "idle" | "blink" | "thinking" | "happy"`
  - `SPRITES: Record<MochiMood, string[]>`: 16 satır × 16 karakterlik ızgaralar, maketteki kedi `idle` olarak kullanılır.
  - `PALETTE: Record<string, string>`: maketteki `a` paleti.
  - `<Mochi mood={MochiMood} scale={number} />`: canvas çizer. `idle` modunda ~4 saniyede bir `blink` karesine geçer.
  - `<PixelBox variant="panel" | "bubble-bot" | "bubble-me" | "note">` ve `<PixelButton>`.
  - `globals.css`: renk değişkenleri `--ink`, `--bg`, `--head`, `--me`, `--note`, `--accent`.

- [ ] **Step 1:** `npx create-next-app@latest . --ts --app --eslint --no-tailwind --src-dir=false --import-alias "@/*"` komutunu çalıştır. Sonra `npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom` ile test araçlarını kur ve `"test": "vitest run"` script'ini ekle. İki yazı tipini Google Fonts'tan indirip `public/fonts/` altına koy (OFL lisanslı).
- [ ] **Step 2: Failing test yaz:** `sprites.test.ts` dosyasında `it("every sprite is 16x16 and uses only palette keys")` testi olsun: her `SPRITES[mood]` için `length === 16`, her satır `length === 16` ve her karakter `"."` ya da `PALETTE` içindeki bir anahtar olmalı. `Mochi.test.tsx` dosyasında `it("renders a canvas sized 16*scale")` testi olsun: `scale={3}` verildiğinde canvas `width === 48` olmalı.
- [ ] **Step 3:** `npm test` çalıştır. Beklenen: modüller bulunamadığı için FAIL.
- [ ] **Step 4:** `sprites.ts`, `Mochi.tsx`, `PixelBox`, `PixelButton` ve `globals.css` dosyalarını yaz. `@font-face` tanımları yerel dosyaları göstersin, `image-rendering: pixelated` olsun. Görsel stil maketteki `.a` sınıflarıyla birebir aynı olsun.
- [ ] **Step 5:** `npm test` ile testler geçmeli (PASS). `npm run dev` çalıştırıp `/` sayfasında Mochi'nin göründüğünü tarayıcıda kontrol et.
- [ ] **Step 6: Commit:** `feat: scaffold app with pixel theme and Mochi sprite`

### Task 2: Supabase şeması, Google girişi ve izin listesi

**Files:**
- Create: `supabase/migrations/0001_init.sql`
- Create: `lib/supabase/server.ts`, `lib/supabase/client.ts`, `middleware.ts`
- Create: `lib/auth/allowlist.ts`, `app/login/page.tsx`, `app/auth/callback/route.ts`
- Test: `lib/auth/allowlist.test.ts`

**Interfaces:**
- Produces:
  - `isAllowedEmail(email: string | null | undefined, allowList: string): boolean`: büyük/küçük harf ve boşlukları yok sayar.
  - `createServerSupabase(): SupabaseClient` (oturum çerezli) ve `createBrowserSupabase()`.
  - `middleware.ts`: oturumu olmayanı `/login` sayfasına, izin listesinde olmayanı `/login?denied=1` sayfasına yönlendirir.
  - Tablolar (hepsinde RLS: `user_id = auth.uid()`):
    - `profiles(user_id uuid pk, level text null, level_tested_at timestamptz null, created_at)`
    - `messages(id bigserial, user_id, role text check in ('user','assistant'), content text, corrections jsonb default '[]', kind text default 'chat' check in ('chat','placement'), created_at)`
    - `mistakes(id bigserial, user_id, category text, wrong text, correct text, explanation_tr text, created_at)`
    - `tests(id uuid, user_id, kind text check in ('placement','grammar'), questions jsonb, answers jsonb null, score int null, created_at, completed_at null)`
    - `usage_daily(user_id, day date, count int, primary key(user_id, day))`
    - `practice_days(user_id, day date, primary key(user_id, day))`

- [ ] **Step 1: Failing test yaz:** `isAllowedEmail` için şu durumlar test edilsin:
  - `isAllowedEmail("Sila@Gmail.com", "sila@gmail.com, x@y.com") === true`
  - `isAllowedEmail("a@b.com", "sila@gmail.com") === false`
  - `isAllowedEmail(undefined, "sila@gmail.com") === false`
  - `isAllowedEmail("a@b.com", "") === false`
- [ ] **Step 2:** `npm test -- allowlist` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** `allowlist.ts`, Supabase client'ları, middleware, login sayfası ("Google ile giriş" PixelButton'ı, `denied=1` geldiğinde Türkçe bir uyarı) ve OAuth callback'ini yaz. SQL migration dosyasını yaz.
- [ ] **Step 4:** `npm test` ile testler geçmeli (PASS).
- [ ] **Step 5 (manuel, Sıla'nın hesaplarıyla):** Supabase'te Google provider'ı aç, migration'ı SQL editöründe çalıştır, `.env.local` dosyasını doldur. Sonra iki şeyi doğrula: Google ile girişin çalıştığını ve izin listesi dışındaki bir hesabın reddedildiğini. Bu adımlar README'de (Task 9) yazılı olacak.
- [ ] **Step 6: Commit:** `feat: add Supabase schema, Google login and email allowlist`

### Task 3: Claude sohbet çekirdeği

**Files:**
- Create: `lib/ai/client.ts`, `lib/ai/schemas.ts`, `lib/ai/prompts.ts`, `lib/ai/chat.ts`
- Test: `lib/ai/prompts.test.ts`, `lib/ai/chat.test.ts`

**Interfaces:**
- Produces:
  - `MODEL = "claude-haiku-5-5"`, `getAnthropic(): Anthropic` (tekil örnek).
  - `type Level = "A1"|"A2"|"B1"|"B2"|"C1"|"C2"`
  - `CorrectionSchema = z.object({ wrong: z.string(), correct: z.string(), explanation_tr: z.string(), category: z.string() })`
  - `ChatTurnSchema = z.object({ reply: z.string(), corrections: z.array(CorrectionSchema) })`
  - `type Correction`, `type ChatTurn` (zod'dan türetilir).
  - `buildChatSystemPrompt(level: Level | null, topic?: string): string`
  - `trimHistory(history: MessageParam[], max = 20): MessageParam[]`
  - `chatTurn(client: Anthropic, args: { history: MessageParam[]; level: Level | null; topic?: string }): Promise<ChatTurn>`: `client.messages.parse` ile `output_config: { format: zodOutputFormat(ChatTurnSchema), effort: "low" }` ve `max_tokens: 2000` kullanır. `stop_reason === "refusal"` gelirse ya da `parsed_output` null ise `AiError` fırlatır. En fazla 2 düzeltme döndürür.
  - `class AiError extends Error { kind: "refusal" | "parse" | "api" }`
- Kategori slug'ları (prompt'ta liste olarak verilir, model bunlardan birini seçer): `past-simple, present-perfect, present-simple, future, articles, prepositions, plurals, word-order, subject-verb-agreement, comparatives, conditionals, modals, vocabulary, spelling, other`. Bu liste `schemas.ts` içinde `CATEGORIES` sabiti olarak durur.

- [ ] **Step 1: Failing test yaz:**
  - `buildChatSystemPrompt("B1")` sonucu `"B1"` içermeli, Türkçe açıklama kuralını içermeli ve her kategori slug'ını içermeli.
  - `buildChatSystemPrompt(null)` sonucu "seviye bilinmiyor, basit İngilizce kullan" yönergesini içermeli.
  - Prompt, kullanıcının Türkçe yazdığı durumu açıkça ele almalı: "Türkçe yazarsa düzeltme olarak kaydetme, İngilizce karşılığını reply içinde nazikçe öner" (Review Focus 1).
  - `trimHistory` 25 mesajdan son 20'yi döndürmeli. Dönen dizinin ilk mesajı `role: "user"` olmalı (gerekirse bir mesaj daha atılır).
  - `chatTurn` için sahte client testleri:
    - `parsed_output` 3 düzeltme içerirse sonuç 2 düzeltme içermeli.
    - `stop_reason: "refusal"` ise `AiError` ve `kind === "refusal"` olmalı.
    - `parsed_output: null` ise `kind === "parse"` olmalı.
- [ ] **Step 2:** `npm test -- lib/ai` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** Dosyaları yaz. Sistem prompt'unun içeriği:
  - Mochi'nin kişiliği: tatlı, meraklı, kısa yazan bir kedi.
  - Seviyeye uygun kelime ve uzunluk.
  - Her cevabın bir soruyla bitmesi.
  - Düzeltme kuralları: en önemli en fazla 2 hata, her biri için kısa bir Türkçe açıklama.
- [ ] **Step 4:** `npm test` ile testler geçmeli (PASS).
- [ ] **Step 5: Commit:** `feat: add Claude chat core with structured corrections`

### Task 4: Sohbet API'si, kota ve kayıt

**Files:**
- Create: `lib/usage/limit.ts`, `lib/chat/validate.ts`, `app/api/chat/route.ts`
- Test: `lib/usage/limit.test.ts`, `lib/chat/validate.test.ts`, `app/api/chat/route.test.ts`

**Interfaces:**
- Consumes: `chatTurn`, `AiError`, `getAnthropic` (Task 3). `createServerSupabase`, `isAllowedEmail` (Task 2).
- Produces:
  - `istanbulDay(now: Date): string`: `"YYYY-MM-DD"` formatında, Europe/Istanbul saat dilimine göre.
  - `isOverLimit(count: number, limit: number): boolean`
  - `validateMessage(text: string): { ok: true; text: string } | { ok: false; error: "empty" | "too_long" }`: metni trim eder, en fazla 1000 karakter kabul eder.
  - `POST /api/chat` body `{ text: string; topic?: string }` → `200 { reply, corrections }` | `400 { error }` | `401` | `429 { error: "daily_limit" }` | `502 { error: "ai_failed" }`.
  - Başarılı bir istekte sırasıyla şunlar yapılır:
    1. Kullanıcı mesajı ve asistan cevabı (düzeltmeleriyle) `messages` tablosuna yazılır.
    2. Her düzeltme `mistakes` tablosuna bir satır olarak eklenir.
    3. `usage_daily.count` 1 artar.
    4. Bugünün `practice_days` satırı eklenir (`upsert`).
  - Başarısız bir istekte hiçbir şey yazılmaz.
  - Route mantığı test edilebilsin diye `handleChat(deps: { supabase, anthropic, now: Date, limit: number }, userId: string, body: unknown): Promise<{ status: number; json: unknown }>` olarak ayrılır. `route.ts` sadece bunu çağırır.

- [ ] **Step 1: Failing test yaz:**
  - `istanbulDay(new Date("2026-12-01T22:30:00Z")) === "2026-12-02"`
  - `isOverLimit(200, 200) === true`, `isOverLimit(199, 200) === false`
  - `validateMessage("   ")` sonucu `error: "empty"` olmalı.
  - `validateMessage("a".repeat(1001))` sonucu `error: "too_long"` olmalı.
  - `handleChat` için sahte supabase ve anthropic ile testler:
    - Kota dolduysa → 429, Claude çağrılmaz.
    - Claude `AiError` fırlatırsa → 502 ve `messages`, `usage_daily` tablolarına insert/upsert çağrılmaz (Review Focus 2).
    - Başarılı istekte → 200, iki mesaj insert edilir ve her düzeltme için bir `mistakes` satırı eklenir.
- [ ] **Step 2:** `npm test -- usage chat` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** Kodu yaz. Geçmiş, `messages` tablosundan `kind='chat'` olan son 20 kayıt olarak okunur. `topic` alanı sistem prompt'una geçer.
- [ ] **Step 4:** `npm test` ile testler geçmeli (PASS).
- [ ] **Step 5: Commit:** `feat: add chat API with daily limit and persistence`

### Task 5: Sohbet ekranı

**Files:**
- Create: `app/(app)/layout.tsx` (üst bar ve alt gezinme), `app/(app)/chat/page.tsx`, `components/chat/ChatView.tsx`, `components/chat/MessageBubble.tsx`, `components/chat/CorrectionNote.tsx`, `components/chat/TopicChips.tsx`, `components/nav/BottomNav.tsx`
- Test: `components/chat/ChatView.test.tsx`

**Interfaces:**
- Consumes: `POST /api/chat` (Task 4), `<Mochi>` ve `<PixelBox>` (Task 1), `Correction` (Task 3).
- Produces: `<ChatView initialMessages={UiMessage[]} level={Level | null} />`. `type UiMessage = { role: "user" | "assistant"; content: string; corrections: Correction[] }`.
- Davranış:
  - Gönderince mesaj hemen ekranda görünür ve Mochi `thinking` moduna geçer.
  - Cevap gelince `happy` modu ~1 saniye oynar, sonra `idle` moduna döner.
  - Düzeltmeler cevabın altında `CorrectionNote` içinde gösterilir: ~~wrong~~ → **correct**, altında açıklama.
  - 429 gelirse yazma kutusu kapanır ve Mochi "Bugünlük bu kadar, yarın görüşürüz! ✿" der.
  - 502 gelirse "Mochi'nin bağlantısı koptu" notu ve "Tekrar dene" düğmesi çıkar. Kullanıcının mesajı ekranda kalır.
  - Sayaç 1000 karakteri geçince gönder düğmesi kapanır.
  - Alt gezinmede üç düğme var: Sohbet / Test / İlerleme. Üst barda Mochi, "Mochi" yazısı ve seviye rozeti durur (seviye yoksa "?").

- [ ] **Step 1: Failing test yaz** (`fetch` mock'lanır):
  - `it("shows corrections under the assistant reply")`: mock iki düzeltme döner ve ekranda iki `CorrectionNote` görünür.
  - `it("keeps the user message and shows retry on 502")`
  - `it("disables input on 429")`
  - `it("disables send above 1000 chars")`
- [ ] **Step 2:** `npm test -- ChatView` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** Bileşenleri yaz. Sayfa sunucuda son 50 `chat` mesajını ve profili okur. Profilde `level` null ise `/placement` sayfasına yönlendirir.
- [ ] **Step 4:** `npm test` ile testler geçmeli (PASS). Telefon (375px) ve masaüstü genişliğinde tarayıcıda gerçek bir sohbet yaparak kontrol et.
- [ ] **Step 5: Commit:** `feat: add pixel chat screen`

### Task 6: Seviye tespiti

**Files:**
- Create: `lib/placement/flow.ts`, `lib/ai/placement.ts`, `app/api/placement/route.ts`, `app/(app)/placement/page.tsx`, `components/placement/PlacementView.tsx`, `components/placement/QuestionCard.tsx`
- Test: `lib/placement/flow.test.ts`, `lib/ai/placement.test.ts`

**Interfaces:**
- Consumes: `getAnthropic`, `MODEL`, `Level`, `AiError` (Task 3). `<PixelBox>` ve `<Mochi>` (Task 1).
- Produces:
  - `McqSchema = z.object({ prompt: z.string(), options: z.array(z.string()).length(4), answerIndex: z.number().int().min(0).max(3), category: z.string() })`
  - `generatePlacementQuestions(client): Promise<Mcq[]>`: A1'den C1'e zorlaşan 7 soru üretir.
  - `type PlacementStep = { type: "chat" } | { type: "mcq"; index: number } | { type: "done" }`
  - `placementPlan(): PlacementStep[]`: 8 chat adımı ve 7 mcq adımı, sabit sıra: `chat, chat, mcq, chat, mcq, chat, mcq, chat, mcq, chat, mcq, chat, mcq, chat, mcq, done`.
  - `PlacementResultSchema = z.object({ level: z.enum([...LEVELS]), summary_tr: z.string() })`
  - `evaluatePlacement(client, args: { transcript: MessageParam[]; mcq: { question: Mcq; chosen: number }[] }): Promise<PlacementResult>`: effort `"medium"` kullanır.
  - API çağrıları:
    - `POST /api/placement` `{ action: "start" }` → `{ testId, questions }`. Sorular `tests` tablosuna `kind='placement'` olarak yazılır.
    - `{ action: "chat", text }` → sohbet sırası. `chatTurn` aynen kullanılır, mesajlar `kind='placement'` olarak kaydedilir, düzeltmeler gösterilir ama `mistakes` tablosuna yazılmaz.
    - `{ action: "finish", testId, answers }` → `evaluatePlacement` çağrılır, `profiles.level` ve `level_tested_at` güncellenir, `{ level, summary_tr }` döner.
  - Placement'taki chat çağrıları da günlük kotaya sayılır.

- [ ] **Step 1: Failing test yaz:**
  - `placementPlan()` içinde tam 8 `chat` ve 7 `mcq` adımı olmalı, son adım `done` olmalı ve mcq indeksleri 0..6 sırayla gelmeli.
  - Sahte client ile `evaluatePlacement` sonucu `{level:"B1", summary_tr:"..."}` olarak dönmeli.
  - Geçersiz bir `level` gelirse `AiError("parse")` fırlatılmalı.
- [ ] **Step 2:** `npm test -- placement` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** Kodu ve ekranı yaz.
  - Mochi kendini tanıtır: "Hi! I'm Mochi 🐾 Let's chat a little so I can learn your level."
  - Çoktan seçmeli sorular sohbetin içinde `QuestionCard` olarak çıkar: dört PixelButton, seçilince kilitlenir. Doğru ya da yanlış olduğu gösterilmez, test hissi oluşmasın diye.
  - Sonunda büyük bir seviye rozeti, Türkçe özet ve "Sohbete başla" düğmesi gösterilir.
  - İlerleme ekranından "Seviye testini tekrar et" ile yeniden başlatılabilir.
- [ ] **Step 4:** `npm test` ile testler geçmeli (PASS). Tarayıcıda baştan sona bir seviye testi yap, `profiles.level` değerinin yazıldığını doğrula.
- [ ] **Step 5: Commit:** `feat: add conversational placement test`

### Task 7: Gramer testleri

**Files:**
- Create: `lib/grammar/pick.ts`, `lib/grammar/grade.ts`, `lib/ai/grammar.ts`, `app/api/grammar/route.ts`, `app/(app)/test/page.tsx`, `components/grammar/GrammarTestView.tsx`
- Test: `lib/grammar/pick.test.ts`, `lib/grammar/grade.test.ts`, `lib/ai/grammar.test.ts`

**Interfaces:**
- Consumes: `McqSchema` (Task 6), `CATEGORIES`, `Level`, `AiError`, `getAnthropic` (Task 3).
- Produces:
  - `pickTopCategories(mistakes: { category: string; created_at: string }[], now: Date, n = 3): string[]`: son 14 güne bakar, frekansa göre sıralar, eşitlikte en yeni olanı öne alır. Hiç hata yoksa `[]` döner.
  - `GapSchema = z.object({ type: z.literal("gap"), sentence: z.string() /* "___" içerir */, answer: z.string(), category: z.string(), explanation_tr: z.string() })`
  - `GrammarQuestion = (Mcq & { type: "mcq"; explanation_tr: string }) | Gap`
  - `generateGrammarTest(client, args: { level: Level; categories: string[]; examples: { wrong: string; correct: string }[] }): Promise<GrammarQuestion[]>`: tam 8 soru üretir, en az 3'ü boşluk doldurma olur. `categories` boşsa seviyeye göre genel konulardan üretir.
  - `gradeMcq(q, chosen: number): boolean`
  - `normalizeGap(s: string): string`: küçük harfe çevirir, trim eder, birden fazla boşluğu teke indirir, sondaki noktalamayı atar.
  - `gradeGapLocal(q, answer): boolean | "ask_ai"`: normalize edilmiş hali eşitse `true`, değilse `"ask_ai"`.
  - `judgeGaps(client, items: { sentence, expected, given }[]): Promise<boolean[]>`: tek bir çağrıda toplu değerlendirme yapar.
  - `shouldSuggestRetest(score: number, total: number): boolean`: `score / total >= 0.875` (8 sorudan 7 ve üstü).
  - API çağrıları:
    - `POST /api/grammar` `{ action: "create" }` → `{ testId, questions }`. Cevaplar istemciye gönderilmez, istemci sadece soruları görür.
    - `{ action: "submit", testId, answers }` → `{ results: { correct: boolean; explanation_tr: string; expected: string }[], score, suggestRetest }`.
  - Gramer testleri `profiles.level` değerini değiştirmez.

- [ ] **Step 1: Failing test yaz:**
  - `pickTopCategories`: içinde 4× `articles`, 2× `past-simple` ve 20 gün önceki 5× `modals` olan veriyle sonuç `["articles","past-simple"]` olmalı. Boş liste için sonuç `[]` olmalı.
  - `normalizeGap(" Went. ") === "went"`.
  - `gradeGapLocal({answer:"went"}, "WENT")` sonucu `true`, `"go"` için `"ask_ai"` olmalı.
  - `shouldSuggestRetest(7, 8) === true`, `shouldSuggestRetest(6, 8) === false`.
  - Sahte client ile `generateGrammarTest`: model 7 soru döndürürse `AiError("parse")` fırlatılmalı (tam 8 şartı).
- [ ] **Step 2:** `npm test -- grammar` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** Kodu ve ekranı yaz.
  - Soruların üstünde "Bu test şunlardan geliyor: articles, past simple" etiketi olur. Hiç hata kaydı yoksa "Seviyene göre genel test" yazar.
  - Sorular tek tek gösterilir, sonunda bir sonuç ekranı gelir: her yanlış için doğrusu ve Türkçe açıklaması.
  - `suggestRetest` true ise "Seviye testini tekrar denemek ister misin?" düğmesi çıkar.
- [ ] **Step 4:** `npm test` ile testler geçmeli (PASS). Tarayıcıda birkaç bilerek yanlış yapılmış sohbetten sonra test oluştur ve kategorilerin doğru geldiğini kontrol et.
- [ ] **Step 5: Commit:** `feat: add grammar tests generated from mistakes`

### Task 8: İlerleme ekranı

**Files:**
- Create: `lib/progress/streak.ts`, `app/(app)/progress/page.tsx`, `components/progress/ProgressView.tsx`
- Test: `lib/progress/streak.test.ts`

**Interfaces:**
- Consumes: `istanbulDay` (Task 4), `profiles`, `mistakes`, `tests` ve `practice_days` tabloları (Task 2).
- Produces: `computeStreak(days: string[], today: string): number`. Bugün ya da dün pratik yapıldıysa geriye doğru kesintisiz gün sayısını döndürür. İkisi de yoksa `0` döner.
- Ekranda şunlar gösterilir:
  - Seviye rozeti ve test tarihi.
  - Seri ("🔥 5 gün").
  - En sık 5 hata kategorisi (pixel çubuklar).
  - Son 5 gramer testinin puanı.
  - "Seviye testini tekrar et" düğmesi (`/placement` sayfasına gider).

- [ ] **Step 1: Failing test yaz:**
  - `computeStreak(["2026-12-01","2026-12-02"], "2026-12-02") === 2`
  - `computeStreak(["2026-11-30","2026-12-01"], "2026-12-02") === 2` (dün yapıldı, seri sürüyor)
  - `computeStreak(["2026-11-29"], "2026-12-02") === 0`
  - `computeStreak([], "2026-12-02") === 0`
  - Review Focus 5: `today` her zaman `istanbulDay(now)` ile hesaplanır. `istanbulDay` testi Task 4'te zaten var. Burada bir test daha eklenir: `computeStreak([istanbulDay(new Date("2026-12-01T21:30:00Z"))], istanbulDay(new Date("2026-12-01T22:30:00Z")))` sonucu `1` olmalı.
- [ ] **Step 2:** `npm test -- streak` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** Kodu ve ekranı yaz.
- [ ] **Step 4:** `npm test` ile testler geçmeli (PASS). Ekranı tarayıcıda kontrol et.
- [ ] **Step 5: Commit:** `feat: add progress screen with streak`

### Task 9: PWA, kurulum rehberi ve yayına alma

**Files:**
- Create: `app/manifest.ts`, `public/icons/icon-192.png`, `public/icons/icon-512.png` (Mochi sprite'ından üretilir), `README.md`
- Modify: `.env.example`

**Interfaces:**
- Produces: `manifest.ts` içinde `name: "Mochi English"`, `display: "standalone"`, `background_color: "#ffe9f2"`, `theme_color: "#ffb3d1"` ve iki ikon.

- [ ] **Step 1:** Manifest'i yaz. İkonları, Mochi grid'ini ölçekleyerek PNG'ye yazan küçük bir script ile üret: `scripts/make-icons.ts`, `npx tsx` ile çalıştırılır.
- [ ] **Step 2:** `README.md` dosyasına Türkçe kurulum rehberini yaz:
  1. Anthropic Console'dan API anahtarı al.
  2. Supabase projesi aç, `0001_init.sql` dosyasını çalıştır, Google provider'ı aç (Google Cloud'da OAuth client oluşturma adımlarıyla birlikte).
  3. Vercel'e repoyu bağla ve ortam değişkenlerini gir: `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ALLOWED_EMAILS`, `DAILY_MESSAGE_LIMIT`.
  4. Supabase'teki redirect URL'ye Vercel adresini ekle.
  5. Masaüstü kısayolu için: `chrome.exe --app=<adres> --window-size=430,860` (Lunadoku'daki gibi).
  6. Telefonda: tarayıcıda "Ana ekrana ekle".
- [ ] **Step 3:** `npm run build` ve `npm test` çalıştır. Beklenen: build hatasız tamamlanır, testler PASS.
- [ ] **Step 4 (Sıla ile birlikte):** Vercel'e deploy et. Yayındaki adreste giriş, seviye testi, sohbet, gramer testi ve ilerleme akışını baştan sona dene. Telefondan da aç.
- [ ] **Step 5: Commit:** `feat: add PWA manifest and setup guide`

# Veri Bilimi Atölyesi

Kamu çalışanlarının veri bilimine ilk adımı atabilmesi için tasarlanmış bir öğrenme ve etkinlik keşif platformu.

🔗 **Canlı site:** https://veri-bilimi-atolyesi.netlify.app/

> İstanbul Büyükşehir Belediyesi Tech Istanbul **"AI Destekli Web Uygulaması Geliştirme Atölyesi"** (14 Ekim – 4 Kasım 2026) kapsamında geliştirildi.

## Özellikler

- **Konuya göre keşif:** Python, R, SQL, Yapay Zekâ, Deep Learning, Power BI gibi konularla çoklu etkinlik filtreleme
- **Etkinlik detayları:** tarih, biçim, süre ve düzey bilgileriyle açılan detay pencereleri
- **Kullanıcı hesabı:** kayıt olma, giriş yapma, şifre sıfırlama
- **Bootcamp takip paneli:** kullanıcının başvurduğu / devam ettiği / mezun olduğu bootcamp'leri kaydedip durumunu güncelleyebilmesi

> Not: Sitedeki etkinlik kartları keşif deneyimini göstermek için hazırlanmış örneklerdir; resmî duyuru değildir.

## Kullanılan Teknolojiler

| Katman | Teknoloji |
|---|---|
| Ön yüz | React, TypeScript, Vite |
| Sunucu (API) | Node.js, Express 5 |
| Veritabanı | PostgreSQL (Supabase), Drizzle ORM |
| Doğrulama | Zod, OpenAPI (Orval ile kod üretimi) |
| Yayın | Netlify |
| Geliştirme | Replit, yapay zekâ destekli geliştirme |

## Proje Yapısı

```
artifacts/
  veri-bilimi-atolyesi/   → Web sitesi (React ön yüz, takip sayfası)
  api-server/             → Express API (kimlik doğrulama, bootcamp kayıtları)
lib/
  db/                     → Veritabanı şeması (Drizzle)
  api-spec/               → OpenAPI tanımı
  api-zod/, api-client-react/ → Otomatik üretilen tipler ve istemci
supabase/
  bootcamp-tracking.sql   → Takip tablosunu oluşturan SQL
```

## Yerelde Çalıştırma

```bash
pnpm install
pnpm --filter @workspace/api-server run dev
```

Gerekli ortam değişkenleri (`.env` dosyası GitHub'a yüklenmez):

- `DATABASE_URL` — PostgreSQL bağlantı adresi
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Supabase bağlantısı
- `SESSION_SECRET` — oturum şifreleme anahtarı

## Geliştiren

**Simge Afşin** — Mersin Üniversitesi Bilgisayar Mühendisliği öğrencisi

# llinktr.com — Cloudflare Workers + D1 Sürümü

**llinktr.com**, %100 ücretsiz, filigransız ve reklamsız **Bio-Link, Bento Grid Vitrin, Akıllı Link Kısaltıcı, Vektörel SVG QR Stüdyo ve Süper Admin (`/admin31`)** platformunun **Cloudflare Workers + Cloudflare D1 (SQLite) + Workers Static Assets** üzerine taşınmış sunucusuz (serverless) sürümüdür. Kredi kartı doğrulaması veya R2 gerektirmez.

## Özellikler

- **Üye & Yetki Mimarisi:** Web Crypto API (`PBKDF2-SHA512` 100.000 iterasyon + benzersiz salt, `HMAC-SHA256` imzalı `HttpOnly; SameSite=Lax` oturum çerezleri, CSRF token ve sabit zamanlı doğrulama).
- **10 Sayfa / 50 Blok Limiti:** Her üye en fazla 10 bağımsız Bio-Link sayfası ve sayfa başına 50 modüler blok oluşturabilir.
- **Tam Modüler Blok Kütüphanesi:**
  - Akıllı URL Algılama (Trendyol, Shopier, Hepsiburada, YouTube, Instagram, Google Haritalar vb.)
  - Çoklu veya tekli interaktif **Leaflet + OpenStreetMap** harita pinleri & özel renkler
  - Kaydırmalı / 2×2 **Görsel Galeri** (ok konumları ve 3/5/10 sn otomatik oynatma)
  - Yuvarlak Sosyal Medya İkon Barı (üst/alt ve sayfa içi `social_row`, telefon + WhatsApp dahil)
  - 67+ hazır tema (Düz, Desenli, Fotoğraflı) + Kullanıcı Özel Tema Oluşturucu + Özel CSS
- **R2 Olmadan Görsel Yükleme:** `POST /api/media/upload` uç noktası `/static/` hazır galeri ve harici `https://` bağlantılarına ek olarak **250 KB'a kadar sıkıştırılmış görselleri** güvenli Base64 Data URL olarak D1 `user_uploads` tablosunda saklar.
- **Araçlar & İçerik:** Link Kısaltıcı (`/kisaltici`, `/s/:code`), Vektörel SVG QR Stüdyo (`/qr`, `/@slug/qr.svg`), Blog, Görsel Yardım Merkezi, İletişim Formu ve Süper Admin Konsolu (`/admin31`).

## Yerel Geliştirme

```bash
npm install
npx wrangler d1 execute llinktr-db --local --file=./schema-d1.sql
npx wrangler dev --port 8787 --local
```

Tarayıcıda açın: `http://127.0.0.1:8787`

- **Demo Üye:** `selin@llinktr.com` / `Demo!123456`
- **Admin31 Girişi (`/admin31/giris`):** `mizancii31@gmail.com` / `ADMIN_PASSWORD` ortam değişkeni (yerelde varsayılan `admin3131`)

## GitHub & Cloudflare Canlı Yayın

Detaylı adım adım rehber için [CLOUDFLARE_YAYIN_REHBERI.md](CLOUDFLARE_YAYIN_REHBERI.md) dosyasını okuyun:
1. GitHub'a yüklemek için **`github_yukle.bat`** dosyasını çalıştırın.
2. Cloudflare Dashboard'dan GitHub deponuzu bağlayıp D1 (`DB`) + `SESSION_SECRET` / `ADMIN_PASSWORD` ayarlarını tanımlayın.

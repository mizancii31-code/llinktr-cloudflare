/**
 * llinktr.com — Cloudflare Workers + D1 Full-Stack Fetch Handler
 * Zero-cost edge runtime replacing FastAPI + local SQLite with Web Crypto + D1 + Assets.
 */

import {
  ALLOWED_BG_EFFECTS,
  ALLOWED_HEADER_STYLES,
  BLOCK_TYPE_LABELS,
  COLOR_HARMONIES,
  COMMERCE_PRESETS,
  FONT_PAIRINGS,
  SOCIAL_PLATFORMS,
  THEME_CATEGORIES,
} from "./data.js";
import {
  clientIpHash,
  createSessionToken,
  hashPassword,
  makeSessionCookieHeader,
  normalizeEmail,
  normalizeShortCode,
  normalizeSlug,
  normalizeUsername,
  parseCookies,
  randomHex,
  RESERVED_SLUGS,
  sanitizeCustomCss,
  SESSION_COOKIE_NAME,
  timingSafeEqual,
  utcNowIso,
  validateAssetOrImageUrl,
  validateHexColor,
  validateSafeUrl,
  verifyPassword,
  verifySameOrigin,
  verifySessionToken,
} from "./crypto.js";
import {
  DEFAULT_HOME_SETTINGS,
  detectUrlPreset,
  ensureSeeded,
  listAllThemes,
  parseBlockRow,
  parsePageRow,
  recordAudit,
  resolvePageTheme,
  TR_CITIES,
} from "./db.js";
import {
  parseMapEmbed,
  parseMapLocations,
  parseVideoEmbed,
  resolveMapLocation,
  resolveMapLocations,
  resolveShortMapUrl,
  validatePinColor,
} from "./embeds.js";
import { generateQrSvg } from "./qr.js";
import {
  renderAboutPage,
  renderAdminConsolePage,
  renderAdminLoginPage,
  renderAuthPage,
  renderBlogDetailPage,
  renderBlogListPage,
  renderBuilderPage,
  renderContactPage,
  renderDashboardPage,
  renderHelpDetailPage,
  renderHelpListPage,
  renderLandingPage,
  renderLegalPage,
  renderNotFoundPage,
  renderPublicProfilePage,
  renderQrToolsPage,
  renderShortenerToolsPage,
} from "./views.js";

const MAX_PAGES_PER_USER = 10;
const MAX_BLOCKS_PER_PAGE = 50;
const MAX_UPLOAD_RAW_BYTES = 250 * 1024; // 250 KB free D1-compatible Data URL upload limit (browser auto-compresses up to 20 MB down to <= 250 KB)

const FONT_PAIR_IDS = new Set(FONT_PAIRINGS.map((f) => f.id));
const ALLOWED_BUTTON_STYLES = new Set(["", "solid", "glass", "outline", "neon", "brutal"]);
const ALLOWED_RADIUS = new Set(["rounded", "pill", "sharp"]);
const ALLOWED_LAYOUTS = new Set(["list", "bento"]);
const THEME_ID_RE = /^[a-z0-9_]{3,48}$/;

const GALLERY_IMAGES = [
  ["avatar-selin.jpg", "Stüdyo Portre"],
  ["avatar-kaan.jpg", "Geliştirici Portre"],
  ["avatar-roastlab.jpg", "Kahve Barista"],
  ["cover-studio.jpg", "Tasarım Stüdyosu"],
  ["cover-neon.jpg", "Teknoloji & Neon"],
  ["cover-coffee.jpg", "Kafe Atmosferi"],
  ["card-design.jpg", "Tasarım & Renkler"],
  ["card-workspace.jpg", "Geliştirici Masası"],
  ["card-espresso.jpg", "Özel Kahve Fincanı"],
  ["card-blog-1.jpg", "Analiz & Strateji"],
  ["card-blog-2.jpg", "E-Ticaret & Satış"],
  ["card-blog-3.jpg", "Kreatif Ekipman"],
  ["showcase-butik.jpg", "Butik Vitrin"],
  ["showcase-cafe.jpg", "Kafe Vitrin"],
  ["showcase-creator.jpg", "İçerik Üreticisi"],
  ["showcase-restaurant.jpg", "Restoran Vitrin"],
];

const GALLERY_THEMES = [
  ["car-sport.jpg", "Süper Spor Araba"],
  ["car-night.jpg", "Gece Sürüşü"],
  ["car-classic.jpg", "Klasik Otomobil"],
  ["car-garage.jpg", "Garaj & Tuning"],
  ["lake-sunset.jpg", "Göl Gün Batımı"],
  ["ocean-waves.jpg", "Okyanus Dalgaları"],
  ["snow-peaks.jpg", "Karlı Zirveler"],
  ["autumn-road.jpg", "Sonbahar Yolu"],
  ["tropical-palm.jpg", "Tropikal Sahil"],
  ["canyon-gold.jpg", "Altın Kanyon"],
  ["shop-boutique.jpg", "Butik Mağaza"],
  ["shop-cafe.jpg", "Sıcak Kahve Dükkanı"],
  ["shop-bakery.jpg", "Artisan Pastane"],
  ["shop-barber.jpg", "Modern Berber & Bakım"],
  ["shop-florist.jpg", "Çiçekçi Dükkanı"],
  ["shop-restaurant.jpg", "Şef Restoran"],
  ["city-istanbul.jpg", "İstanbul Boğazı"],
  ["arch-marble.jpg", "Minimal Mermer"],
  ["tech-neon.jpg", "Siber Neon Stüdyo"],
  ["studio-minimal.jpg", "Tasarım Ofisi"],
  ["aurora-sky.jpg", "Kuzey Işıkları"],
  ["city-night.jpg", "Gece Şehri"],
  ["desert.jpg", "Çöl Gün Batımı"],
  ["flower.jpg", "Çiçek Bahçesi"],
  ["forest.jpg", "Doğa Ormanı"],
  ["mountain.jpg", "Dağ Manzarası"],
  ["bg-marble.jpg", "Beyaz Mermer"],
  ["botanical-leaf.jpg", "Botanik Yaprak"],
  ["cyber-street.jpg", "Siber Sokak"],
  ["gold-marble.jpg", "Altın Mermer"],
  ["minimal-arch.jpg", "Minimal Kemer"],
  ["pastel-clouds.jpg", "Pastel Bulutlar"],
];

const LEGAL_PAGES = {
  hakkimizda: {
    eyebrow: "Kurumsal",
    title: "Hakkımızda — llinktr.com",
    summary: "Türkiye'nin tamamen ücretsiz, reklamsız ve sınır koymayan yeni nesil Bio-Link, URL Kısaltma ve QR Stüdyo platformu.",
    updated_at: "2026-12-01",
    sections: [
      {
        heading: "Neden Tamamen Ücretsiz?",
        body: "İçerik üreticileri, butikler, etkinlik organizatörleri ve freelancer'lar için temel dijital vitrin araçları hiçbir ücret duvarının arkasına saklanmamalıdır. llinktr.com üzerindeki 67+ hazır tema, Bento ızgara düzeni, sosyal medya ikonları, 24+ Türkiye e-ticaret ve biletleme mağazası kısayolu, özel CSS alanı, link kısaltıcı ve QR oluşturucu herkes için %100 ücretsizdir.",
      },
      {
        heading: "Kullanıcı Sınırları & Güvence",
        body: "Her üye hesabına 10 adede kadar bağımsız Bio-Link sayfası ve her sayfa için 50 adede kadar modüler blok hakkı tanımlanır. Ziyaretçilere yönelik kamu profilleri reklamsızdır ve hız odaklı varlıklarla sunulur.",
      },
    ],
  },
  kvkk: {
    eyebrow: "Yasal Uyum",
    title: "KVKK Aydınlatma Metni",
    summary: "6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında kullanıcı ve ziyaretçi verilerinin işlenmesine dair bilgilendirme.",
    updated_at: "2026-12-01",
    sections: [
      {
        heading: "1. Veri Sorumlusu ve İşlenen Veriler",
        body: "llinktr.com hesabı oluşturulurken sağlanan ad soyad, kullanıcı adı ve e-posta adresi yalnızca hesap doğrulama, oturum yönetimi ve profil yayını amacıyla Cloudflare D1 veri katmanında işlenir.",
      },
      {
        heading: "2. Analitik & Anonimleştirme",
        body: "Bio-Link sayfalarına gelen görüntüleme ve bağlantı tıklamaları ham IP adresi saklanmadan SHA-256 tek yönlü özetle (ip_hash) istatistiksel ölçüm için kaydedilir.",
      },
      {
        heading: "3. Haklarınız",
        body: "KVKK madde 11 uyarınca dilediğiniz an üye panelinizden profil verilerinizi güncelleyebilir veya hesabınızı kalıcı olarak silebilirsiniz.",
      },
    ],
  },
  gizlilik: {
    eyebrow: "Gizlilik",
    title: "Gizlilik Politikası",
    summary: "Çerez kullanımı, parola şifreleme standartları ve üçüncü parti dış bağlantılar hakkında açık gizlilik ilkelerimiz.",
    updated_at: "2026-12-01",
    sections: [
      {
        heading: "Oturum ve Güvenlik Çerezleri",
        body: "Yalnızca kimlik doğrulaması ve CSRF koruması için HttpOnly ve SameSite=Lax güvenlik bayraklı HMAC-SHA256 imzalı oturum çerezleri kullanılır. Reklam takibi veya üçüncü taraf izleme piksel çerezleri yerleştirilmez.",
      },
      {
        heading: "Parola Koruması",
        body: "Kullanıcı parolaları her hesap için benzersiz rastgele salt ve 100.000 iterasyonlu PBKDF2-HMAC-SHA512 algoritmasıyla saklanır; açık metin olarak kesinlikle tutulmaz.",
      },
    ],
  },
  kosullar: {
    eyebrow: "Kullanım Şartları",
    title: "Kullanım Koşulları",
    summary: "llinktr.com Bio-Link, kısa link ve QR oluşturma servislerinin adil ve güvenli kullanım kuralları.",
    updated_at: "2026-12-01",
    sections: [
      {
        heading: "Yasaklı İçerikler",
        body: "Kimlik avı (phishing), zararlı yazılım dağıtımı, telif hakkı ihlali ve Türkiye Cumhuriyeti mevzuatına aykırı yönlendirmeler tespit edildiğinde hesap ve bağlantılar kalıcı olarak askıya alınır.",
      },
      {
        heading: "Hizmet Sürekliliği",
        body: "Otomatik güvenlik filtreleri javascript: ve data: yönlendirme protokollerini engeller, yalnızca geçerli http/https, mailto ve tel şemalarına izin verir.",
      },
    ],
  },
};

class ApiError extends Error {
  constructor(status, detail) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

// Per-isolate seed lock + lightweight rate limiter
let seedPromise = null;
const rateBuckets = new Map();

function allowRate(key, maxRequests, windowSeconds) {
  const now = Date.now();
  const cutoff = now - windowSeconds * 1000;
  if (rateBuckets.size > 4000) rateBuckets.clear();
  const prev = rateBuckets.get(key) || [];
  const filtered = prev.filter((ts) => ts > cutoff);
  if (filtered.length >= maxRequests) {
    rateBuckets.set(key, filtered);
    return false;
  }
  filtered.push(now);
  rateBuckets.set(key, filtered);
  return true;
}

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://maps.google.com https://www.google.com https://www.openstreetmap.org https://www.instagram.com",
  "connect-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

function withSecurityHeaders(res, { noStore = true } = {}) {
  const h = new Headers(res.headers);
  h.set("X-Content-Type-Options", "nosniff");
  h.set("X-Frame-Options", "SAMEORIGIN");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  h.set("Content-Security-Policy", CSP_HEADER);
  if (noStore && !h.has("Cache-Control")) {
    h.set("Cache-Control", "no-store, no-cache, must-revalidate");
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

function htmlResponse(html, status = 200, extraHeaders = {}) {
  const h = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    ...extraHeaders,
  });
  return withSecurityHeaders(new Response(html, { status, headers: h }));
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  const h = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
  return withSecurityHeaders(new Response(JSON.stringify(data), { status, headers: h }));
}

function redirectResponse(location, status = 302, extraHeaders = {}) {
  const h = new Headers({
    Location: location,
    "Cache-Control": "no-store, no-cache, must-revalidate",
    ...extraHeaders,
  });
  return withSecurityHeaders(new Response(null, { status, headers: h }));
}

function getSecret(env) {
  return env.SESSION_SECRET || "llinktr-cf-default-secret-change-in-production-32b";
}

async function readJsonBody(request) {
  try {
    const data = await request.json();
    return data && typeof data === "object" ? data : {};
  } catch {
    throw new ApiError(400, "Geçersiz JSON gövdesi.");
  }
}

async function loadActiveUser(request, env) {
  const cookies = parseCookies(request);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;
  const session = await verifySessionToken(rawToken, getSecret(env));
  if (!session || !session.uid) return null;
  const user = await env.DB.prepare(
    "SELECT id, username, email, full_name, role, is_active FROM users WHERE id = ?"
  )
    .bind(session.uid)
    .first();
  if (!user || user.is_active !== 1) return null;
  return { user, session };
}

function checkCsrf(request, session) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) return true;
  const headerToken = request.headers.get("x-csrf-token") || "";
  if (!headerToken || !session?.csrf) return false;
  const te = new TextEncoder();
  return timingSafeEqual(te.encode(headerToken), te.encode(String(session.csrf)));
}

async function requireUser(request, env) {
  const ctx = await loadActiveUser(request, env);
  if (!ctx) throw new ApiError(401, "Giriş yapmanız gerekiyor.");
  if (!checkCsrf(request, ctx.session)) {
    throw new ApiError(403, "CSRF doğrulaması başarısız.");
  }
  return ctx;
}

async function requireAdmin(request, env) {
  const ctx = await loadActiveUser(request, env);
  if (!ctx || ctx.user.role !== "admin") {
    throw new ApiError(403, "Süper Admin yetkisi gerekiyor.");
  }
  if (!checkCsrf(request, ctx.session)) {
    throw new ApiError(403, "CSRF doğrulaması başarısız.");
  }
  return ctx;
}

async function getOwnedPageOr404(db, pageId, userId) {
  const row = await db.prepare("SELECT * FROM pages WHERE id = ? AND user_id = ?").bind(pageId, userId).first();
  if (!row) throw new ApiError(404, "Sayfa bulunamadı.");
  return parsePageRow(row);
}

async function normalizeBlockPositions(db, pageId) {
  const res = await db
    .prepare("SELECT id FROM blocks WHERE page_id = ? ORDER BY position ASC, id ASC")
    .bind(pageId)
    .all();
  const rows = res.results || [];
  if (!rows.length) return;
  const stmts = rows.map((r, idx) =>
    db.prepare("UPDATE blocks SET position = ? WHERE id = ?").bind(idx + 1, r.id)
  );
  await db.batch(stmts);
}

function normalizeSocialTarget(platform, rawTarget) {
  let raw = String(rawTarget || "").trim();
  if (!raw) throw new ApiError(400, "Hedef adres veya numara boş olamaz.");
  if (platform === "phone") {
    if (!raw.toLowerCase().startsWith("tel:")) {
      const digits = raw.replace(/[^0-9+]/g, "");
      if (!digits) throw new ApiError(400, "Geçerli bir telefon numarası girin (ör. +905325550000).");
      raw = `tel:${digits}`;
    }
    return validateSafeUrl(raw, { allowEmpty: false });
  }
  if (platform === "location") {
    if (!raw.includes("://")) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(raw)}`;
    }
    return validateSafeUrl(raw, { allowEmpty: false });
  }
  if (platform === "whatsapp" && !raw.includes("://")) {
    const digits = raw.replace(/[^0-9]/g, "");
    raw = digits.length >= 7 ? `https://wa.me/${digits}` : `https://${raw}`;
  } else if (!raw.includes("://") && !/^mailto:|^tel:/i.test(raw)) {
    raw = `https://${raw}`;
  }
  return validateSafeUrl(raw, { allowEmpty: false });
}

function parseInstagramEmbedUrl(raw) {
  const clean = String(raw || "").trim();
  if (!clean) {
    throw new ApiError(400, "Instagram gönderi veya Reel bağlantısı boş olamaz.");
  }
  let parsed;
  try {
    parsed = new URL(clean.includes("://") ? clean : `https://${clean}`);
  } catch {
    throw new ApiError(400, "Geçerli bir Instagram gönderi veya Reel bağlantısı girin.");
  }
  const host = parsed.hostname.toLowerCase();
  if (!["instagram.com", "www.instagram.com"].includes(host)) {
    throw new ApiError(400, "Yalnızca instagram.com gönderi/reel bağlantıları desteklenir.");
  }
  const match = parsed.pathname.match(/^\/(p|reel|tv)\/([A-Za-z0-9_-]+)\/?/i);
  if (!match) {
    throw new ApiError(400, "Lütfen bir Instagram gönderi (/p/...) veya Reel (/reel/...) linki girin.");
  }
  const kind = match[1].toLowerCase();
  const code = match[2];
  return {
    post_url: `https://www.instagram.com/${kind}/${code}/`,
    embed_url: `https://www.instagram.com/${kind}/${code}/embed/captioned/`,
  };
}

async function prepareBlockFields(blockType, title, subtitle, url, size, config = {}) {
  if (!BLOCK_TYPE_LABELS[blockType]) {
    throw new ApiError(400, "Desteklenmeyen blok türü.");
  }
  const cleanTitle = String(title ?? "").trim().slice(0, 100);
  if (!cleanTitle && !["divider", "social_row", "text", "logo"].includes(blockType)) {
    throw new ApiError(400, "Blok başlığı boş olamaz.");
  }
  const cleanSubtitle =
    blockType === "text"
      ? String(subtitle ?? "").replace(/\r\n/g, "\n").trim().slice(0, 1200)
      : String(subtitle ?? "").trim().slice(0, 220);
  if (blockType === "text" && !cleanTitle && !cleanSubtitle) {
    throw new ApiError(400, "Başlık veya açıklama metninden en az biri doldurulmalıdır.");
  }
  let cleanSize = size === "half" ? "half" : "full";
  let cleanUrl = "";
  let cleanCfg = {};
  const cfg = config && typeof config === "object" ? config : {};

  try {
    if (blockType === "header") {
      cleanSize = "full";
      const hSizeRaw = String(cfg.heading_size || "md").trim().toLowerCase();
      const headingSize = ["sm", "md", "lg", "xl"].includes(hSizeRaw) ? hSizeRaw : "md";
      const alignRaw = String(cfg.align || "center").trim().toLowerCase();
      const align = ["left", "center", "right"].includes(alignRaw) ? alignRaw : "center";
      const toneRaw = String(cfg.tone || "text").trim().toLowerCase();
      const tone = ["text", "accent"].includes(toneRaw) ? toneRaw : "text";
      const uppercase = Boolean(cfg.uppercase);
      cleanCfg = { heading_size: headingSize, align, tone, uppercase };
    } else if (blockType === "text") {
      cleanSize = "full";
      const alignRaw = String(cfg.align || "center").trim().toLowerCase();
      const align = ["left", "center", "right"].includes(alignRaw) ? alignRaw : "center";
      const sizeRaw = String(cfg.text_size || "md").trim().toLowerCase();
      const textSize = ["sm", "md", "lg"].includes(sizeRaw) ? sizeRaw : "md";
      cleanCfg = { align, text_size: textSize };
    } else if (blockType === "logo") {
      cleanSize = "full";
      cleanUrl = validateSafeUrl(url || "", { allowEmpty: true });
      const imgUrl = validateAssetOrImageUrl(cfg.image_url || "", { allowEmpty: false });
      const lSize = ["sm", "md", "lg"].includes(String(cfg.logo_size || "md").toLowerCase()) ? String(cfg.logo_size).toLowerCase() : "md";
      const lShape = ["circle", "rounded"].includes(String(cfg.logo_shape || "circle").toLowerCase()) ? String(cfg.logo_shape).toLowerCase() : "circle";
      const lFit = ["cover", "contain"].includes(String(cfg.logo_fit || "cover").toLowerCase()) ? String(cfg.logo_fit).toLowerCase() : "cover";
      const tSizeRaw = String(cfg.title_size || "md").trim().toLowerCase();
      const titleSize = ["sm", "md", "lg", "xl"].includes(tSizeRaw) ? tSizeRaw : "md";
      cleanCfg = { image_url: imgUrl, logo_size: lSize, logo_shape: lShape, logo_fit: lFit, title_size: titleSize };
    } else if (blockType === "divider") {
      cleanSize = "full";
      const lStyleRaw = String(cfg.line_style || "solid").trim().toLowerCase();
      const lStyle = ["solid", "split", "dashed", "dotted", "double", "gradient", "wave", "diamond", "none"].includes(lStyleRaw)
        ? lStyleRaw
        : "solid";
      const thickNum = Number(cfg.thickness ?? 2);
      const thick = [1, 2, 3, 4, 6].includes(thickNum) ? thickNum : 2;
      const dCol = validateHexColor(cfg.color || "", { allowEmpty: true });
      cleanCfg = { line_style: lStyle, thickness: thick, color: dCol };
    } else if (blockType === "social") {
      const platform = SOCIAL_PLATFORMS[String(cfg.platform || "web").toLowerCase()]
        ? String(cfg.platform).toLowerCase()
        : "web";
      cleanUrl = normalizeSocialTarget(platform, url);
      cleanCfg = { platform };
      if (platform === "instagram") {
        const igModeRaw = String(cfg.ig_preview_mode || "none").trim().toLowerCase();
        const igMode = ["none", "image", "embed"].includes(igModeRaw) ? igModeRaw : "none";
        cleanCfg.ig_preview_mode = igMode;
        if (igMode === "image") {
          cleanCfg.ig_image_url = validateAssetOrImageUrl(cfg.ig_image_url || "", { allowEmpty: false });
        } else if (igMode === "embed") {
          const igInfo = parseInstagramEmbedUrl(cfg.ig_post_url || "");
          cleanCfg.ig_post_url = igInfo.post_url;
          cleanCfg.ig_embed_url = igInfo.embed_url;
        }
      }
    } else if (blockType === "social_row") {
      const rawItems = Array.isArray(cfg.items) ? cfg.items : null;
      if (!rawItems) throw new ApiError(400, "Yuvarlak ikon listesi geçersiz.");
      const cleanItems = [];
      for (const it of rawItems.slice(0, 12)) {
        if (!it || typeof it !== "object") continue;
        const pRaw = String(it.platform || "instagram").trim().toLowerCase();
        const plat = SOCIAL_PLATFORMS[pRaw] ? pRaw : "web";
        const rawU = String(it.url || "").trim();
        if (!rawU) continue;
        cleanItems.push({ platform: plat, url: normalizeSocialTarget(plat, rawU) });
      }
      if (!cleanItems.length) {
        throw new ApiError(400, "En az 1 adet sosyal ikon veya telefon numarası ekleyin.");
      }
      const rStyle = String(cfg.style || "glass").trim().toLowerCase();
      const rSize = String(cfg.size || "md").trim().toLowerCase();
      cleanCfg = {
        items: cleanItems,
        style: ["glass", "solid", "outline", "brand"].includes(rStyle) ? rStyle : "glass",
        size: ["sm", "md", "lg"].includes(rSize) ? rSize : "md",
      };
      cleanSize = "full";
    } else if (blockType === "commerce") {
      const sRaw = String(cfg.store || "trendyol").toLowerCase();
      const store = COMMERCE_PRESETS[sRaw] ? sRaw : "trendyol";
      cleanUrl = validateSafeUrl(url, { allowEmpty: false });
      cleanCfg = { store, badge: String(cfg.badge || COMMERCE_PRESETS[store].badge).slice(0, 24) };
    } else if (blockType === "button") {
      cleanUrl = validateSafeUrl(url, { allowEmpty: false });
      cleanCfg = {
        highlight: Boolean(cfg.highlight),
        badge: String(cfg.badge || "").trim().slice(0, 24),
      };
    } else if (blockType === "image_card") {
      cleanUrl = validateSafeUrl(url, { allowEmpty: false });
      const imgUrl = validateAssetOrImageUrl(cfg.image_url || "", { allowEmpty: false });
      cleanCfg = {
        image_url: imgUrl,
        cta: String(cfg.cta || "İncele").trim().slice(0, 24) || "İncele",
      };
    } else if (blockType === "gallery") {
      const rawLayout = String(cfg.layout || "carousel").trim().toLowerCase();
      const layout = ["carousel", "grid2x2"].includes(rawLayout) ? rawLayout : "carousel";
      const rawNav = String(cfg.nav_style || "top_right").trim().toLowerCase();
      const navStyle = ["none", "top_right", "sides", "bottom", "sides_dots"].includes(rawNav) ? rawNav : "top_right";
      const autoRaw = Number(cfg.autoplay_sec ?? 0);
      const autoSec = [0, 3, 5, 10].includes(autoRaw) ? autoRaw : 0;
      const rawImgs = Array.isArray(cfg.images) ? cfg.images : null;
      if (!rawImgs) throw new ApiError(400, "Galeri görsel listesi geçersiz.");
      const cleanImgs = [];
      for (const item of rawImgs) {
        if (!item || typeof item !== "object") continue;
        const rawImgUrl = String(item.url || "").trim();
        if (!rawImgUrl) continue;
        cleanImgs.push({
          url: validateAssetOrImageUrl(rawImgUrl, { allowEmpty: false }),
          caption: String(item.caption || "").trim().slice(0, 80),
        });
      }
      if (cleanImgs.length > 4) throw new ApiError(400, "Görsel galerisine en fazla 4 görsel ekleyebilirsiniz.");
      if (!cleanImgs.length) throw new ApiError(400, "Görsel galerisi için en az 1 görsel ekleyin.");
      cleanCfg = { layout, nav_style: navStyle, autoplay_sec: autoSec, images: cleanImgs };
      cleanSize = "full";
    } else if (blockType === "video") {
      const embedInfo = parseVideoEmbed(url || cfg.watch_url || "");
      cleanUrl = embedInfo.watch_url;
      cleanCfg = embedInfo;
      cleanSize = "full";
    } else if (blockType === "map") {
      const rawLocs = cfg.locations;
      const mapMode = String(cfg.map_mode || "").trim().toLowerCase();
      if (Array.isArray(rawLocs) && rawLocs.length > 0) {
        const locs = await resolveMapLocations(rawLocs, cleanTitle);
        const first = locs[0];
        cleanUrl = first.external_url;
        cleanCfg = {
          map_mode: mapMode === "multi" || locs.length > 1 ? "multi" : "single",
          pin_color: first.color,
          locations: locs,
          lat: first.lat,
          lng: first.lng,
          pinned: Boolean(first.pinned),
          label: first.name,
          query: first.query,
          embed_url: first.embed_url,
          external_url: first.external_url,
        };
      } else {
        const locInput = String(cfg.query || url || cleanSubtitle || cleanTitle);
        const pinCol = validatePinColor(cfg.pin_color, "#EF4444");
        const mapInfo = await resolveMapLocation(locInput, {
          pinned: Boolean(cfg.pinned),
          lat: cfg.lat,
          lng: cfg.lng,
          label: cleanTitle,
        });
        cleanUrl = mapInfo.external_url;
        cleanCfg = {
          ...mapInfo,
          map_mode: "single",
          pin_color: pinCol,
          pinned: Boolean(cfg.pinned),
          query: locInput.slice(0, 600),
          locations: [
            {
              name: cleanTitle,
              query: locInput.slice(0, 600),
              lat: mapInfo.lat,
              lng: mapInfo.lng,
              pinned: Boolean(cfg.pinned),
              color: pinCol,
              external_url: mapInfo.external_url,
              embed_url: mapInfo.embed_url,
            },
          ],
        };
      }
      cleanSize = "full";
    } else if (blockType === "contact") {
      const phone = String(cfg.phone || "").trim().slice(0, 40);
      let email = String(cfg.email || "").trim().slice(0, 120);
      const whatsapp = String(cfg.whatsapp || "").trim().slice(0, 30);
      const address = String(cfg.address || "").trim().slice(0, 160);
      if (![phone, email, whatsapp, address].some(Boolean)) {
        throw new ApiError(400, "İletişim kartı için en az bir iletişim bilgisi girin.");
      }
      if (email) email = normalizeEmail(email);
      cleanUrl = email ? `mailto:${email}` : phone ? `tel:${phone}` : "";
      cleanCfg = { phone, email, whatsapp, address };
      cleanSize = "full";
    }

    if (["social", "commerce", "button"].includes(blockType)) {
      const customIconRaw = String(cfg.custom_icon || "").trim();
      if (customIconRaw) {
        cleanCfg.custom_icon = validateAssetOrImageUrl(customIconRaw, { allowEmpty: false });
      }
      if (cfg.hide_icon) cleanCfg.hide_icon = true;
    }

    if (["social", "commerce", "button", "text", "contact", "map"].includes(blockType)) {
      const bannerRaw = String(cfg.banner_url || "").trim();
      if (bannerRaw) {
        cleanCfg.banner_url = validateAssetOrImageUrl(bannerRaw, { allowEmpty: false });
      }
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(400, err.message || "Blok verisi geçersiz.");
  }

  return { cleanTitle, cleanSubtitle, cleanUrl, cleanSize, cleanCfg };
}

function buildAdminBgCss(payload) {
  const c1 = validateHexColor(payload.bg_primary || "#07090C", { allowEmpty: false });
  const c2 = validateHexColor(payload.bg_secondary || "#151B26", { allowEmpty: false });
  if (payload.bg_type === "photo" && String(payload.bg_image_url || "").trim()) {
    const imgUrl = validateAssetOrImageUrl(payload.bg_image_url, { allowEmpty: false });
    return {
      bg_css: `linear-gradient(rgba(0,0,0,0.40), rgba(0,0,0,0.72)), url('${imgUrl}') center center / cover no-repeat`,
      bg_size: "cover",
    };
  }
  if (payload.bg_type === "grid") {
    return {
      bg_css: `linear-gradient(rgba(214,255,0,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(214,255,0,0.12) 1px, transparent 1px), ${c1}`,
      bg_size: "30px 30px, 30px 30px, auto",
    };
  }
  if (payload.bg_type === "solid") {
    return { bg_css: `linear-gradient(180deg, ${c1} 0%, ${c1} 100%)`, bg_size: "auto" };
  }
  return { bg_css: `linear-gradient(145deg, ${c1} 0%, ${c2} 100%)`, bg_size: "auto" };
}

function detectMimeFromMagic(bytes) {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return "image/gif";
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function bytesToDataUrl(bytes, mime) {
  const chunkSize = 0x8000;
  let bin = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:${mime};base64,${btoa(bin)}`;
}

async function getHomeSettings(db) {
  const row = await db.prepare("SELECT value_json FROM site_settings WHERE key = 'home_settings'").first();
  let parsed = {};
  try {
    parsed = row ? JSON.parse(row.value_json || "{}") : {};
  } catch {
    parsed = {};
  }
  return { ...DEFAULT_HOME_SETTINGS, ...parsed };
}

async function routeRequest(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const baseUrl = `${url.protocol}//${url.host}`;
  const db = env.DB;

  // 1. Workers Static Assets (/static/* & /favicon.ico)
  if (path.startsWith("/static/")) {
    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if (path.startsWith("/static/assets/help/")) {
        const h = new Headers(assetRes.headers);
        h.set("Cache-Control", "public, max-age=300, must-revalidate");
        return new Response(assetRes.body, { status: assetRes.status, statusText: assetRes.statusText, headers: h });
      }
      return assetRes;
    }
    return new Response("Static assets binding missing.", { status: 404 });
  }
  if (path === "/favicon.ico") {
    if (env.ASSETS) {
      const favReq = new Request(`${baseUrl}/static/assets/brand/favicon.png`, request);
      return env.ASSETS.fetch(favReq);
    }
    return new Response(null, { status: 404 });
  }

  // Health probe
  if (path === "/health" && method === "GET") {
    return jsonResponse({ status: "ok", app: "llinktr-cloudflare" });
  }

  // 2. Ensure D1 database is seeded idempotently once per isolate
  if (!seedPromise) {
    seedPromise = ensureSeeded(env).catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;

  // 3. SEO robots.txt & sitemap.xml
  if (path === "/robots.txt" && method === "GET") {
    const body = `User-agent: *\nAllow: /\nAllow: /blog\nAllow: /yardim\nAllow: /hakkimizda\nAllow: /iletisim\nAllow: /qr\nAllow: /kisaltici\nDisallow: /panel\nDisallow: /builder/\nDisallow: /admin31\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`;
    return withSecurityHeaders(
      new Response(body, { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=600" } }),
      { noStore: false }
    );
  }

  if (path === "/sitemap.xml" && method === "GET") {
    const [blogs, helps, pages] = await Promise.all([
      db.prepare("SELECT slug, updated_at FROM blog_posts WHERE is_published = 1 ORDER BY id DESC").all(),
      db.prepare("SELECT slug, updated_at FROM help_articles WHERE is_published = 1 ORDER BY id DESC").all(),
      db.prepare("SELECT p.slug, p.updated_at FROM pages p JOIN users u ON u.id = p.user_id WHERE p.is_published = 1 AND u.is_active = 1 ORDER BY p.views_count DESC LIMIT 200").all(),
    ]);
    const urls = [
      ["/", "daily", "1.0", null],
      ["/hakkimizda", "monthly", "0.8", null],
      ["/blog", "daily", "0.9", null],
      ["/yardim", "weekly", "0.9", null],
      ["/iletisim", "monthly", "0.7", null],
      ["/qr", "weekly", "0.8", null],
      ["/kisaltici", "weekly", "0.8", null],
    ];
    for (const r of blogs.results || []) urls.push([`/blog/${r.slug}`, "weekly", "0.8", r.updated_at]);
    for (const r of helps.results || []) urls.push([`/yardim/${r.slug}`, "weekly", "0.8", r.updated_at]);
    for (const r of pages.results || []) urls.push([`/@${r.slug}`, "daily", "0.7", r.updated_at]);

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        ([u, freq, prio, lm]) =>
          `  <url><loc>${baseUrl}${u}</loc>${lm ? `<lastmod>${String(lm).slice(0, 10)}</lastmod>` : ""}<changefreq>${freq}</changefreq><priority>${prio}</priority></url>`
      )
      .join("\n")}\n</urlset>`;
    return withSecurityHeaders(
      new Response(xml, { status: 200, headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } }),
      { noStore: false }
    );
  }

  // 4. QR SVG Public Endpoints
  if (path === "/api/public/qr.svg" && method === "GET") {
    const cleanText = (url.searchParams.get("text") || "https://llinktr.com").trim().slice(0, 500) || "https://llinktr.com";
    const dark = url.searchParams.get("dark") || "#0A0D10";
    const light = url.searchParams.get("light") || "#FFFFFF";
    const download = url.searchParams.get("download") === "1";
    const svg = generateQrSvg(cleanText, dark, light);
    const headers = { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" };
    if (download) headers["Content-Disposition"] = 'attachment; filename="llinktr-qr.svg"';
    return withSecurityHeaders(new Response(svg, { status: 200, headers }), { noStore: true });
  }

  const profileQrMatch = path.match(/^\/@([a-zA-Z0-9_-]+)\/qr\.svg$/);
  if (profileQrMatch && method === "GET") {
    const cleanSlug = profileQrMatch[1].toLowerCase();
    const page = await db
      .prepare("SELECT p.slug FROM pages p JOIN users u ON u.id = p.user_id WHERE p.slug = ? AND p.is_published = 1 AND u.is_active = 1")
      .bind(cleanSlug)
      .first();
    if (!page) throw new ApiError(404, "Sayfa bulunamadı.");
    const download = url.searchParams.get("download") === "1";
    const svg = generateQrSvg(`${baseUrl}/@${page.slug}`);
    const headers = { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=300" };
    if (download) headers["Content-Disposition"] = `attachment; filename="llinktr-${page.slug}-qr.svg"`;
    return withSecurityHeaders(new Response(svg, { status: 200, headers }), { noStore: false });
  }

  // 5. Tracked Redirects (/r/:id & /s/:code)
  const redirMatch = path.match(/^\/r\/(\d+)$/);
  if (redirMatch && method === "GET") {
    const blockId = Number(redirMatch[1]);
    const row = await db
      .prepare(
        `SELECT b.id, b.page_id, b.block_type, b.url, b.config_json, b.is_active, p.is_published, u.is_active AS owner_active
         FROM blocks b
         JOIN pages p ON p.id = b.page_id
         JOIN users u ON u.id = p.user_id
         WHERE b.id = ?`
      )
      .bind(blockId)
      .first();
    if (!row || row.is_active !== 1 || row.is_published !== 1 || row.owner_active !== 1) {
      throw new ApiError(404, "Bağlantı aktif değil.");
    }
    let rawUrl = String(row.url || "").trim();
    if (!rawUrl && row.block_type === "map") {
      try {
        const cfg = JSON.parse(row.config_json || "{}");
        const locs = cfg.locations || [];
        if (Array.isArray(locs) && locs[0]?.external_url) rawUrl = String(locs[0].external_url);
        if (!rawUrl) rawUrl = String(cfg.external_url || "");
      } catch {}
    }
    let safeTarget;
    try {
      safeTarget = validateSafeUrl(rawUrl, { allowEmpty: false });
    } catch (err) {
      throw new ApiError(400, err.message);
    }
    const [city, lat, lng] = TR_CITIES[blockId % TR_CITIES.length];
    const ipH = await clientIpHash(request, getSecret(env));
    const ua = (request.headers.get("user-agent") || "").slice(0, 140);
    await db.batch([
      db.prepare("UPDATE blocks SET clicks_count = clicks_count + 1 WHERE id = ?").bind(blockId),
      db.prepare(
        "INSERT INTO click_events (page_id, block_id, short_link_id, event_type, city, lat, lng, ip_hash, user_agent, created_at) VALUES (?, ?, NULL, 'click', ?, ?, ?, ?, ?, ?)"
      ).bind(row.page_id, blockId, city, lat, lng, ipH, ua, utcNowIso()),
    ]);
    return redirectResponse(safeTarget, 302);
  }

  const shortMatch = path.match(/^\/s\/([a-zA-Z0-9_-]+)$/);
  if (shortMatch && method === "GET") {
    const cleanCode = shortMatch[1].toLowerCase();
    const row = await db.prepare("SELECT id, original_url, is_active FROM short_links WHERE code = ?").bind(cleanCode).first();
    if (!row || row.is_active !== 1) {
      return htmlResponse(renderNotFoundPage({ slug: `s/${cleanCode}`, baseUrl }), 404);
    }
    const safeTarget = validateSafeUrl(row.original_url, { allowEmpty: false });
    const [city, lat, lng] = TR_CITIES[row.id % TR_CITIES.length];
    const ipH = await clientIpHash(request, getSecret(env));
    const ua = (request.headers.get("user-agent") || "").slice(0, 140);
    await db.batch([
      db.prepare("UPDATE short_links SET clicks_count = clicks_count + 1 WHERE id = ?").bind(row.id),
      db.prepare(
        "INSERT INTO click_events (page_id, block_id, short_link_id, event_type, city, lat, lng, ip_hash, user_agent, created_at) VALUES (NULL, NULL, ?, 'short_click', ?, ?, ?, ?, ?, ?)"
      ).bind(row.id, city, lat, lng, ipH, ua, utcNowIso()),
    ]);
    return redirectResponse(safeTarget, 302);
  }

  // 6. SSR Public & Member HTML Pages
  if (path === "/" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    const homeSettings = await getHomeSettings(db);
    const featuredRes = await db
      .prepare(
        `SELECT p.*, COUNT(b.id) AS block_count, COALESCE(SUM(b.clicks_count), 0) AS total_clicks
         FROM pages p JOIN users u ON u.id = p.user_id LEFT JOIN blocks b ON b.page_id = p.id AND b.is_active = 1
         WHERE p.is_published = 1 AND p.is_featured = 1 AND u.is_active = 1
         GROUP BY p.id ORDER BY p.views_count DESC, p.id ASC LIMIT 6`
      )
      .all();

    const heroSlug = (homeSettings.hero_showcase_slug || "llinktr").trim().toLowerCase();
    let heroRow = await db
      .prepare("SELECT p.* FROM pages p JOIN users u ON u.id = p.user_id WHERE p.slug = ? AND p.is_published = 1 AND u.is_active = 1")
      .bind(heroSlug)
      .first();
    if (!heroRow) {
      heroRow = await db
        .prepare("SELECT p.* FROM pages p JOIN users u ON u.id = p.user_id WHERE p.slug = 'llinktr' AND p.is_published = 1 AND u.is_active = 1")
        .first();
    }
    if (!heroRow) {
      heroRow = await db
        .prepare("SELECT p.* FROM pages p JOIN users u ON u.id = p.user_id WHERE p.is_published = 1 AND u.is_active = 1 ORDER BY p.id ASC LIMIT 1")
        .first();
    }

    const heroPage = heroRow ? parsePageRow(heroRow) : null;
    let heroBlocks = [];
    let heroTheme = null;
    if (heroPage) {
      const hb = await db
        .prepare("SELECT * FROM blocks WHERE page_id = ? AND is_active = 1 ORDER BY position ASC, id ASC")
        .bind(heroPage.id)
        .all();
      heroBlocks = (hb.results || []).map(parseBlockRow);
      heroTheme = await resolvePageTheme(db, heroPage);
    }
    const themes = await listAllThemes(db, null, false);
    const statsRow = await db
      .prepare(
        "SELECT (SELECT COUNT(*) FROM pages WHERE is_published = 1) AS total_pages, (SELECT COALESCE(SUM(clicks_count), 0) FROM blocks) AS total_clicks, (SELECT COUNT(*) FROM short_links) AS total_short_links"
      )
      .first();

    return htmlResponse(
      renderLandingPage({
        currentUser: authCtx?.user || null,
        homeSettings,
        heroPage,
        heroBlocks,
        heroTheme,
        themes,
        featuredPages: (featuredRes.results || []).map(parsePageRow),
        stats: { ...(statsRow || {}), themes_count: themes.length },
        commerceLogos: Object.values(COMMERCE_PRESETS).slice(0, 20),
        socialLogos: Object.values(SOCIAL_PLATFORMS).slice(0, 10),
        socialPlatforms: SOCIAL_PLATFORMS,
        commercePresets: COMMERCE_PRESETS,
        baseUrl,
      })
    );
  }

  if (path === "/giris" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    if (authCtx) return redirectResponse(authCtx.user.role === "admin" ? "/admin31" : "/panel", 302);
    return htmlResponse(renderAuthPage({ mode: "login", baseUrl }));
  }

  if (path === "/kayit" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    if (authCtx) return redirectResponse("/panel", 302);
    const slugParam = (url.searchParams.get("slug") || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    return htmlResponse(renderAuthPage({ mode: "register", prefillSlug: slugParam, baseUrl }));
  }

  if (path === "/panel" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    if (!authCtx) return redirectResponse("/giris", 302);
    return htmlResponse(
      renderDashboardPage({
        currentUser: authCtx.user,
        csrfToken: authCtx.session.csrf,
        maxPages: MAX_PAGES_PER_USER,
        maxBlocks: MAX_BLOCKS_PER_PAGE,
        baseUrl,
      })
    );
  }

  const builderMatch = path.match(/^\/builder\/(\d+)$/);
  if (builderMatch && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    if (!authCtx) return redirectResponse("/giris", 302);
    const pageId = Number(builderMatch[1]);
    const pageRow = await db.prepare("SELECT * FROM pages WHERE id = ? AND user_id = ?").bind(pageId, authCtx.user.id).first();
    if (!pageRow) return redirectResponse("/panel", 302);
    const page = parsePageRow(pageRow);
    const themes = await listAllThemes(db, authCtx.user.id, false);
    return htmlResponse(
      renderBuilderPage({
        page,
        csrfToken: authCtx.session.csrf,
        maxBlocks: MAX_BLOCKS_PER_PAGE,
        themes,
        themeCategories: THEME_CATEGORIES,
        socialPlatforms: SOCIAL_PLATFORMS,
        commercePresets: COMMERCE_PRESETS,
        blockTypes: BLOCK_TYPE_LABELS,
        fontPairings: FONT_PAIRINGS,
        colorHarmonies: COLOR_HARMONIES,
        baseUrl,
      })
    );
  }

  if (path === "/kisaltici" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    return htmlResponse(
      renderShortenerToolsPage({
        currentUser: authCtx?.user || null,
        csrfToken: authCtx?.session.csrf || "",
        baseUrl,
      })
    );
  }

  if (path === "/qr" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    return htmlResponse(renderQrToolsPage({ currentUser: authCtx?.user || null, baseUrl }));
  }

  if (path === "/blog" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    const res = await db.prepare("SELECT * FROM blog_posts WHERE is_published = 1 ORDER BY id DESC").all();
    return htmlResponse(renderBlogListPage({ currentUser: authCtx?.user || null, posts: res.results || [], baseUrl }));
  }

  const blogDetailMatch = path.match(/^\/blog\/([a-zA-Z0-9_-]+)$/);
  if (blogDetailMatch && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    const cleanSlug = blogDetailMatch[1].toLowerCase();
    const row = await db.prepare("SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1").bind(cleanSlug).first();
    if (!row) return htmlResponse(renderNotFoundPage({ slug: cleanSlug, currentUser: authCtx?.user, baseUrl }), 404);
    let sections = [];
    try {
      sections = JSON.parse(row.content_json || "[]");
    } catch {}
    return htmlResponse(renderBlogDetailPage({ currentUser: authCtx?.user || null, post: { ...row, sections }, baseUrl }));
  }

  if (path === "/yardim" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    const res = await db.prepare("SELECT * FROM help_articles WHERE is_published = 1 ORDER BY id ASC").all();
    const articles = (res.results || []).map((r) => {
      let steps = [];
      let tags = [];
      try { steps = JSON.parse(r.steps_json || "[]"); } catch {}
      try { tags = JSON.parse(r.tags_json || "[]"); } catch {}
      return { ...r, steps, tags };
    });
    return htmlResponse(renderHelpListPage({ currentUser: authCtx?.user || null, articles, baseUrl }));
  }

  const helpDetailMatch = path.match(/^\/yardim\/([a-zA-Z0-9_-]+)$/);
  if (helpDetailMatch && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    const cleanSlug = helpDetailMatch[1].toLowerCase();
    const row = await db.prepare("SELECT * FROM help_articles WHERE slug = ? AND is_published = 1").bind(cleanSlug).first();
    if (!row) return htmlResponse(renderNotFoundPage({ slug: cleanSlug, currentUser: authCtx?.user, baseUrl }), 404);
    const allRes = await db.prepare("SELECT slug, title, category FROM help_articles WHERE is_published = 1 ORDER BY id ASC").all();
    let steps = [];
    let tags = [];
    try { steps = JSON.parse(row.steps_json || "[]"); } catch {}
    try { tags = JSON.parse(row.tags_json || "[]"); } catch {}
    const relatedArticles = (allRes.results || []).filter((r) => r.slug !== cleanSlug).slice(0, 4);
    return htmlResponse(
      renderHelpDetailPage({
        currentUser: authCtx?.user || null,
        article: { ...row, steps, tags },
        relatedArticles,
        baseUrl,
      })
    );
  }

  if (path === "/hakkimizda" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    const themes = await listAllThemes(db, null, false);
    const helpCntRow = await db.prepare("SELECT COUNT(*) AS cnt FROM help_articles WHERE is_published = 1").first();
    return htmlResponse(
      renderAboutPage({
        currentUser: authCtx?.user || null,
        stats: {
          themes_count: themes.length,
          platforms_count: Object.keys(SOCIAL_PLATFORMS).length + Object.keys(COMMERCE_PRESETS).length,
          effects_count: ALLOWED_BG_EFFECTS.size,
          help_count: helpCntRow?.cnt || 0,
        },
        baseUrl,
      })
    );
  }

  if (["/kvkk", "/gizlilik", "/kosullar"].includes(path) && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    return htmlResponse(
      renderLegalPage({ currentUser: authCtx?.user || null, doc: LEGAL_PAGES[path.slice(1)], path, baseUrl })
    );
  }

  if (path === "/iletisim" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    return htmlResponse(renderContactPage({ currentUser: authCtx?.user || null, baseUrl }));
  }

  // 7. Admin31 SSR Routes
  if (path === "/admin31/giris" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    if (authCtx?.user?.role === "admin") return redirectResponse("/admin31", 302);
    return htmlResponse(renderAdminLoginPage({ baseUrl }));
  }

  const adminPageMap = {
    "/admin31": ["overview", "Analiz Merkezi & Genel Bakış"],
    "/admin31/kullanicilar": ["users", "Kullanıcı Yönetimi"],
    "/admin31/sayfalar": ["pages", "Bio-Link Sayfaları Yönetimi"],
    "/admin31/temalar": ["themes", "Tema Stüdyosu (Tema Ekle & Yönet)"],
    "/admin31/anasayfa": ["home", "Ana Sayfa Hero & Vitrin CMS"],
    "/admin31/icerik": ["content", "Blog & Yardım Merkezi Yönetimi"],
    "/admin31/araclar": ["tools", "Kısa Linkler & İletişim Gelen Kutusu"],
    "/admin31/loglar": ["logs", "Güvenlik & Denetim Kayıtları"],
  };
  if (adminPageMap[path] && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    if (!authCtx || authCtx.user.role !== "admin") return redirectResponse("/admin31/giris", 302);
    const [activeNav, pageTitle] = adminPageMap[path];
    return htmlResponse(
      renderAdminConsolePage({
        currentUser: authCtx.user,
        csrfToken: authCtx.session.csrf,
        activeNav,
        pageTitle,
        baseUrl,
      })
    );
  }

  // 8. Public Bio-Link Profile /@slug
  const profileMatch = path.match(/^\/@([a-zA-Z0-9_-]+)$/);
  if (profileMatch && method === "GET") {
    const cleanSlug = profileMatch[1].toLowerCase();
    const pageRow = await db
      .prepare("SELECT p.*, u.is_active AS owner_active FROM pages p JOIN users u ON u.id = p.user_id WHERE p.slug = ?")
      .bind(cleanSlug)
      .first();
    if (!pageRow || pageRow.is_published !== 1 || pageRow.owner_active !== 1) {
      return htmlResponse(renderNotFoundPage({ slug: cleanSlug, baseUrl }), 404);
    }
    const blocksRes = await db
      .prepare("SELECT * FROM blocks WHERE page_id = ? AND is_active = 1 ORDER BY position ASC, id ASC")
      .bind(pageRow.id)
      .all();
    const [city, lat, lng] = TR_CITIES[pageRow.id % TR_CITIES.length];
    const ipH = await clientIpHash(request, getSecret(env));
    const ua = (request.headers.get("user-agent") || "").slice(0, 140);
    await db.batch([
      db.prepare("UPDATE pages SET views_count = views_count + 1 WHERE id = ?").bind(pageRow.id),
      db.prepare(
        "INSERT INTO click_events (page_id, block_id, short_link_id, event_type, city, lat, lng, ip_hash, user_agent, created_at) VALUES (?, NULL, NULL, 'view', ?, ?, ?, ?, ?, ?)"
      ).bind(pageRow.id, city, lat, lng, ipH, ua, utcNowIso()),
    ]);
    const pageDict = parsePageRow(pageRow);
    pageDict.views_count = Number(pageDict.views_count || 0) + 1;
    const resolvedTheme = await resolvePageTheme(db, pageDict);
    const blocks = (blocksRes.results || []).map(parseBlockRow);
    return htmlResponse(
      renderPublicProfilePage({
        page: pageDict,
        blocks,
        theme: resolvedTheme,
        socialPlatforms: SOCIAL_PLATFORMS,
        commercePresets: COMMERCE_PRESETS,
        profileUrl: `${baseUrl}/@${pageDict.slug}`,
        baseUrl,
      })
    );
  }

  // 9. API Routes
  if (path.startsWith("/api/")) {
    return handleApi(path, method, request, url, env, db);
  }

  return htmlResponse(renderNotFoundPage({ slug: path.replace(/^\/+/, "") || "sayfa", baseUrl }), 404);
}

async function handleApi(path, method, request, url, env, db) {
  const secret = getSecret(env);

  // --- Public APIs ---
  if (path === "/api/public/check-slug" && method === "GET") {
    const raw = url.searchParams.get("slug") || "";
    try {
      const clean = normalizeSlug(raw);
      const exists = await db.prepare("SELECT 1 FROM pages WHERE slug = ?").bind(clean).first();
      return jsonResponse({
        available: !exists,
        slug: clean,
        reason: exists ? "Bu sayfa adresi başka bir kullanıcı tarafından alınmış." : "",
      });
    } catch (err) {
      return jsonResponse({ available: false, slug: raw.trim().toLowerCase(), reason: err.message });
    }
  }

  const pubBlockClick = path.match(/^\/api\/public\/blocks\/(\d+)\/click$/);
  if (pubBlockClick && method === "POST") {
    const blockId = Number(pubBlockClick[1]);
    const ipH = await clientIpHash(request, secret);
    if (!allowRate(`click:${ipH}:${blockId}`, 30, 60)) return jsonResponse({ ok: true });
    const row = await db.prepare("SELECT id, page_id FROM blocks WHERE id = ? AND is_active = 1").bind(blockId).first();
    if (!row) throw new ApiError(404, "Blok bulunamadı.");
    const [city, lat, lng] = TR_CITIES[blockId % TR_CITIES.length];
    const ua = (request.headers.get("user-agent") || "").slice(0, 140);
    await db.batch([
      db.prepare("UPDATE blocks SET clicks_count = clicks_count + 1 WHERE id = ?").bind(blockId),
      db.prepare(
        "INSERT INTO click_events (page_id, block_id, short_link_id, event_type, city, lat, lng, ip_hash, user_agent, created_at) VALUES (?, ?, NULL, 'click', ?, ?, ?, ?, ?, ?)"
      ).bind(row.page_id, blockId, city, lat, lng, ipH, ua, utcNowIso()),
    ]);
    return jsonResponse({ ok: true });
  }

  const pubSocialClick = path.match(/^\/api\/public\/pages\/(\d+)\/social-click$/);
  if (pubSocialClick && method === "POST") {
    const pageId = Number(pubSocialClick[1]);
    const ipH = await clientIpHash(request, secret);
    if (!allowRate(`sclick:${ipH}:${pageId}`, 30, 60)) return jsonResponse({ ok: true });
    const row = await db.prepare("SELECT id FROM pages WHERE id = ? AND is_published = 1").bind(pageId).first();
    if (!row) throw new ApiError(404, "Sayfa bulunamadı.");
    const [city, lat, lng] = TR_CITIES[pageId % TR_CITIES.length];
    const ua = (request.headers.get("user-agent") || "").slice(0, 140);
    await db.batch([
      db.prepare("UPDATE pages SET social_clicks_count = COALESCE(social_clicks_count, 0) + 1 WHERE id = ?").bind(pageId),
      db.prepare(
        "INSERT INTO click_events (page_id, block_id, short_link_id, event_type, city, lat, lng, ip_hash, user_agent, created_at) VALUES (?, NULL, NULL, 'click', ?, ?, ?, ?, ?, ?)"
      ).bind(pageId, city, lat, lng, ipH, ua, utcNowIso()),
    ]);
    return jsonResponse({ ok: true });
  }

  if (path === "/api/public/contact" && method === "POST") {
    if (!verifySameOrigin(request)) throw new ApiError(403, "Geçersiz istek kaynağı.");
    const ipH = await clientIpHash(request, secret);
    if (!allowRate(`contact:${ipH}`, 6, 300)) {
      throw new ApiError(429, "Çok fazla mesaj gönderdiniz. Lütfen biraz bekleyin.");
    }
    const body = await readJsonBody(request);
    const name = String(body.name || "").trim().slice(0, 80);
    const subject = String(body.subject || "Genel Destek").trim().slice(0, 120) || "Genel Destek";
    const message = String(body.message || "").trim().slice(0, 2000);
    if (name.length < 2 || message.length < 8) {
      throw new ApiError(400, "Ad soyad (min 2) ve mesaj (min 8 karakter) gereklidir.");
    }
    let email;
    try {
      email = normalizeEmail(body.email);
    } catch (err) {
      throw new ApiError(400, err.message);
    }
    await db
      .prepare("INSERT INTO contact_messages (name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, 'new', ?)")
      .bind(name, email, subject, message, utcNowIso())
      .run();
    return jsonResponse({ ok: true });
  }

  if (path === "/api/public/report-page" && method === "POST") {
    if (!verifySameOrigin(request)) throw new ApiError(403, "Geçersiz istek kaynağı.");
    const ipH = await clientIpHash(request, secret);
    if (!allowRate(`report:${ipH}`, 6, 300)) {
      throw new ApiError(429, "Çok fazla ihbar gönderdiniz. Lütfen biraz bekleyin.");
    }
    const body = await readJsonBody(request);
    let slug;
    try {
      slug = normalizeSlug(body.slug);
    } catch (err) {
      throw new ApiError(400, err.message);
    }
    const pageRow = await db.prepare("SELECT id, slug, title FROM pages WHERE slug = ?").bind(slug).first();
    if (!pageRow) throw new ApiError(404, "İhbar edilen sayfa bulunamadı.");
    const reason = String(body.reason || "Diğer").trim().slice(0, 80) || "Diğer";
    const details = String(body.details || "").trim().slice(0, 1500);
    if (details.length < 8) {
      throw new ApiError(400, "Açıklama en az 8 karakter olmalıdır.");
    }
    let reporterEmail = "anonim@llinktr.com";
    const rawEmail = String(body.reporter_email || "").trim();
    if (rawEmail) {
      try {
        reporterEmail = normalizeEmail(rawEmail);
      } catch (err) {
        throw new ApiError(400, err.message);
      }
    }
    const subject = `İhbar: /@${pageRow.slug} — ${reason}`.slice(0, 120);
    const fullMessage = `Sayfa: ${pageRow.title} (/@${pageRow.slug})\nNeden: ${reason}\n\n${details}`.slice(0, 2000);
    await db
      .prepare("INSERT INTO contact_messages (name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, 'new', ?)")
      .bind(`/@${pageRow.slug} İhbarı`, reporterEmail, subject, fullMessage, utcNowIso())
      .run();
    return jsonResponse({ ok: true });
  }

  // --- Auth APIs ---
  if (path === "/api/auth/register" && method === "POST") {
    if (!verifySameOrigin(request)) throw new ApiError(403, "Geçersiz istek kaynağı.");
    const ipH = await clientIpHash(request, secret);
    if (!allowRate(`register:${ipH}`, 10, 300)) {
      throw new ApiError(429, "Çok fazla kayıt denemesi. Lütfen bekleyin.");
    }
    const body = await readJsonBody(request);
    let username, email, fullName, targetSlug;
    try {
      username = normalizeUsername(body.username);
      email = normalizeEmail(body.email);
      fullName = String(body.full_name || "").trim().slice(0, 80);
      if (fullName.length < 2) throw new Error("Ad soyad en az 2 karakter olmalıdır.");
      targetSlug = normalizeSlug(body.initial_slug || username.replace(/_/g, "-"));
      if (typeof body.password !== "string" || body.password.length < 8 || body.password.length > 128) {
        throw new Error("Parola 8-128 karakter arasında olmalıdır.");
      }
    } catch (err) {
      throw new ApiError(400, err.message);
    }

    const dupUser = await db.prepare("SELECT 1 FROM users WHERE username = ? OR email = ?").bind(username, email).first();
    if (dupUser) throw new ApiError(409, "Bu kullanıcı adı veya e-posta zaten kayıtlı.");
    const dupSlug = await db.prepare("SELECT 1 FROM pages WHERE slug = ?").bind(targetSlug).first();
    if (dupSlug) throw new ApiError(409, `/@${targetSlug} adresi zaten alınmış.`);

    const { hash: pwHash, salt: pwSalt } = await hashPassword(body.password);
    const now = utcNowIso();
    const uRes = await db
      .prepare("INSERT INTO users (username, email, full_name, password_hash, password_salt, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 'user', 1, ?)")
      .bind(username, email, fullName, pwHash, pwSalt, now)
      .run();
    const userId = Number(uRes.meta?.last_row_id);

    const pRes = await db
      .prepare(
        `INSERT INTO pages (user_id, slug, title, bio, avatar_url, cover_url, theme_id, accent_color, text_color, button_style, button_radius, layout_mode, is_published, is_featured, views_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, '/static/assets/images/avatar-selin.jpg', '', 'cyber_lime', '#D6FF00', '#F8FAFC', 'neon', 'rounded', 'bento', 1, 0, 0, ?, ?)`
      )
      .bind(userId, targetSlug, fullName, "llinktr ile tüm bağlantılarım tek adreste.", now, now)
      .run();
    const pageId = Number(pRes.meta?.last_row_id);

    await db
      .prepare(
        `INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at)
         VALUES (?, 'button', 'Web Sitem', '', 'https://llinktr.com', '{"highlight":true,"badge":""}', 'full', 1, 1, 0, ?, ?)`
      )
      .bind(pageId, now, now)
      .run();

    const { token, session } = await createSessionToken(userId, "user", secret);
    return jsonResponse(
      { ok: true, csrf_token: session.csrf, redirect: "/panel" },
      200,
      { "Set-Cookie": makeSessionCookieHeader(token, request, false) }
    );
  }

  if (path === "/api/auth/login" && method === "POST") {
    if (!verifySameOrigin(request)) throw new ApiError(403, "Geçersiz istek kaynağı.");
    const ipH = await clientIpHash(request, secret);
    if (!allowRate(`login:${ipH}`, 10, 120)) {
      throw new ApiError(429, "Çok fazla hatalı giriş denemesi.");
    }
    const body = await readJsonBody(request);
    const ident = String(body.identifier || "").trim().toLowerCase().replace(/^@+/, "");
    const user = await db.prepare("SELECT * FROM users WHERE email = ? OR username = ?").bind(ident, ident).first();
    if (!user || !(await verifyPassword(String(body.password || ""), user.password_hash, user.password_salt))) {
      throw new ApiError(401, "E-posta/kullanıcı adı veya parola hatalı.");
    }
    if (user.is_active !== 1) throw new ApiError(403, "Hesabınız askıya alınmış.");

    const { token, session } = await createSessionToken(user.id, user.role, secret);
    return jsonResponse(
      { ok: true, csrf_token: session.csrf, role: user.role, redirect: user.role === "admin" ? "/admin31" : "/panel" },
      200,
      { "Set-Cookie": makeSessionCookieHeader(token, request, false) }
    );
  }

  if (path === "/api/auth/logout" && method === "POST") {
    const authCtx = await loadActiveUser(request, env);
    if (authCtx && !checkCsrf(request, authCtx.session)) {
      throw new ApiError(403, "CSRF doğrulaması başarısız.");
    }
    return jsonResponse({ ok: true }, 200, { "Set-Cookie": makeSessionCookieHeader("", request, true) });
  }

  if (path === "/api/auth/me" && method === "GET") {
    const { user, session } = await requireUser(request, env);
    return jsonResponse({ user, csrf_token: session.csrf });
  }

  if ((path === "/api/auth/profile" || path === "/api/account/profile") && method === "PATCH") {
    const { user } = await requireUser(request, env);
    const body = await readJsonBody(request);
    const curRow = await db.prepare("SELECT email, password_hash, password_salt FROM users WHERE id = ?").bind(user.id).first();
    if (body.full_name !== undefined && body.full_name !== null) {
      const cleanName = String(body.full_name).trim().slice(0, 80);
      if (cleanName.length < 2) throw new ApiError(400, "Ad soyad en az 2 karakter olmalıdır.");
      await db.prepare("UPDATE users SET full_name = ? WHERE id = ?").bind(cleanName, user.id).run();
    }
    if (body.email !== undefined && body.email !== null && String(body.email).trim() !== "") {
      let cleanEmail;
      try {
        cleanEmail = normalizeEmail(body.email);
      } catch (err) {
        throw new ApiError(400, err.message);
      }
      if (cleanEmail !== String(curRow.email || "").toLowerCase()) {
        if (!body.current_password || !(await verifyPassword(String(body.current_password), curRow.password_hash, curRow.password_salt))) {
          throw new ApiError(400, "E-posta değişikliği için mevcut parolanız doğrulanmalıdır.");
        }
        const dup = await db.prepare("SELECT id FROM users WHERE email = ? AND id != ?").bind(cleanEmail, user.id).first();
        if (dup) throw new ApiError(409, "Bu e-posta adresi başka bir hesapta zaten kullanılıyor.");
        await db.prepare("UPDATE users SET email = ? WHERE id = ?").bind(cleanEmail, user.id).run();
        await recordAudit(db, user.id, "user_email_update", "user", user.id, { email: cleanEmail });
      }
    }
    if (body.new_password) {
      if (String(body.new_password).length < 8) throw new ApiError(400, "Yeni parola en az 8 karakter olmalıdır.");
      if (!body.current_password || !(await verifyPassword(String(body.current_password), curRow.password_hash, curRow.password_salt))) {
        throw new ApiError(400, "Mevcut parolanız hatalı.");
      }
      const { hash: pwHash, salt: pwSalt } = await hashPassword(String(body.new_password));
      await db.prepare("UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?").bind(pwHash, pwSalt, user.id).run();
    }
    const updated = await db
      .prepare("SELECT id, username, email, full_name, role, is_active FROM users WHERE id = ?")
      .bind(user.id)
      .first();
    return jsonResponse({ user: updated });
  }

  if (path === "/api/auth/account" && method === "DELETE") {
    const { user } = await requireUser(request, env);
    if (user.role === "admin") throw new ApiError(400, "Süper Admin hesabı buradan silinemez.");
    await db.prepare("DELETE FROM users WHERE id = ?").bind(user.id).run();
    return jsonResponse({ ok: true }, 200, { "Set-Cookie": makeSessionCookieHeader("", request, true) });
  }

  // --- Member Hub & Pages ---
  if (path === "/api/pages" && method === "GET") {
    const { user } = await requireUser(request, env);
    const rowsRes = await db
      .prepare(
        `SELECT p.*, COUNT(b.id) AS block_count,
                (COALESCE(SUM(b.clicks_count), 0) + COALESCE(p.social_clicks_count, 0)) AS total_clicks
         FROM pages p
         LEFT JOIN blocks b ON b.page_id = p.id
         WHERE p.user_id = ?
         GROUP BY p.id
         ORDER BY p.updated_at DESC, p.id DESC`
      )
      .bind(user.id)
      .all();
    const pages = [];
    for (const r of rowsRes.results || []) {
      const d = parsePageRow(r);
      d.resolved_theme = await resolvePageTheme(db, d);
      pages.push(d);
    }
    const shortRow = await db.prepare("SELECT COUNT(*) AS cnt FROM short_links WHERE user_id = ?").bind(user.id).first();
    return jsonResponse({
      pages,
      count: pages.length,
      limit: MAX_PAGES_PER_USER,
      short_links_count: Number(shortRow?.cnt || 0),
    });
  }

  if (path === "/api/pages" && method === "POST") {
    const { user } = await requireUser(request, env);
    const body = await readJsonBody(request);
    let cleanSlug, cleanTitle, avatarUrl, layoutMode;
    try {
      cleanSlug = normalizeSlug(body.slug);
      cleanTitle = String(body.title || "").trim().slice(0, 80);
      if (cleanTitle.length < 2) throw new Error("Sayfa başlığı en az 2 karakter olmalıdır.");
      avatarUrl = validateAssetOrImageUrl(body.avatar_url || "/static/assets/images/avatar-selin.jpg", { allowEmpty: false });
      layoutMode = ALLOWED_LAYOUTS.has(body.layout_mode) ? body.layout_mode : "bento";
    } catch (err) {
      throw new ApiError(400, err.message);
    }
    const cntRow = await db.prepare("SELECT COUNT(*) AS cnt FROM pages WHERE user_id = ?").bind(user.id).first();
    if (Number(cntRow?.cnt || 0) >= MAX_PAGES_PER_USER) {
      throw new ApiError(400, `En fazla ${MAX_PAGES_PER_USER} adet sayfa oluşturabilirsiniz.`);
    }
    const slugExists = await db.prepare("SELECT 1 FROM pages WHERE slug = ?").bind(cleanSlug).first();
    if (slugExists) throw new ApiError(409, `/@${cleanSlug} adresi zaten kullanılıyor.`);

    const validThemes = new Set((await listAllThemes(db, user.id, false)).map((t) => t.id));
    const themeId = validThemes.has(body.theme_id) ? body.theme_id : "cyber_lime";
    const now = utcNowIso();
    const res = await db
      .prepare(
        `INSERT INTO pages (user_id, slug, title, bio, avatar_url, cover_url, theme_id, accent_color, text_color, button_style, button_radius, layout_mode, is_published, is_featured, views_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, '', ?, '', '', '', 'rounded', ?, 1, 0, 0, ?, ?)`
      )
      .bind(user.id, cleanSlug, cleanTitle, String(body.bio || "").trim().slice(0, 280), avatarUrl, themeId, layoutMode, now, now)
      .run();
    const created = await db.prepare("SELECT * FROM pages WHERE id = ?").bind(Number(res.meta?.last_row_id)).first();
    return jsonResponse({ page: created }, 201);
  }

  const pageDupMatch = path.match(/^\/api\/pages\/(\d+)\/duplicate$/);
  if (pageDupMatch && method === "POST") {
    const { user } = await requireUser(request, env);
    const pageId = Number(pageDupMatch[1]);
    const orig = await getOwnedPageOr404(db, pageId, user.id);
    const cntRow = await db.prepare("SELECT COUNT(*) AS cnt FROM pages WHERE user_id = ?").bind(user.id).first();
    if (Number(cntRow?.cnt || 0) >= MAX_PAGES_PER_USER) {
      throw new ApiError(400, `En fazla ${MAX_PAGES_PER_USER} adet sayfa oluşturabilirsiniz.`);
    }
    const newSlug = `${orig.slug.slice(0, 30)}-${randomHex(2)}`;
    const now = utcNowIso();
    const res = await db
      .prepare(
        `INSERT INTO pages (
           user_id, slug, title, bio, avatar_url, cover_url, theme_id, accent_color, text_color,
           button_style, button_radius, custom_bg_url, layout_mode, social_icons_json, social_position,
           social_style, social_size, header_style, font_pair, bg_effect, card_bg_override,
           bg_color_override, footer_style, custom_css, is_published, is_featured, views_count, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?)`
      )
      .bind(
        user.id,
        newSlug,
        `${orig.title} (Kopya)`.slice(0, 80),
        orig.bio || "",
        orig.avatar_url,
        orig.cover_url || "",
        orig.theme_id,
        orig.accent_color || "",
        orig.text_color || "",
        orig.button_style || "",
        orig.button_radius || "rounded",
        orig.custom_bg_url || "",
        orig.layout_mode || "bento",
        orig.social_icons_json || "[]",
        orig.social_position || "top",
        orig.social_style || "glass",
        orig.social_size || "md",
        orig.header_style || "classic",
        orig.font_pair || "modern",
        orig.bg_effect || "static",
        orig.card_bg_override || "",
        orig.bg_color_override || "",
        orig.footer_style || "standard",
        orig.custom_css || "",
        now,
        now
      )
      .run();
    const newPid = Number(res.meta?.last_row_id);
    const origBlocks = (await db.prepare("SELECT * FROM blocks WHERE page_id = ? ORDER BY position ASC").bind(pageId).all()).results || [];
    if (origBlocks.length) {
      await db.batch(
        origBlocks.map((b) =>
          db
            .prepare(
              `INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
            )
            .bind(newPid, b.block_type, b.title, b.subtitle, b.url, b.config_json, b.size, b.position, b.is_active, now, now)
        )
      );
    }
    const created = await db.prepare("SELECT * FROM pages WHERE id = ?").bind(newPid).first();
    return jsonResponse({ page: created }, 201);
  }

  const pageDetailMatch = path.match(/^\/api\/pages\/(\d+)$/);
  if (pageDetailMatch && method === "GET") {
    const { user } = await requireUser(request, env);
    const pageId = Number(pageDetailMatch[1]);
    const page = await getOwnedPageOr404(db, pageId, user.id);
    const blockRes = await db.prepare("SELECT * FROM blocks WHERE page_id = ? ORDER BY position ASC, id ASC").bind(pageId).all();
    const blocks = (blockRes.results || []).map(parseBlockRow);
    const socialClicks = Number(page.social_clicks_count || 0);
    const totalClicks = blocks.reduce((acc, b) => acc + Number(b.clicks_count || 0), 0) + socialClicks;
    const views = Number(page.views_count || 0);
    const ctr = views > 0 ? Number(((totalClicks / views) * 100).toFixed(1)) : 0.0;

    const trendRes = await db
      .prepare(
        `SELECT substr(created_at, 1, 10) AS day,
                SUM(CASE WHEN event_type = 'view' THEN 1 ELSE 0 END) AS views,
                SUM(CASE WHEN event_type = 'click' THEN 1 ELSE 0 END) AS clicks
         FROM click_events WHERE page_id = ? GROUP BY day ORDER BY day DESC LIMIT 7`
      )
      .bind(pageId)
      .all();
    const trendMap = new Map((trendRes.results || []).map((r) => [r.day, { views: Number(r.views || 0), clicks: Number(r.clicks || 0) }]));
    const trendList = [];
    const nowMs = Date.now();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(nowMs - offset * 86400000);
      const isoD = d.toISOString().slice(0, 10);
      const counts = trendMap.get(isoD) || { views: 0, clicks: 0 };
      trendList.push({
        day: isoD,
        label: `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
        views: counts.views,
        clicks: counts.clicks,
      });
    }
    const resolvedTheme = await resolvePageTheme(db, page);
    return jsonResponse({
      page,
      resolved_theme: resolvedTheme,
      blocks,
      block_count: blocks.length,
      block_limit: MAX_BLOCKS_PER_PAGE,
      analytics: { views, clicks: totalClicks, social_clicks: socialClicks, ctr, trend: trendList },
    });
  }

  if (pageDetailMatch && method === "PATCH") {
    const { user } = await requireUser(request, env);
    const pageId = Number(pageDetailMatch[1]);
    const existing = await getOwnedPageOr404(db, pageId, user.id);
    const body = await readJsonBody(request);
    const updates = {};
    try {
      if (body.slug !== undefined && body.slug !== null) {
        const rawCand = String(body.slug).trim().toLowerCase().replace(/^@+/, "");
        if (rawCand !== existing.slug.toLowerCase()) {
          const cleanSlug = normalizeSlug(body.slug);
          const taken = await db.prepare("SELECT 1 FROM pages WHERE slug = ? AND id != ?").bind(cleanSlug, pageId).first();
          if (taken) throw new ApiError(409, `/@${cleanSlug} adresi zaten alınmış.`);
          updates.slug = cleanSlug;
        }
      }
      if (body.title !== undefined && body.title !== null) {
        const t = String(body.title).trim().slice(0, 80);
        if (t.length < 2) throw new Error("Başlık en az 2 karakter olmalıdır.");
        updates.title = t;
      }
      if (body.bio !== undefined && body.bio !== null) updates.bio = String(body.bio).trim().slice(0, 280);
      if (body.avatar_url !== undefined && body.avatar_url !== null) {
        updates.avatar_url = validateAssetOrImageUrl(body.avatar_url, { allowEmpty: false });
      }
      if (body.cover_url !== undefined && body.cover_url !== null) {
        updates.cover_url = validateAssetOrImageUrl(body.cover_url, { allowEmpty: true });
      }
      if (body.custom_bg_url !== undefined && body.custom_bg_url !== null) {
        updates.custom_bg_url = validateAssetOrImageUrl(body.custom_bg_url, { allowEmpty: true });
      }
      if (body.theme_id !== undefined && body.theme_id !== null) {
        const validThemes = new Set((await listAllThemes(db, user.id, false)).map((t) => t.id));
        if (!validThemes.has(body.theme_id)) throw new Error("Geçersiz tema seçimi.");
        updates.theme_id = body.theme_id;
      }
      if (body.accent_color !== undefined && body.accent_color !== null) updates.accent_color = validateHexColor(body.accent_color, { allowEmpty: true });
      if (body.text_color !== undefined && body.text_color !== null) updates.text_color = validateHexColor(body.text_color, { allowEmpty: true });
      if (body.button_style !== undefined && body.button_style !== null) {
        if (!ALLOWED_BUTTON_STYLES.has(body.button_style)) throw new Error("Geçersiz buton stili.");
        updates.button_style = body.button_style;
      }
      if (body.button_radius !== undefined && body.button_radius !== null) {
        if (!ALLOWED_RADIUS.has(body.button_radius)) throw new Error("Geçersiz buton köşesi.");
        updates.button_radius = body.button_radius;
      }
      if (body.layout_mode !== undefined && body.layout_mode !== null) {
        if (!ALLOWED_LAYOUTS.has(body.layout_mode)) throw new Error("Geçersiz düzen modu.");
        updates.layout_mode = body.layout_mode;
      }
      if (body.is_published !== undefined && body.is_published !== null) {
        updates.is_published = body.is_published ? 1 : 0;
      }
      if (Array.isArray(body.social_icons)) {
        const cleanIcons = [];
        for (const item of body.social_icons.slice(0, 12)) {
          if (!item || typeof item !== "object") continue;
          const plat = String(item.platform || "").trim().toLowerCase();
          const rawU = String(item.url || "").trim();
          if (!SOCIAL_PLATFORMS[plat]) throw new Error(`Desteklenmeyen sosyal medya platformu: ${plat}`);
          if (!rawU) continue;
          cleanIcons.push({ platform: plat, url: normalizeSocialTarget(plat, rawU) });
        }
        updates.social_icons_json = JSON.stringify(cleanIcons);
      }
      if (body.social_position !== undefined && body.social_position !== null) {
        if (!["top", "bottom"].includes(body.social_position)) throw new Error("Geçersiz sosyal medya konumu.");
        updates.social_position = body.social_position;
      }
      if (body.social_style !== undefined && body.social_style !== null) {
        if (!["glass", "solid", "outline", "brand"].includes(body.social_style)) throw new Error("Geçersiz sosyal medya ikon stili.");
        updates.social_style = body.social_style;
      }
      if (body.social_size !== undefined && body.social_size !== null) {
        if (!["sm", "md", "lg"].includes(body.social_size)) throw new Error("Geçersiz sosyal medya ikon boyutu.");
        updates.social_size = body.social_size;
      }
      if (body.header_style !== undefined && body.header_style !== null) {
        if (!ALLOWED_HEADER_STYLES.has(body.header_style)) throw new Error("Geçersiz üst kısım stili.");
        updates.header_style = body.header_style;
      }
      if (body.font_pair !== undefined && body.font_pair !== null) {
        const normFont = body.font_pair === "" || body.font_pair === "default" ? "modern" : body.font_pair;
        if (!FONT_PAIR_IDS.has(normFont)) throw new Error("Geçersiz font eşleşmesi.");
        updates.font_pair = normFont;
      }
      if (body.bg_effect !== undefined && body.bg_effect !== null) {
        if (!ALLOWED_BG_EFFECTS.has(body.bg_effect)) throw new Error("Geçersiz efekt seçimi.");
        updates.bg_effect = body.bg_effect;
      }
      if (body.card_bg_override !== undefined && body.card_bg_override !== null) {
        updates.card_bg_override = validateHexColor(body.card_bg_override, { allowEmpty: true });
      }
      if (body.bg_color_override !== undefined && body.bg_color_override !== null) {
        updates.bg_color_override = validateHexColor(body.bg_color_override, { allowEmpty: true });
      }
      if (body.footer_style !== undefined && body.footer_style !== null) {
        if (!["standard", "minimal"].includes(body.footer_style)) throw new Error("Geçersiz alt bilgi stili.");
        updates.footer_style = body.footer_style;
      }
      if (body.custom_css !== undefined && body.custom_css !== null) {
        updates.custom_css = sanitizeCustomCss(body.custom_css);
      }
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(400, err.message);
    }

    if (Object.keys(updates).length > 0) {
      updates.updated_at = utcNowIso();
      const cols = Object.keys(updates).map((k) => `${k} = ?`).join(", ");
      await db.prepare(`UPDATE pages SET ${cols} WHERE id = ?`).bind(...Object.values(updates), pageId).run();
    }
    const updated = parsePageRow(await db.prepare("SELECT * FROM pages WHERE id = ?").bind(pageId).first());
    const resolvedTheme = await resolvePageTheme(db, updated);
    return jsonResponse({ page: updated, resolved_theme: resolvedTheme });
  }

  if (pageDetailMatch && method === "DELETE") {
    const { user } = await requireUser(request, env);
    const pageId = Number(pageDetailMatch[1]);
    await getOwnedPageOr404(db, pageId, user.id);
    await db.prepare("DELETE FROM pages WHERE id = ? AND user_id = ?").bind(pageId, user.id).run();
    return jsonResponse({ ok: true });
  }

  // --- Blocks ---
  const createBlockHelper = async (pageId, userId, btype, title, subtitle, targetUrl, size, cfg, isActive = true) => {
    await getOwnedPageOr404(db, pageId, userId);
    const { cleanTitle, cleanSubtitle, cleanUrl, cleanSize, cleanCfg } = await prepareBlockFields(btype, title, subtitle, targetUrl, size, cfg);
    const stats = await db.prepare("SELECT COUNT(*) AS cnt, COALESCE(MAX(position), 0) AS max_pos FROM blocks WHERE page_id = ?").bind(pageId).first();
    if (Number(stats?.cnt || 0) >= MAX_BLOCKS_PER_PAGE) {
      throw new ApiError(400, `Bir sayfaya en fazla ${MAX_BLOCKS_PER_PAGE} blok ekleyebilirsiniz.`);
    }
    const now = utcNowIso();
    const res = await db
      .prepare(
        `INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
      )
      .bind(pageId, btype, cleanTitle, cleanSubtitle, cleanUrl, JSON.stringify(cleanCfg), cleanSize, Number(stats?.max_pos || 0) + 1, isActive ? 1 : 0, now, now)
      .run();
    await db.prepare("UPDATE pages SET updated_at = ? WHERE id = ?").bind(now, pageId).run();
    const created = await db.prepare("SELECT * FROM blocks WHERE id = ?").bind(Number(res.meta?.last_row_id)).first();
    return parseBlockRow(created);
  };

  const blocksMatch = path.match(/^\/api\/pages\/(\d+)\/blocks$/);
  if (blocksMatch && method === "POST") {
    const { user } = await requireUser(request, env);
    const body = await readJsonBody(request);
    const block = await createBlockHelper(
      Number(blocksMatch[1]),
      user.id,
      body.block_type,
      body.title,
      body.subtitle,
      body.url,
      body.size,
      body.config,
      body.is_active !== false
    );
    return jsonResponse({ block }, 201);
  }

  const smartMatch = path.match(/^\/api\/pages\/(\d+)\/blocks\/smart$/);
  if (smartMatch && method === "POST") {
    const { user } = await requireUser(request, env);
    const body = await readJsonBody(request);
    let raw = String(body.raw_url || "").trim();
    if (!raw.includes("://") && !/^mailto:|^tel:/i.test(raw)) raw = `https://${raw}`;
    const detected = detectUrlPreset(raw);
    const btype = detected.block_type;
    const title = String(body.custom_title || "").trim() || detected.title || "Bağlantı";
    let cfg = {};
    let subtitle = "";
    if (btype === "social") {
      cfg = { platform: detected.platform };
      subtitle = raw.replace(/^https?:\/\//i, "").slice(0, 48);
    } else if (btype === "commerce") {
      cfg = { store: detected.store };
      subtitle = COMMERCE_PRESETS[detected.store]?.badge || "Mağaza";
    } else if (btype === "map") {
      cfg = { query: raw };
    } else if (btype === "contact") {
      if (detected.email) cfg.email = detected.email;
      if (detected.phone) cfg.phone = detected.phone;
    } else {
      cfg = { highlight: false, badge: "" };
    }
    const block = await createBlockHelper(Number(smartMatch[1]), user.id, btype, title, subtitle, raw, "full", cfg, true);
    return jsonResponse({ block }, 201);
  }

  const blockItemMatch = path.match(/^\/api\/pages\/(\d+)\/blocks\/(\d+)$/);
  if (blockItemMatch && method === "PATCH") {
    const { user } = await requireUser(request, env);
    const pageId = Number(blockItemMatch[1]);
    const blockId = Number(blockItemMatch[2]);
    await getOwnedPageOr404(db, pageId, user.id);
    const row = await db.prepare("SELECT * FROM blocks WHERE id = ? AND page_id = ?").bind(blockId, pageId).first();
    if (!row) throw new ApiError(404, "Blok bulunamadı.");
    const existing = parseBlockRow(row);
    const body = await readJsonBody(request);

    const { cleanTitle, cleanSubtitle, cleanUrl, cleanSize, cleanCfg } = await prepareBlockFields(
      existing.block_type,
      body.title !== undefined && body.title !== null ? body.title : existing.title,
      body.subtitle !== undefined && body.subtitle !== null ? body.subtitle : existing.subtitle,
      body.url !== undefined && body.url !== null ? body.url : existing.url,
      body.size !== undefined && body.size !== null ? body.size : existing.size,
      body.config !== undefined && body.config !== null ? body.config : existing.config
    );
    const nextActive = body.is_active === undefined || body.is_active === null ? existing.is_active : body.is_active ? 1 : 0;
    const now = utcNowIso();
    await db.batch([
      db
        .prepare("UPDATE blocks SET title = ?, subtitle = ?, url = ?, config_json = ?, size = ?, is_active = ?, updated_at = ? WHERE id = ? AND page_id = ?")
        .bind(cleanTitle, cleanSubtitle, cleanUrl, JSON.stringify(cleanCfg), cleanSize, nextActive, now, blockId, pageId),
      db.prepare("UPDATE pages SET updated_at = ? WHERE id = ?").bind(now, pageId),
    ]);
    const updated = await db.prepare("SELECT * FROM blocks WHERE id = ?").bind(blockId).first();
    return jsonResponse({ block: parseBlockRow(updated) });
  }

  if (blockItemMatch && method === "DELETE") {
    const { user } = await requireUser(request, env);
    const pageId = Number(blockItemMatch[1]);
    const blockId = Number(blockItemMatch[2]);
    await getOwnedPageOr404(db, pageId, user.id);
    const res = await db.prepare("DELETE FROM blocks WHERE id = ? AND page_id = ?").bind(blockId, pageId).run();
    if (!res.meta?.changes) throw new ApiError(404, "Blok bulunamadı.");
    await normalizeBlockPositions(db, pageId);
    return jsonResponse({ ok: true });
  }

  const blockDupMatch = path.match(/^\/api\/pages\/(\d+)\/blocks\/(\d+)\/duplicate$/);
  if (blockDupMatch && method === "POST") {
    const { user } = await requireUser(request, env);
    const pageId = Number(blockDupMatch[1]);
    const blockId = Number(blockDupMatch[2]);
    await getOwnedPageOr404(db, pageId, user.id);
    const orig = await db.prepare("SELECT * FROM blocks WHERE id = ? AND page_id = ?").bind(blockId, pageId).first();
    if (!orig) throw new ApiError(404, "Blok bulunamadı.");
    const stats = await db.prepare("SELECT COUNT(*) AS cnt, COALESCE(MAX(position), 0) AS max_pos FROM blocks WHERE page_id = ?").bind(pageId).first();
    if (Number(stats?.cnt || 0) >= MAX_BLOCKS_PER_PAGE) {
      throw new ApiError(400, `En fazla ${MAX_BLOCKS_PER_PAGE} blok ekleyebilirsiniz.`);
    }
    const now = utcNowIso();
    const ins = await db
      .prepare(
        `INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
      )
      .bind(pageId, orig.block_type, `${orig.title} (Kopya)`.slice(0, 100), orig.subtitle, orig.url, orig.config_json, orig.size, Number(stats?.max_pos || 0) + 1, orig.is_active, now, now)
      .run();
    const created = await db.prepare("SELECT * FROM blocks WHERE id = ?").bind(Number(ins.meta?.last_row_id)).first();
    return jsonResponse({ block: parseBlockRow(created) }, 201);
  }

  const blockMoveMatch = path.match(/^\/api\/pages\/(\d+)\/blocks\/(\d+)\/move$/);
  if (blockMoveMatch && method === "POST") {
    const { user } = await requireUser(request, env);
    const pageId = Number(blockMoveMatch[1]);
    const blockId = Number(blockMoveMatch[2]);
    await getOwnedPageOr404(db, pageId, user.id);
    const body = await readJsonBody(request);
    const rows = (await db.prepare("SELECT id FROM blocks WHERE page_id = ? ORDER BY position ASC, id ASC").bind(pageId).all()).results || [];
    const ids = rows.map((r) => r.id);
    const idx = ids.indexOf(blockId);
    if (idx === -1) throw new ApiError(404, "Blok bulunamadı.");
    const swapIdx = body.direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx >= 0 && swapIdx < ids.length) {
      [ids[idx], ids[swapIdx]] = [ids[swapIdx], ids[idx]];
      const stmts = ids.map((bid, p) => db.prepare("UPDATE blocks SET position = ? WHERE id = ?").bind(p + 1, bid));
      stmts.push(db.prepare("UPDATE pages SET updated_at = ? WHERE id = ?").bind(utcNowIso(), pageId));
      await db.batch(stmts);
    }
    const updatedRows = (await db.prepare("SELECT * FROM blocks WHERE page_id = ? ORDER BY position ASC, id ASC").bind(pageId).all()).results || [];
    return jsonResponse({ blocks: updatedRows.map(parseBlockRow) });
  }

  const reorderMatch = path.match(/^\/api\/pages\/(\d+)\/blocks\/reorder$/);
  if (reorderMatch && method === "POST") {
    const { user } = await requireUser(request, env);
    const pageId = Number(reorderMatch[1]);
    await getOwnedPageOr404(db, pageId, user.id);
    const body = await readJsonBody(request);
    const blockIds = Array.isArray(body.block_ids) ? body.block_ids.map(Number) : [];
    const existingRows = (await db.prepare("SELECT id FROM blocks WHERE page_id = ?").bind(pageId).all()).results || [];
    const existingSet = new Set(existingRows.map((r) => r.id));
    if (blockIds.length !== existingSet.size || blockIds.some((id) => !existingSet.has(id))) {
      throw new ApiError(400, "Blok listesi eşleşmiyor.");
    }
    const stmts = blockIds.map((bid, p) => db.prepare("UPDATE blocks SET position = ? WHERE id = ? AND page_id = ?").bind(p + 1, bid, pageId));
    stmts.push(db.prepare("UPDATE pages SET updated_at = ? WHERE id = ?").bind(utcNowIso(), pageId));
    await db.batch(stmts);
    return jsonResponse({ ok: true });
  }

  const restoreMatch = path.match(/^\/api\/pages\/(\d+)\/restore-snapshot$/);
  if (restoreMatch && method === "POST") {
    const { user } = await requireUser(request, env);
    const pageId = Number(restoreMatch[1]);
    const existing = await getOwnedPageOr404(db, pageId, user.id);
    const body = await readJsonBody(request);
    const pData = body.page && typeof body.page === "object" ? body.page : {};
    const blocksIn = Array.isArray(body.blocks) ? body.blocks : [];

    let cleanSlug = existing.slug;
    const rawSlug = String(pData.slug || cleanSlug).trim().toLowerCase().replace(/^@+/, "");
    if (rawSlug && rawSlug !== existing.slug.toLowerCase()) {
      try {
        const cand = normalizeSlug(rawSlug);
        const dup = await db.prepare("SELECT 1 FROM pages WHERE slug = ? AND id != ?").bind(cand, pageId).first();
        if (!dup) cleanSlug = cand;
      } catch {}
    }

    const cleanIcons = [];
    for (const it of (pData.social_icons || []).slice(0, 12)) {
      if (it && SOCIAL_PLATFORMS[String(it.platform || "").toLowerCase()] && String(it.url || "").trim()) {
        try {
          cleanIcons.push({
            platform: String(it.platform).toLowerCase(),
            url: normalizeSocialTarget(String(it.platform).toLowerCase(), String(it.url)),
          });
        } catch {}
      }
    }

    const preparedBlocks = [];
    for (const b of blocksIn.slice(0, MAX_BLOCKS_PER_PAGE)) {
      if (!b || typeof b !== "object") continue;
      try {
        const bt = String(b.block_type || "button");
        const { cleanTitle, cleanSubtitle, cleanUrl, cleanSize, cleanCfg } = await prepareBlockFields(
          bt,
          b.title || "",
          b.subtitle || "",
          b.url || "",
          b.size || "full",
          b.config || {}
        );
        preparedBlocks.push([bt, cleanTitle, cleanSubtitle, cleanUrl, JSON.stringify(cleanCfg), cleanSize, b.is_active !== false ? 1 : 0, Number(b.clicks_count || 0)]);
      } catch {}
    }

    const now = utcNowIso();
    const stmts = [
      db
        .prepare(
          `UPDATE pages SET
             slug = ?, title = ?, bio = ?, avatar_url = ?, cover_url = ?, custom_bg_url = ?,
             theme_id = ?, accent_color = ?, text_color = ?, button_style = ?, button_radius = ?,
             layout_mode = ?, social_icons_json = ?, social_position = ?, social_style = ?, social_size = ?,
             header_style = ?, font_pair = ?, bg_effect = ?, card_bg_override = ?, bg_color_override = ?,
             footer_style = ?, custom_css = ?, is_published = ?, updated_at = ?
           WHERE id = ?`
        )
        .bind(
          cleanSlug,
          String(pData.title || existing.title).trim().slice(0, 80),
          String(pData.bio !== undefined && pData.bio !== null ? pData.bio : existing.bio).trim().slice(0, 280),
          validateAssetOrImageUrl(String(pData.avatar_url || existing.avatar_url), { allowEmpty: false }),
          validateAssetOrImageUrl(String(pData.cover_url || ""), { allowEmpty: true }),
          validateAssetOrImageUrl(String(pData.custom_bg_url || ""), { allowEmpty: true }),
          String(pData.theme_id || existing.theme_id),
          validateHexColor(String(pData.accent_color || ""), { allowEmpty: true }),
          validateHexColor(String(pData.text_color || ""), { allowEmpty: true }),
          ALLOWED_BUTTON_STYLES.has(pData.button_style) ? pData.button_style : "",
          ALLOWED_RADIUS.has(pData.button_radius) ? pData.button_radius : "rounded",
          ALLOWED_LAYOUTS.has(pData.layout_mode) ? pData.layout_mode : "bento",
          JSON.stringify(cleanIcons),
          ["top", "bottom"].includes(pData.social_position) ? pData.social_position : "top",
          ["glass", "solid", "outline", "brand"].includes(pData.social_style) ? pData.social_style : "glass",
          ["sm", "md", "lg"].includes(pData.social_size) ? pData.social_size : "md",
          ALLOWED_HEADER_STYLES.has(pData.header_style) ? pData.header_style : "classic",
          FONT_PAIR_IDS.has(pData.font_pair) ? pData.font_pair : "modern",
          ALLOWED_BG_EFFECTS.has(pData.bg_effect) ? pData.bg_effect : "static",
          validateHexColor(String(pData.card_bg_override || ""), { allowEmpty: true }),
          validateHexColor(String(pData.bg_color_override || ""), { allowEmpty: true }),
          ["standard", "minimal"].includes(pData.footer_style) ? pData.footer_style : "standard",
          sanitizeCustomCss(String(pData.custom_css || "")),
          pData.is_published !== false ? 1 : 0,
          now,
          pageId
        ),
      db.prepare("DELETE FROM blocks WHERE page_id = ?").bind(pageId),
      ...preparedBlocks.map(([bt, t, sub, u, cfgJson, sz, act, clicks], i) =>
        db
          .prepare(
            `INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(pageId, bt, t, sub, u, cfgJson, sz, i + 1, act, clicks, now, now)
      ),
    ];
    await db.batch(stmts);
    return jsonResponse({ ok: true });
  }

  // --- Themes ---
  if (path === "/api/themes" && method === "GET") {
    const { user } = await requireUser(request, env);
    const themes = await listAllThemes(db, user.id, false);
    return jsonResponse({ themes });
  }

  if (path === "/api/themes/custom" && method === "POST") {
    const { user } = await requireUser(request, env);
    const body = await readJsonBody(request);
    let bgCss, bgSize, textColor, accentColor, buttonText;
    try {
      const c1 = validateHexColor(body.bg_primary || "#07090C", { allowEmpty: false });
      const c2 = validateHexColor(body.bg_secondary || "#16213E", { allowEmpty: false });
      textColor = validateHexColor(body.text_color || "#F8FAFC", { allowEmpty: false });
      accentColor = validateHexColor(body.accent_color || "#D6FF00", { allowEmpty: false });
      buttonText = validateHexColor(body.button_text || "#07090C", { allowEmpty: false });
      if (body.bg_type === "photo" && String(body.bg_image_url || "").trim()) {
        const img = validateAssetOrImageUrl(body.bg_image_url, { allowEmpty: false });
        bgCss = `linear-gradient(rgba(0,0,0,0.42), rgba(0,0,0,0.74)), url('${img}') center center / cover no-repeat`;
        bgSize = "cover";
      } else if (body.bg_type === "solid") {
        bgCss = `linear-gradient(180deg, ${c1} 0%, ${c1} 100%)`;
        bgSize = "auto";
      } else if (body.bg_type === "grid") {
        bgCss = `linear-gradient(rgba(214,255,0,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(214,255,0,0.12) 1px, transparent 1px), ${c1}`;
        bgSize = "30px 30px, 30px 30px, auto";
      } else {
        bgCss = `linear-gradient(145deg, ${c1} 0%, ${c2} 100%)`;
        bgSize = "auto";
      }
    } catch (err) {
      throw new ApiError(400, err.message);
    }
    const name = String(body.name || "").trim().slice(0, 60);
    if (name.length < 2) throw new ApiError(400, "Tema adı en az 2 karakter olmalıdır.");
    const themeId = `u${user.id}_${randomHex(4)}`;
    const bStyle = ["solid", "glass", "outline", "neon", "brutal"].includes(body.button_style) ? body.button_style : "solid";
    const isDark = body.is_dark !== false;
    const muted = isDark ? "rgba(248, 250, 252, 0.76)" : "rgba(15, 23, 42, 0.72)";

    await db
      .prepare(
        `INSERT INTO custom_themes (
           id, owner_user_id, scope, name, category, description,
           bg_css, bg_size, card_bg, card_border, text_color, muted_color,
           accent_color, button_bg, button_text, button_border, button_style, is_dark, is_active, created_at
         ) VALUES (?, ?, 'user', ?, 'custom', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .bind(
        themeId,
        user.id,
        name,
        String(body.description || "Kişisel özel tema").trim().slice(0, 200),
        bgCss,
        bgSize,
        String(body.card_bg || "rgba(15, 21, 32, 0.88)").trim().slice(0, 80),
        String(body.card_border || "rgba(214, 255, 0, 0.30)").trim().slice(0, 80),
        textColor,
        muted,
        accentColor,
        accentColor,
        buttonText,
        accentColor,
        bStyle,
        isDark ? 1 : 0,
        utcNowIso()
      )
      .run();
    const themes = await listAllThemes(db, user.id, false);
    const createdTheme = themes.find((t) => t.id === themeId);
    return jsonResponse({ theme: createdTheme }, 201);
  }

  const customThemeDelMatch = path.match(/^\/api\/themes\/custom\/([a-zA-Z0-9_-]+)$/);
  if (customThemeDelMatch && method === "DELETE") {
    const { user } = await requireUser(request, env);
    const themeId = customThemeDelMatch[1];
    const row = await db.prepare("SELECT owner_user_id, scope FROM custom_themes WHERE id = ?").bind(themeId).first();
    if (!row) throw new ApiError(404, "Tema bulunamadı.");
    if (row.scope !== "user" || row.owner_user_id !== user.id) {
      throw new ApiError(403, "Bu temayı silme yetkiniz yok.");
    }
    await db.batch([
      db.prepare("DELETE FROM custom_themes WHERE id = ?").bind(themeId),
      db.prepare("UPDATE pages SET theme_id = 'cyber_lime' WHERE user_id = ? AND theme_id = ?").bind(user.id, themeId),
    ]);
    return jsonResponse({ ok: true });
  }

  // --- Media Gallery & 250 KB Data URL Upload (Free D1 persistence, zero R2 needed) ---
  if (path === "/api/media/gallery" && method === "GET") {
    const { user } = await requireUser(request, env);
    const items = [
      ...GALLERY_IMAGES.map(([name, label]) => ({ url: `/static/assets/images/${name}`, label, category: "Hazır Galeri" })),
      ...GALLERY_THEMES.map(([name, label]) => ({ url: `/static/assets/themes/${name}`, label, category: "Tema Fotoğrafları" })),
    ];
    const userUploads = (
      await db.prepare("SELECT url, filename, label FROM user_uploads WHERE user_id = ? ORDER BY id DESC LIMIT 100").bind(user.id).all()
    ).results || [];
    for (const r of userUploads) {
      items.push({ url: r.url, label: r.label || `Yüklemem (${String(r.filename || "").slice(0, 10)})`, category: "Yüklemelerim" });
    }
    return jsonResponse({ items });
  }

  if (path === "/api/media/upload" && method === "POST") {
    const { user } = await requireUser(request, env);
    const ct = (request.headers.get("content-type") || "").toLowerCase();
    let dataUrl = "";
    let origName = "gorsel";

    if (ct.includes("application/json")) {
      const body = await readJsonBody(request);
      origName = String(body.filename || "gorsel").split(".")[0].slice(0, 32) || "Yüklenen";
      dataUrl = validateAssetOrImageUrl(body.data_url || "", { allowEmpty: false });
      if (!dataUrl.startsWith("data:image/")) {
        throw new ApiError(400, "Sadece sıkıştırılmış Base64 Data URL (PNG/JPG/WebP/GIF) kabul edilir.");
      }
    } else if (ct.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!file || typeof file === "string") throw new ApiError(400, "Dosya alanı ('file') gereklidir.");
      origName = String(file.name || "gorsel").split(".")[0].slice(0, 32) || "Yüklenen";
      const buf = new Uint8Array(await file.arrayBuffer());
      if (!buf.length) throw new ApiError(400, "Boş dosya yüklenemez.");
      if (buf.length > MAX_UPLOAD_RAW_BYTES) {
        throw new ApiError(400, "Görsel otomatik sıkıştırıldıktan sonra bile 250 KB sınırını aşıyor; lütfen farklı bir fotoğraf veya https:// görsel bağlantısı kullanın.");
      }
      const mime = detectMimeFromMagic(buf);
      if (!mime) throw new ApiError(400, "Geçerli bir PNG, JPG, WebP veya GIF görseli yükleyin.");
      dataUrl = bytesToDataUrl(buf, mime);
      dataUrl = validateAssetOrImageUrl(dataUrl, { allowEmpty: false });
    } else {
      throw new ApiError(400, "Desteklenmeyen içerik türü.");
    }

    const filename = `u${user.id}-${randomHex(6)}`;
    const existingUpload = await db
      .prepare("SELECT id FROM user_uploads WHERE user_id = ? AND url = ?")
      .bind(user.id, dataUrl)
      .first();
    if (existingUpload) {
      await db
        .prepare("UPDATE user_uploads SET label = ?, created_at = ? WHERE id = ?")
        .bind(`Yüklemem (${origName})`, utcNowIso(), existingUpload.id)
        .run();
    } else {
      await db
        .prepare("INSERT INTO user_uploads (user_id, filename, url, label, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(user.id, filename, dataUrl, `Yüklemem (${origName})`, utcNowIso())
        .run();
    }
    return jsonResponse({ ok: true, url: dataUrl });
  }

  if (path === "/api/maps/resolve" && method === "POST") {
    const { user } = await requireUser(request, env);
    if (!allowRate(`map_resolve:${user.id}`, 30, 300)) {
      throw new ApiError(429, "Çok fazla konum arama isteği. Lütfen biraz bekleyin.");
    }
    const body = await readJsonBody(request);
    try {
      const location = await resolveMapLocation(body.query || "");
      return jsonResponse({ ok: true, location });
    } catch (err) {
      throw new ApiError(400, err.message || "Konum çözümlenemedi.");
    }
  }

  // --- Short Links ---
  if (path === "/api/short-links" && method === "GET") {
    const authCtx = await loadActiveUser(request, env);
    if (!authCtx) return jsonResponse({ short_links: [], authenticated: false });
    const rows = (await db.prepare("SELECT * FROM short_links WHERE user_id = ? ORDER BY id DESC").bind(authCtx.user.id).all()).results || [];
    return jsonResponse({ short_links: rows, authenticated: true });
  }

  if (path === "/api/short-links" && method === "POST") {
    const ipH = await clientIpHash(request, secret);
    if (!allowRate(`shortlink:${ipH}`, 25, 300)) {
      throw new ApiError(429, "Çok fazla kısa link oluşturma isteği. Lütfen biraz sonra tekrar deneyin.");
    }
    const authCtx = await loadActiveUser(request, env);
    let uid = null;
    if (authCtx) {
      if (!checkCsrf(request, authCtx.session)) throw new ApiError(403, "CSRF doğrulaması başarısız.");
      uid = authCtx.user.id;
    } else if (!verifySameOrigin(request)) {
      throw new ApiError(403, "Geçersiz istek kaynağı.");
    }

    const body = await readJsonBody(request);
    let orig, customCode;
    try {
      orig = validateSafeUrl(body.original_url, { allowEmpty: false });
      customCode = body.custom_code ? normalizeShortCode(body.custom_code) : null;
    } catch (err) {
      throw new ApiError(400, err.message);
    }

    let code = "";
    if (customCode) {
      if (RESERVED_SLUGS.has(customCode)) {
        throw new ApiError(400, `'${customCode}' sistem tarafından ayrılmış bir kısa koddur.`);
      }
      const dup = await db.prepare("SELECT 1 FROM short_links WHERE code = ?").bind(customCode).first();
      if (dup) throw new ApiError(409, "Bu kısa kod zaten kullanımda.");
      code = customCode;
    } else {
      for (let i = 0; i < 8; i++) {
        const cand = randomHex(3);
        if (RESERVED_SLUGS.has(cand)) continue;
        const dup = await db.prepare("SELECT 1 FROM short_links WHERE code = ?").bind(cand).first();
        if (!dup) {
          code = cand;
          break;
        }
      }
      if (!code) throw new ApiError(503, "Kısa kod üretilemedi, lütfen tekrar deneyin.");
    }

    const ins = await db
      .prepare("INSERT INTO short_links (user_id, code, original_url, title, clicks_count, is_active, created_at) VALUES (?, ?, ?, ?, 0, 1, ?)")
      .bind(uid, code, orig, String(body.title || "").trim().slice(0, 100), utcNowIso())
      .run();
    const row = await db.prepare("SELECT * FROM short_links WHERE id = ?").bind(Number(ins.meta?.last_row_id)).first();
    return jsonResponse({ short_link: row }, 201);
  }

  const shortDelMatch = path.match(/^\/api\/short-links\/(\d+)$/);
  if (shortDelMatch && method === "DELETE") {
    const { user } = await requireUser(request, env);
    const linkId = Number(shortDelMatch[1]);
    const row = await db.prepare("SELECT user_id FROM short_links WHERE id = ?").bind(linkId).first();
    if (!row) throw new ApiError(404, "Kısa link bulunamadı.");
    if (row.user_id !== user.id && user.role !== "admin") throw new ApiError(403, "Bu kısa linki silme yetkiniz yok.");
    await db.prepare("DELETE FROM short_links WHERE id = ?").bind(linkId).run();
    return jsonResponse({ ok: true });
  }

  // --- Super Admin31 APIs ---
  if (path === "/api/admin31/login" && method === "POST") {
    if (!verifySameOrigin(request)) throw new ApiError(403, "Geçersiz istek kaynağı.");
    const ipH = await clientIpHash(request, secret);
    if (!allowRate(`admin31-login:${ipH}`, 8, 120)) {
      throw new ApiError(429, "Çok fazla yönetici giriş denemesi.");
    }
    const body = await readJsonBody(request);
    const ident = String(body.identifier || "").trim().toLowerCase().replace(/^@+/, "");
    const user = await db.prepare("SELECT * FROM users WHERE email = ? OR username = ?").bind(ident, ident).first();
    if (!user || !(await verifyPassword(String(body.password || ""), user.password_hash, user.password_salt))) {
      throw new ApiError(401, "Yönetici bilgileri hatalı.");
    }
    if (user.role !== "admin") throw new ApiError(403, "Bu hesap Süper Admin yetkisine sahip değil.");
    if (user.is_active !== 1) throw new ApiError(403, "Yönetici hesabı pasif.");

    await recordAudit(db, user.id, "admin31_login", "user", user.id, { ip_hash: ipH });
    const { token, session } = await createSessionToken(user.id, "admin", secret);
    return jsonResponse(
      { ok: true, csrf_token: session.csrf, redirect: "/admin31" },
      200,
      { "Set-Cookie": makeSessionCookieHeader(token, request, false) }
    );
  }

  if (path === "/api/admin31/analytics" && method === "GET") {
    await requireAdmin(request, env);
    const preset = url.searchParams.get("preset") || "7d";
    const startParam = url.searchParams.get("start") || "";
    const endParam = url.searchParams.get("end") || "";
    const todayDate = new Date();
    const todayIso = todayDate.toISOString().slice(0, 10);
    let startStr, endStr;
    if (startParam && endParam) {
      startStr = startParam.slice(0, 10);
      endStr = endParam.slice(0, 10);
    } else if (preset === "today") {
      startStr = endStr = todayIso;
    } else if (preset === "30d") {
      startStr = new Date(todayDate.getTime() - 29 * 86400000).toISOString().slice(0, 10);
      endStr = todayIso;
    } else if (preset === "month") {
      startStr = `${todayIso.slice(0, 8)}01`;
      endStr = todayIso;
    } else {
      startStr = new Date(todayDate.getTime() - 6 * 86400000).toISOString().slice(0, 10);
      endStr = todayIso;
    }

    const [kpis, rangeStats, seriesRes, geoRes, recentPagesRes, recentUsersRes, topPage, topBlock] = await Promise.all([
      db
        .prepare(
          `SELECT
             (SELECT COUNT(*) FROM users) AS total_users,
             (SELECT COUNT(*) FROM users WHERE is_active = 1) AS active_users,
             (SELECT COUNT(*) FROM pages) AS total_pages,
             (SELECT COUNT(*) FROM pages WHERE is_published = 1) AS published_pages,
             (SELECT COUNT(*) FROM blocks) AS total_blocks,
             (SELECT COUNT(*) FROM short_links) AS total_short_links,
             (SELECT COUNT(*) FROM contact_messages WHERE status = 'new') AS unread_messages,
             (SELECT COALESCE(SUM(views_count), 0) FROM pages) AS total_views,
             (SELECT COALESCE(SUM(clicks_count), 0) FROM blocks) AS total_clicks`
        )
        .first(),
      db
        .prepare(
          `SELECT
             SUM(CASE WHEN event_type = 'view' THEN 1 ELSE 0 END) AS range_views,
             SUM(CASE WHEN event_type IN ('click', 'short_click') THEN 1 ELSE 0 END) AS range_clicks,
             COUNT(DISTINCT ip_hash) AS range_visitors
           FROM click_events
           WHERE substr(created_at, 1, 10) BETWEEN ? AND ?`
        )
        .bind(startStr, endStr)
        .first(),
      db
        .prepare(
          `SELECT substr(created_at, 1, 10) AS day,
                  SUM(CASE WHEN event_type = 'view' THEN 1 ELSE 0 END) AS views,
                  SUM(CASE WHEN event_type IN ('click', 'short_click') THEN 1 ELSE 0 END) AS clicks
           FROM click_events
           WHERE substr(created_at, 1, 10) BETWEEN ? AND ?
           GROUP BY day ORDER BY day ASC`
        )
        .bind(startStr, endStr)
        .all(),
      db
        .prepare(
          `SELECT city, MAX(lat) AS lat, MAX(lng) AS lng, COUNT(*) AS count
           FROM click_events
           WHERE substr(created_at, 1, 10) BETWEEN ? AND ?
           GROUP BY city ORDER BY count DESC LIMIT 10`
        )
        .bind(startStr, endStr)
        .all(),
      db.prepare("SELECT id, slug, title, views_count, created_at FROM pages ORDER BY id DESC LIMIT 5").all(),
      db.prepare("SELECT id, username, full_name, email, created_at FROM users ORDER BY id DESC LIMIT 5").all(),
      db.prepare("SELECT slug, title, views_count FROM pages ORDER BY views_count DESC LIMIT 1").first(),
      db.prepare("SELECT title, clicks_count FROM blocks ORDER BY clicks_count DESC LIMIT 1").first(),
    ]);

    return jsonResponse({
      range: { start: startStr, end: endStr, preset },
      kpis: kpis || {},
      range_stats: {
        views: Number(rangeStats?.range_views || 0),
        clicks: Number(rangeStats?.range_clicks || 0),
        visitors: Number(rangeStats?.range_visitors || 0),
      },
      time_series: seriesRes.results || [],
      geo: geoRes.results || [],
      live: {
        top_page: topPage || null,
        top_block: topBlock || null,
        recent_pages: recentPagesRes.results || [],
        recent_users: recentUsersRes.results || [],
      },
    });
  }

  if (path === "/api/admin31/users" && method === "GET") {
    await requireAdmin(request, env);
    const search = `%${(url.searchParams.get("q") || "").trim()}%`;
    const rows = (
      await db
        .prepare(
          `SELECT u.id, u.username, u.email, u.full_name, u.role, u.is_active, u.created_at,
                  COUNT(p.id) AS page_count,
                  COALESCE(SUM(p.views_count), 0) AS total_views
           FROM users u
           LEFT JOIN pages p ON p.user_id = u.id
           WHERE u.username LIKE ? OR u.email LIKE ? OR u.full_name LIKE ?
           GROUP BY u.id ORDER BY u.id ASC`
        )
        .bind(search, search, search)
        .all()
    ).results || [];
    return jsonResponse({ users: rows });
  }

  const aUserMatch = path.match(/^\/api\/admin31\/users\/(\d+)$/);
  if (aUserMatch && method === "PATCH") {
    const { user: admin } = await requireAdmin(request, env);
    const userId = Number(aUserMatch[1]);
    const target = await db.prepare("SELECT id, username, email FROM users WHERE id = ?").bind(userId).first();
    if (!target) throw new ApiError(404, "Kullanıcı bulunamadı.");
    const body = await readJsonBody(request);
    if (userId === admin.id && body.is_active === false) {
      throw new ApiError(400, "Kendi Süper Admin hesabınızı askıya alamazsınız.");
    }
    if (body.email !== undefined && body.email !== null && String(body.email).trim() !== "") {
      let cleanEmail;
      try {
        cleanEmail = normalizeEmail(body.email);
      } catch (err) {
        throw new ApiError(400, err.message);
      }
      if (cleanEmail !== String(target.email || "").toLowerCase()) {
        const dup = await db.prepare("SELECT id FROM users WHERE email = ? AND id != ?").bind(cleanEmail, userId).first();
        if (dup) throw new ApiError(409, "Bu e-posta adresi başka bir kullanıcıda zaten kayıtlı.");
        await db.prepare("UPDATE users SET email = ? WHERE id = ?").bind(cleanEmail, userId).run();
        await recordAudit(db, admin.id, "admin31_user_email_update", "user", userId, { email: cleanEmail });
      }
    }
    if (body.is_active !== undefined && body.is_active !== null) {
      await db.prepare("UPDATE users SET is_active = ? WHERE id = ?").bind(body.is_active ? 1 : 0, userId).run();
      await recordAudit(db, admin.id, "admin31_user_status", "user", userId, { is_active: Boolean(body.is_active) });
    }
    if (body.new_password) {
      if (String(body.new_password).length < 8) throw new ApiError(400, "Yeni parola en az 8 karakter olmalıdır.");
      const { hash, salt } = await hashPassword(String(body.new_password));
      await db.prepare("UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?").bind(hash, salt, userId).run();
      await recordAudit(db, admin.id, "admin31_user_pw_reset", "user", userId, {});
    }
    return jsonResponse({ ok: true });
  }

  if (aUserMatch && method === "DELETE") {
    const { user: admin } = await requireAdmin(request, env);
    const userId = Number(aUserMatch[1]);
    if (userId === admin.id) throw new ApiError(400, "Kendi Süper Admin hesabınızı silemezsiniz.");
    const target = await db.prepare("SELECT id, username FROM users WHERE id = ?").bind(userId).first();
    if (!target) throw new ApiError(404, "Kullanıcı bulunamadı.");
    await db.prepare("DELETE FROM users WHERE id = ?").bind(userId).run();
    await recordAudit(db, admin.id, "admin31_user_delete", "user", userId, { username: target.username });
    return jsonResponse({ ok: true });
  }

  if (path === "/api/admin31/pages" && method === "GET") {
    await requireAdmin(request, env);
    const search = `%${(url.searchParams.get("q") || "").trim()}%`;
    const rows = (
      await db
        .prepare(
          `SELECT p.*, u.username AS owner_username, u.email AS owner_email, u.is_active AS owner_active,
                  COUNT(b.id) AS block_count, COALESCE(SUM(b.clicks_count), 0) AS total_clicks
           FROM pages p JOIN users u ON u.id = p.user_id LEFT JOIN blocks b ON b.page_id = p.id
           WHERE p.slug LIKE ? OR p.title LIKE ? OR u.username LIKE ? OR u.email LIKE ?
           GROUP BY p.id ORDER BY p.id DESC`
        )
        .bind(search, search, search, search)
        .all()
    ).results || [];
    return jsonResponse({ pages: rows });
  }

  const aPageMatch = path.match(/^\/api\/admin31\/pages\/(\d+)$/);
  if (aPageMatch && method === "PATCH") {
    const { user: admin } = await requireAdmin(request, env);
    const pageId = Number(aPageMatch[1]);
    const page = await db.prepare("SELECT id FROM pages WHERE id = ?").bind(pageId).first();
    if (!page) throw new ApiError(404, "Sayfa bulunamadı.");
    const body = await readJsonBody(request);
    const updates = {};
    if (body.is_published !== undefined && body.is_published !== null) updates.is_published = body.is_published ? 1 : 0;
    if (body.is_featured !== undefined && body.is_featured !== null) updates.is_featured = body.is_featured ? 1 : 0;
    if (body.theme_id !== undefined && body.theme_id !== null) {
      const validIds = new Set((await listAllThemes(db, null, true)).map((t) => t.id));
      if (!validIds.has(body.theme_id)) throw new ApiError(400, "Geçersiz tema kimliği.");
      updates.theme_id = body.theme_id;
    }
    if (Object.keys(updates).length) {
      updates.updated_at = utcNowIso();
      const cols = Object.keys(updates).map((k) => `${k} = ?`).join(", ");
      await db.prepare(`UPDATE pages SET ${cols} WHERE id = ?`).bind(...Object.values(updates), pageId).run();
      await recordAudit(db, admin.id, "admin31_page_update", "page", pageId, updates);
    }
    return jsonResponse({ ok: true });
  }

  if (aPageMatch && method === "DELETE") {
    const { user: admin } = await requireAdmin(request, env);
    const pageId = Number(aPageMatch[1]);
    const page = await db.prepare("SELECT id, slug FROM pages WHERE id = ?").bind(pageId).first();
    if (!page) throw new ApiError(404, "Sayfa bulunamadı.");
    await db.prepare("DELETE FROM pages WHERE id = ?").bind(pageId).run();
    await recordAudit(db, admin.id, "admin31_page_delete", "page", pageId, { slug: page.slug });
    return jsonResponse({ ok: true });
  }

  if (path === "/api/admin31/themes" && method === "GET") {
    await requireAdmin(request, env);
    return jsonResponse({ themes: await listAllThemes(db, null, true) });
  }

  if (path === "/api/admin31/themes" && method === "POST") {
    const { user: admin } = await requireAdmin(request, env);
    const body = await readJsonBody(request);
    let bgCss, bgSize, textColor, accentColor, buttonBg, buttonText;
    try {
      ({ bg_css: bgCss, bg_size: bgSize } = buildAdminBgCss(body));
      textColor = validateHexColor(body.text_color || "#F8FAFC", { allowEmpty: false });
      accentColor = validateHexColor(body.accent_color || "#D6FF00", { allowEmpty: false });
      buttonBg = validateHexColor(body.button_bg || "#D6FF00", { allowEmpty: false });
      buttonText = validateHexColor(body.button_text || "#080A0C", { allowEmpty: false });
    } catch (err) {
      throw new ApiError(400, err.message);
    }
    const themeId = String(body.id || `global_${randomHex(5)}`).trim().toLowerCase();
    if (!THEME_ID_RE.test(themeId)) throw new ApiError(400, "Tema ID yalnızca küçük harf, rakam ve alt çizgi içerebilir.");
    const dup = await db.prepare("SELECT 1 FROM custom_themes WHERE id = ?").bind(themeId).first();
    if (dup) throw new ApiError(409, "Bu tema ID zaten kullanılıyor.");
    const name = String(body.name || "").trim().slice(0, 60);
    if (name.length < 2) throw new ApiError(400, "Tema adı en az 2 karakter olmalıdır.");
    const cat = ["solid", "pattern", "photo", "custom"].includes(body.category) ? body.category : "custom";
    const bStyle = ["solid", "glass", "outline", "neon", "brutal"].includes(body.button_style) ? body.button_style : "solid";

    await db
      .prepare(
        `INSERT INTO custom_themes (
           id, owner_user_id, scope, name, category, description,
           bg_css, bg_size, card_bg, card_border, text_color, muted_color,
           accent_color, button_bg, button_text, button_border, button_style, is_dark, is_active, created_at
         ) VALUES (?, ?, 'global', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        themeId,
        admin.id,
        name,
        cat,
        String(body.description || "").trim().slice(0, 200),
        bgCss,
        bgSize,
        String(body.card_bg || "rgba(16, 20, 28, 0.88)").trim().slice(0, 80),
        String(body.card_border || "rgba(214, 255, 0, 0.25)").trim().slice(0, 80),
        textColor,
        String(body.muted_color || "#CBD5E1").trim().slice(0, 40),
        accentColor,
        buttonBg,
        buttonText,
        accentColor,
        bStyle,
        body.is_dark !== false ? 1 : 0,
        body.is_active !== false ? 1 : 0,
        utcNowIso()
      )
      .run();
    await recordAudit(db, admin.id, "admin31_theme_create", "theme", themeId, { name });
    return jsonResponse({ ok: true, theme_id: themeId }, 201);
  }

  const aThemeMatch = path.match(/^\/api\/admin31\/themes\/([a-zA-Z0-9_-]+)$/);
  if (aThemeMatch && method === "PATCH") {
    const { user: admin } = await requireAdmin(request, env);
    const themeId = aThemeMatch[1];
    const row = await db.prepare("SELECT * FROM custom_themes WHERE id = ?").bind(themeId).first();
    if (!row) throw new ApiError(404, "Özel tema bulunamadı (yerleşik temalar silinemez).");
    const body = await readJsonBody(request);
    const isActive = body.is_active !== false ? 1 : 0;
    await db.prepare("UPDATE custom_themes SET is_active = ? WHERE id = ?").bind(isActive, themeId).run();
    await recordAudit(db, admin.id, "admin31_theme_toggle", "theme", themeId, { is_active: Boolean(isActive) });
    return jsonResponse({ ok: true });
  }

  if (aThemeMatch && method === "DELETE") {
    const { user: admin } = await requireAdmin(request, env);
    const themeId = aThemeMatch[1];
    const res = await db.prepare("DELETE FROM custom_themes WHERE id = ?").bind(themeId).run();
    if (!res.meta?.changes) throw new ApiError(404, "Özel tema bulunamadı.");
    await db.prepare("UPDATE pages SET theme_id = 'cyber_lime' WHERE theme_id = ?").bind(themeId).run();
    await recordAudit(db, admin.id, "admin31_theme_delete", "theme", themeId, {});
    return jsonResponse({ ok: true });
  }

  if (path === "/api/admin31/home-settings" && method === "GET") {
    await requireAdmin(request, env);
    const settings = await getHomeSettings(db);
    const pagesRows = (
      await db
        .prepare(
          `SELECT p.id, p.slug, p.title, p.is_published, p.is_featured, p.views_count, u.username AS owner_username, u.role AS owner_role
           FROM pages p JOIN users u ON u.id = p.user_id
           ORDER BY CASE WHEN p.slug = 'llinktr' THEN 0 ELSE 1 END, p.is_featured DESC, p.views_count DESC`
        )
        .all()
    ).results || [];
    return jsonResponse({ settings, pages: pagesRows });
  }

  if (path === "/api/admin31/home-settings" && method === "PUT") {
    const { user: admin } = await requireAdmin(request, env);
    const body = await readJsonBody(request);
    let heroImg;
    try {
      heroImg = validateAssetOrImageUrl(body.hero_image || "/static/assets/brand/hero-phone.jpg", { allowEmpty: false });
    } catch (err) {
      throw new ApiError(400, err.message);
    }
    const showcaseSlug =
      String(body.hero_showcase_slug || "llinktr")
        .trim()
        .toLowerCase()
        .replace(/^@+/, "")
        .replace(/[^a-z0-9-]/g, "") || "llinktr";
    const data = {
      hero_badge: String(body.hero_badge || DEFAULT_HOME_SETTINGS.hero_badge).trim().slice(0, 140),
      hero_title: String(body.hero_title || DEFAULT_HOME_SETTINGS.hero_title).trim().slice(0, 160),
      hero_subtitle: String(body.hero_subtitle || DEFAULT_HOME_SETTINGS.hero_subtitle).trim().slice(0, 320),
      hero_image: heroImg,
      hero_cta_text: String(body.hero_cta_text || "Ücretsiz Başla").trim().slice(0, 40),
      hero_showcase_slug: showcaseSlug,
    };
    await db
      .prepare(
        `INSERT INTO site_settings (key, value_json, updated_at) VALUES ('home_settings', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
      )
      .bind(JSON.stringify(data), utcNowIso())
      .run();
    await recordAudit(db, admin.id, "admin31_home_update", "site_settings", "home_settings", { hero_showcase_slug: showcaseSlug });
    return jsonResponse({ ok: true, settings: data });
  }

  if (path === "/api/admin31/blog" && method === "GET") {
    await requireAdmin(request, env);
    const rows = (await db.prepare("SELECT * FROM blog_posts ORDER BY id DESC").all()).results || [];
    return jsonResponse({ posts: rows });
  }

  if (path === "/api/admin31/blog" && method === "POST") {
    const { user: admin } = await requireAdmin(request, env);
    const body = await readJsonBody(request);
    const cleanSlug = String(body.slug || "").toLowerCase().trim().replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "");
    if (cleanSlug.length < 3) throw new ApiError(400, "Geçerli bir blog adresi (slug) girin.");
    const dup = await db.prepare("SELECT 1 FROM blog_posts WHERE slug = ?").bind(cleanSlug).first();
    if (dup) throw new ApiError(409, "Bu blog adresi zaten var.");
    const cover = validateAssetOrImageUrl(body.cover_url || "/static/assets/images/card-blog-1.jpg", { allowEmpty: false });
    const now = utcNowIso();
    const ins = await db
      .prepare(
        `INSERT INTO blog_posts (slug, title, category, summary, content_json, cover_url, read_minutes, is_published, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        cleanSlug,
        String(body.title || "").trim().slice(0, 160),
        String(body.category || "Rehber").trim().slice(0, 60),
        String(body.summary || "").trim().slice(0, 320),
        JSON.stringify(Array.isArray(body.sections) ? body.sections : []),
        cover,
        Math.min(60, Math.max(1, Number(body.read_minutes || 4))),
        body.is_published !== false ? 1 : 0,
        now,
        now
      )
      .run();
    const postId = Number(ins.meta?.last_row_id);
    await recordAudit(db, admin.id, "admin31_blog_create", "blog", postId, { slug: cleanSlug });
    return jsonResponse({ ok: true, id: postId }, 201);
  }

  const aBlogDelMatch = path.match(/^\/api\/admin31\/blog\/(\d+)$/);
  if (aBlogDelMatch && method === "DELETE") {
    const { user: admin } = await requireAdmin(request, env);
    const postId = Number(aBlogDelMatch[1]);
    const res = await db.prepare("DELETE FROM blog_posts WHERE id = ?").bind(postId).run();
    if (!res.meta?.changes) throw new ApiError(404, "Yazı bulunamadı.");
    await recordAudit(db, admin.id, "admin31_blog_delete", "blog", postId, {});
    return jsonResponse({ ok: true });
  }

  if (path === "/api/admin31/help" && method === "GET") {
    await requireAdmin(request, env);
    const rows = (await db.prepare("SELECT * FROM help_articles ORDER BY id DESC").all()).results || [];
    return jsonResponse({ articles: rows });
  }

  if (path === "/api/admin31/help" && method === "POST") {
    const { user: admin } = await requireAdmin(request, env);
    const body = await readJsonBody(request);
    const cleanSlug = String(body.slug || "").toLowerCase().trim().replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "");
    if (cleanSlug.length < 3) throw new ApiError(400, "Geçerli bir yardım adresi (slug) girin.");
    const dup = await db.prepare("SELECT 1 FROM help_articles WHERE slug = ?").bind(cleanSlug).first();
    if (dup) throw new ApiError(409, "Bu yardım rehberi adresi zaten var.");
    const imgUrl = validateAssetOrImageUrl(body.image_url || "", { allowEmpty: true }) || "/static/assets/help/help-setup.png";
    const steps = (Array.isArray(body.steps) ? body.steps : []).map((s) => String(s).trim()).filter(Boolean);
    if (!steps.length) throw new ApiError(400, "En az 1 adım girmelisiniz.");
    const tags = (Array.isArray(body.tags) ? body.tags : []).map((t) => String(t).trim()).filter(Boolean);
    const now = utcNowIso();
    const ins = await db
      .prepare(
        `INSERT INTO help_articles (slug, title, category, summary, image_url, steps_json, tags_json, is_published, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        cleanSlug,
        String(body.title || "").trim().slice(0, 160),
        String(body.category || "Başlangıç").trim().slice(0, 60),
        String(body.summary || "").trim().slice(0, 320),
        imgUrl,
        JSON.stringify(steps),
        JSON.stringify(tags),
        body.is_published !== false ? 1 : 0,
        now,
        now
      )
      .run();
    const articleId = Number(ins.meta?.last_row_id);
    await recordAudit(db, admin.id, "admin31_help_create", "help", articleId, { slug: cleanSlug });
    return jsonResponse({ ok: true, id: articleId }, 201);
  }

  const aHelpDelMatch = path.match(/^\/api\/admin31\/help\/(\d+)$/);
  if (aHelpDelMatch && method === "DELETE") {
    const { user: admin } = await requireAdmin(request, env);
    const articleId = Number(aHelpDelMatch[1]);
    const res = await db.prepare("DELETE FROM help_articles WHERE id = ?").bind(articleId).run();
    if (!res.meta?.changes) throw new ApiError(404, "Rehber bulunamadı.");
    await recordAudit(db, admin.id, "admin31_help_delete", "help", articleId, {});
    return jsonResponse({ ok: true });
  }

  if (path === "/api/admin31/short-links" && method === "GET") {
    await requireAdmin(request, env);
    const rows = (
      await db
        .prepare("SELECT s.*, u.username AS owner_username FROM short_links s LEFT JOIN users u ON u.id = s.user_id ORDER BY s.id DESC")
        .all()
    ).results || [];
    return jsonResponse({ short_links: rows });
  }

  const aShortMatch = path.match(/^\/api\/admin31\/short-links\/(\d+)$/);
  if (aShortMatch && method === "DELETE") {
    const { user: admin } = await requireAdmin(request, env);
    const linkId = Number(aShortMatch[1]);
    const res = await db.prepare("DELETE FROM short_links WHERE id = ?").bind(linkId).run();
    if (!res.meta?.changes) throw new ApiError(404, "Kısa link bulunamadı.");
    await recordAudit(db, admin.id, "admin31_shortlink_delete", "short_link", linkId, {});
    return jsonResponse({ ok: true });
  }

  if (path === "/api/admin31/messages" && method === "GET") {
    await requireAdmin(request, env);
    const rows = (await db.prepare("SELECT * FROM contact_messages ORDER BY id DESC").all()).results || [];
    return jsonResponse({ messages: rows });
  }

  const aMsgMatch = path.match(/^\/api\/admin31\/messages\/(\d+)$/);
  if (aMsgMatch && method === "PATCH") {
    const { user: admin } = await requireAdmin(request, env);
    const msgId = Number(aMsgMatch[1]);
    const body = await readJsonBody(request);
    if (!["new", "read", "replied"].includes(body.status)) throw new ApiError(400, "Geçersiz mesaj durumu.");
    const res = await db.prepare("UPDATE contact_messages SET status = ? WHERE id = ?").bind(body.status, msgId).run();
    if (!res.meta?.changes) throw new ApiError(404, "Mesaj bulunamadı.");
    await recordAudit(db, admin.id, "admin31_message_status", "contact_message", msgId, { status: body.status });
    return jsonResponse({ ok: true });
  }

  if (aMsgMatch && method === "DELETE") {
    const { user: admin } = await requireAdmin(request, env);
    const msgId = Number(aMsgMatch[1]);
    const res = await db.prepare("DELETE FROM contact_messages WHERE id = ?").bind(msgId).run();
    if (!res.meta?.changes) throw new ApiError(404, "Mesaj bulunamadı.");
    await recordAudit(db, admin.id, "admin31_message_delete", "contact_message", msgId, {});
    return jsonResponse({ ok: true });
  }

  if (path === "/api/admin31/logs" && method === "GET") {
    await requireAdmin(request, env);
    const rows = (
      await db
        .prepare("SELECT a.*, u.username AS actor_username FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id ORDER BY a.id DESC LIMIT 80")
        .all()
    ).results || [];
    return jsonResponse({ logs: rows });
  }

  throw new ApiError(404, "API uç noktası bulunamadı.");
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await routeRequest(request, env, ctx);
    } catch (err) {
      if (err instanceof ApiError) {
        return jsonResponse({ detail: err.detail }, err.status);
      }
      console.error("Worker error:", err?.stack || err);
      const url = new URL(request.url);
      if (url.pathname.startsWith("/api/")) {
        return jsonResponse({ detail: "Sunucu tarafında beklenmeyen bir hata oluştu." }, 500);
      }
      return htmlResponse(
        renderNotFoundPage({ slug: "hata", baseUrl: `${url.protocol}//${url.host}` }),
        500
      );
    }
  },
};

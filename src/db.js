/**
 * Cloudflare D1 database helpers, theme resolver, block normalizer,
 * URL platform detector & idempotent seeder for llinktr.com.
 */

import {
  BUILTIN_THEMES,
  COMMERCE_PRESETS,
  FONT_PAIRINGS,
  SOCIAL_PLATFORMS,
  V7_BLOG_POSTS,
  V7_HELP_ARTICLES,
} from "./data.js";
import { hashPassword, sanitizeCustomCss, utcNowIso, validateHexColor } from "./crypto.js";
import { parseMapEmbed, parseVideoEmbed } from "./embeds.js";

export const TR_CITIES = [
  ["İstanbul", 41.0082, 28.9784],
  ["Ankara", 39.9334, 32.8597],
  ["İzmir", 38.4237, 27.1428],
  ["Bursa", 40.1885, 29.061],
  ["Antalya", 36.8969, 30.7133],
  ["Eskişehir", 39.7767, 30.5206],
];

export const DEFAULT_HOME_SETTINGS = {
  hero_badge: "%100 Ücretsiz · Filigransız · Kredi Kartı Gerektirmez",
  hero_title: "Tüm Dijital Kimliğin Tek Akıllı Linkte.",
  hero_subtitle: "llinktr.com ile bio-link sayfaları kur, link kısalt, renkli QR kodlar üret; Trendyol, Shopier, YouTube ve harita bloklarıyla takipçini müşteriye dönüştür.",
  hero_image: "/static/assets/brand/hero-phone.jpg",
  hero_cta_text: "Ücretsiz Başla",
  hero_showcase_slug: "llinktr",
};

const THEME_MAP = new Map(BUILTIN_THEMES.map((t) => [t.id, t]));
const FONT_PAIR_MAP = new Map(FONT_PAIRINGS.map((f) => [f.id, f]));
const SOCIAL_SIZES = new Set(["sm", "md", "lg"]);

export function detectUrlPreset(rawUrl) {
  let clean = String(rawUrl || "").trim();
  if (!clean) return { block_type: "button", title: "Bağlantı" };
  const lower = clean.toLowerCase();
  if (lower.startsWith("mailto:")) {
    return { block_type: "contact", title: "E-posta İletişim", email: clean.slice(7).trim() };
  }
  if (lower.startsWith("tel:")) {
    return { block_type: "contact", title: "Telefon İletişim", phone: clean.slice(4).trim() };
  }
  if (!clean.includes("://")) clean = `https://${clean}`;

  let parsed;
  try {
    parsed = new URL(clean);
  } catch {
    return { block_type: "button", title: "Web Bağlantısı" };
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

  if (["youtube.com", "youtu.be", "vimeo.com"].some((h) => host.includes(h))) {
    const pLow = parsed.pathname.toLowerCase();
    if (["/watch", "/shorts/", "/embed/"].some((seg) => pLow.includes(seg)) || host.includes("youtu.be") || host.includes("vimeo.com")) {
      return { block_type: "video", title: "Öne Çıkan Video" };
    }
    return { block_type: "social", platform: "youtube", title: "YouTube Kanalım" };
  }

  if (host.includes("openstreetmap.org") || host.includes("maps.google") || lower.includes("google.com/maps") || host.includes("maps.app.goo.gl")) {
    return { block_type: "map", title: "Konumumuz" };
  }

  const commerceHosts = {
    "shopier.com": "shopier",
    "trendyol.com": "trendyol",
    "hepsiburada.com": "hepsiburada",
    "amazon.com": "amazon",
    "sahibinden.com": "sahibinden",
    "yemeksepeti.com": "yemeksepeti",
    "biletix.com": "biletix",
    "n11.com": "n11",
    "bubilet.com": "bubilet",
    "biletinial.com": "biletinial",
    "passo.com": "passo",
    "biletiva.com": "biletiva",
    "obilet.com": "obilet",
    "ubereats.com": "ubereats",
    "getir.com": "getiryemek",
    "pazarama.com": "pazarama",
    "gardrops.com": "gardrops",
    "dolap.com": "dolap",
    "emlakjet.com": "emlakjet",
    "hepsiemlak.com": "hepsiemlak",
    "canva.com": "canva",
    "etsy.com": "etsy",
    "myshopify.com": "shopify",
  };
  for (const [domain, storeId] of Object.entries(commerceHosts)) {
    if (host.includes(domain) && COMMERCE_PRESETS[storeId]) {
      return { block_type: "commerce", store: storeId, title: COMMERCE_PRESETS[storeId].label };
    }
  }

  const socialHosts = {
    "instagram.com": "instagram",
    "tiktok.com": "tiktok",
    "x.com": "x",
    "twitter.com": "x",
    "linkedin.com": "linkedin",
    "github.com": "github",
    "spotify.com": "spotify",
    "soundcloud.com": "soundcloud",
    "twitch.tv": "twitch",
    "wa.me": "whatsapp",
    "whatsapp.com": "whatsapp",
    "t.me": "telegram",
    "telegram.me": "telegram",
    "discord.gg": "discord",
    "discord.com": "discord",
    "threads.net": "threads",
    "behance.net": "behance",
    "dribbble.com": "dribbble",
    "pinterest.com": "pinterest",
    "facebook.com": "facebook",
  };
  for (const [domain, plat] of Object.entries(socialHosts)) {
    if (host.includes(domain) && SOCIAL_PLATFORMS[plat]) {
      return { block_type: "social", platform: plat, title: SOCIAL_PLATFORMS[plat].label };
    }
  }

  return { block_type: "button", title: host || "Web Bağlantısı" };
}

export function parsePageRow(row) {
  if (!row) return null;
  const item = { ...row };
  try {
    const parsed = JSON.parse(item.social_icons_json || "[]");
    item.social_icons = Array.isArray(parsed) ? parsed : [];
  } catch {
    item.social_icons = [];
  }
  return item;
}

export function parseBlockRow(row) {
  if (!row) return null;
  const item = { ...row };
  try {
    item.config = JSON.parse(item.config_json || "{}");
  } catch {
    item.config = {};
  }
  if (item.block_type === "map" && item.config && typeof item.config === "object") {
    const cfg = item.config;
    if (!Array.isArray(cfg.locations) || cfg.locations.length === 0) {
      const latVal = cfg.lat != null ? Number(cfg.lat) : 41.0082;
      const lngVal = cfg.lng != null ? Number(cfg.lng) : 28.9784;
      const extUrl = String(cfg.external_url || item.url || `https://www.google.com/maps/search/?api=1&query=${latVal},${lngVal}`);
      const embUrl = String(cfg.embed_url || `https://maps.google.com/maps?q=${latVal},${lngVal}&t=&z=15&ie=UTF8&iwloc=&output=embed`);
      cfg.map_mode = "single";
      cfg.locations = [
        {
          name: item.title || cfg.label || "Mağaza Konumu",
          query: String(cfg.query || cfg.label || item.url || `${latVal},${lngVal}`),
          lat: latVal,
          lng: lngVal,
          color: String(cfg.pin_color || "#EF4444"),
          external_url: extUrl,
          embed_url: embUrl,
        },
      ];
    }
  }
  return item;
}

function rowToTheme(d) {
  return {
    id: d.id,
    name: d.name,
    category: d.category,
    description: d.description,
    bg_css: d.bg_css,
    bg_size: d.bg_size,
    card_bg: d.card_bg,
    card_border: d.card_border,
    text_color: d.text_color,
    muted_color: d.muted_color,
    accent_color: d.accent_color,
    button_bg: d.button_bg,
    button_text: d.button_text,
    button_border: d.button_border,
    button_style: d.button_style,
    is_dark: Boolean(d.is_dark),
    scope: d.scope,
    owner_user_id: d.owner_user_id,
    is_active: Boolean(d.is_active),
  };
}

export async function listAllThemes(db, userId = null, includeInactiveGlobal = false) {
  let rows = [];
  if (includeInactiveGlobal) {
    rows = (await db.prepare("SELECT * FROM custom_themes ORDER BY created_at DESC").all()).results || [];
  } else if (userId !== null) {
    rows = (
      await db
        .prepare("SELECT * FROM custom_themes WHERE (scope = 'global' AND is_active = 1) OR (scope = 'user' AND owner_user_id = ? AND is_active = 1) ORDER BY created_at DESC")
        .bind(userId)
        .all()
    ).results || [];
  } else {
    rows = (
      await db.prepare("SELECT * FROM custom_themes WHERE scope = 'global' AND is_active = 1 ORDER BY created_at DESC").all()
    ).results || [];
  }
  return [...rows.map(rowToTheme), ...BUILTIN_THEMES.map((t) => ({ ...t }))];
}

function extractFadeColor(bgColorOverride, bgCss, isDark) {
  if (bgColorOverride && /^#[0-9a-fA-F]{6}$/.test(bgColorOverride.trim())) {
    return bgColorOverride.trim().toUpperCase();
  }
  const hexes = String(bgCss || "").match(/#[0-9a-fA-F]{6}\b/g);
  if (hexes && hexes.length) return hexes[0].toUpperCase();
  const rgbas = [...String(bgCss || "").matchAll(/rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/g)];
  if (rgbas.length) {
    const last = rgbas[rgbas.length - 1];
    const to2 = (v) => Math.min(255, Number(v)).toString(16).padStart(2, "0").toUpperCase();
    return `#${to2(last[1])}${to2(last[2])}${to2(last[3])}`;
  }
  return isDark ? "#07090C" : "#FAF8F5";
}

function hexToRgba(hex, alpha) {
  const clean = String(hex || "").trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return String(hex || "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export async function resolvePageTheme(db, page) {
  const themeId = page.theme_id || "cyber_lime";
  let theme = THEME_MAP.get(themeId);
  if (!theme) {
    const row = await db.prepare("SELECT * FROM custom_themes WHERE id = ?").bind(themeId).first();
    theme = row ? rowToTheme(row) : { ...THEME_MAP.get("cyber_lime") };
  } else {
    theme = { ...theme };
  }

  const customBg = String(page.custom_bg_url || "").trim();
  if (customBg) {
    theme.bg_css = `linear-gradient(rgba(0,0,0,0.44), rgba(0,0,0,0.76)), url('${customBg}') center center / cover no-repeat`;
    theme.bg_size = "cover";
  } else if (page.bg_color_override) {
    const bgHex = page.bg_color_override;
    theme.bg_css = `linear-gradient(180deg, ${bgHex} 0%, ${bgHex} 100%)`;
    theme.bg_size = "auto";
    const h = bgHex.replace("#", "");
    if (h.length === 6) {
      const lum = 0.2126 * parseInt(h.slice(0, 2), 16) + 0.7152 * parseInt(h.slice(2, 4), 16) + 0.0722 * parseInt(h.slice(4, 6), 16);
      theme.is_dark = lum < 140;
    }
  }

  if (page.accent_color) {
    theme.accent_color = page.accent_color;
    theme.button_bg = page.accent_color;
    theme.button_border = page.accent_color;
  }
  if (page.text_color) {
    theme.text_color = page.text_color;
    theme.muted_color = hexToRgba(page.text_color, 0.84);
  }
  if (page.card_bg_override) theme.card_bg = page.card_bg_override;
  if (page.button_style) theme.button_style = page.button_style;

  const radiusMap = { rounded: "18px", pill: "999px", sharp: "8px" };
  theme.button_radius_css = radiusMap[page.button_radius || "rounded"] || "18px";

  const fp = FONT_PAIR_MAP.get(page.font_pair || "modern") || FONT_PAIRINGS[0];
  theme.font_heading = fp.heading;
  theme.font_body = fp.body;
  theme.header_style = page.header_style || "classic";
  theme.bg_effect = page.bg_effect || "static";
  theme.fade_color = extractFadeColor(page.bg_color_override, theme.bg_css, Boolean(theme.is_dark));
  theme.social_position = page.social_position || "top";
  theme.social_style = page.social_style || "glass";
  theme.social_size = SOCIAL_SIZES.has(page.social_size) ? page.social_size : "md";
  theme.footer_style = page.footer_style || "standard";
  theme.custom_css = sanitizeCustomCss(page.custom_css);
  return theme;
}

export async function recordAudit(db, actorUserId, action, targetType, targetId, details = {}) {
  await db
    .prepare("INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(actorUserId ?? null, action, targetType, String(targetId), JSON.stringify(details), utcNowIso())
    .run();
}

let _seededChecked = false;

export async function ensureSeeded(env) {
  if (_seededChecked) return;
  const db = env.DB;
  const v2Marker = await db.prepare("SELECT value_json FROM site_settings WHERE key = 'seed_v2_flagship_profiles'").first();
  if (v2Marker) {
    _seededChecked = true;
    return;
  }
  const marker = await db.prepare("SELECT value_json FROM site_settings WHERE key = 'seed_v1_cf'").first();
  if (marker) {
    await applyFlagshipV2Upgrade(db);
    _seededChecked = true;
    return;
  }

  const now = utcNowIso();
  const existingUsers = (await db.prepare("SELECT COUNT(*) AS cnt FROM users").first())?.cnt || 0;
  let adminId = 1;

  if (existingUsers === 0) {
    const adminPass = env.ADMIN_PASSWORD || "admin3131";
    const { hash: aHash, salt: aSalt } = await hashPassword(adminPass);
    const { hash: dHash, salt: dSalt } = await hashPassword("Demo!123456");

    const aRes = await db
      .prepare("INSERT INTO users (username, email, full_name, password_hash, password_salt, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 'admin', 1, ?)")
      .bind("admin31", "mizancii31@gmail.com", "llinktr Süper Admin", aHash, aSalt, now)
      .run();
    adminId = aRes.meta.last_row_id;

    const sRes = await db
      .prepare("INSERT INTO users (username, email, full_name, password_hash, password_salt, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 'user', 1, ?)")
      .bind("selin", "selin@llinktr.com", "Selin Kaya", dHash, dSalt, now)
      .run();
    const selinId = sRes.meta.last_row_id;

    const kRes = await db
      .prepare("INSERT INTO users (username, email, full_name, password_hash, password_salt, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 'user', 1, ?)")
      .bind("kaan", "kaan@llinktr.com", "Kaan Demir", dHash, dSalt, now)
      .run();
    const kaanId = kRes.meta.last_row_id;

    await db
      .prepare(
        `INSERT OR IGNORE INTO custom_themes (id, owner_user_id, scope, name, category, description, bg_css, bg_size, card_bg, card_border, text_color, muted_color, accent_color, button_bg, button_text, button_border, button_style, is_dark, is_active, created_at)
         VALUES (?, ?, 'global', ?, 'custom', ?, ?, 'auto', ?, ?, ?, ?, ?, ?, ?, ?, 'neon', 1, 1, ?)`
      )
      .bind(
        "llinktr_signature",
        adminId,
        "llinktr İmza",
        "Obsidian siyah üzerinde elektrik lime vitrin teması.",
        "radial-gradient(circle at 80% 10%, rgba(214,255,0,0.18), transparent 36%), linear-gradient(180deg, #07090C 0%, #10141C 100%)",
        "rgba(16, 20, 28, 0.90)",
        "rgba(214, 255, 0, 0.28)",
        "#F8FAFC",
        "#CBD5E1",
        "#D6FF00",
        "#D6FF00",
        "#07090C",
        "#D6FF00",
        now
      )
      .run();

    // Seed /@llinktr official showcase page
    const llPage = await db
      .prepare(
        `INSERT INTO pages (user_id, slug, title, bio, avatar_url, cover_url, theme_id, accent_color, text_color, button_style, button_radius, layout_mode, social_icons_json, social_position, social_style, social_size, header_style, font_pair, bg_effect, is_published, is_featured, views_count, created_at, updated_at)
         VALUES (?, 'llinktr', 'llinktr', ?, '/static/assets/brand/favicon.png', '/static/assets/images/cover-studio.jpg', 'cyber_lime', '#D6FF00', '#F8FAFC', 'neon', 'rounded', 'bento', ?, 'top', 'glass', 'md', 'classic', 'modern', 'glow', 1, 0, 0, ?, ?)`
      )
      .bind(
        adminId,
        "Tüm linklerin, mağazaların ve QR vitrinin tek bir ücretsiz akıllı sayfada.",
        JSON.stringify([
          { platform: "instagram", url: "https://instagram.com" },
          { platform: "x", url: "https://x.com" },
          { platform: "youtube", url: "https://youtube.com" },
          { platform: "whatsapp", url: "https://wa.me/905325550144" },
        ]),
        now,
        now
      )
      .run();

    const llPid = llPage.meta.last_row_id;
    const llVid = parseVideoEmbed("https://www.youtube.com/watch?v=c9Wg6Cb_YlU");
    const llBlocks = [
      ["social", "Instagram", "@llinktr.com", "https://instagram.com", { platform: "instagram" }, "half"],
      ["social", "YouTube", "Resmi Rehberler", "https://youtube.com", { platform: "youtube" }, "half"],
      ["button", "%100 Ücretsiz Sayfanı Oluştur", "Kredi kartı yok · Filigran yok", "https://llinktr.com/kayit", { highlight: true, badge: "Ücretsiz" }, "full"],
      ["commerce", "Trendyol & Shopier Vitrin", "24+ Türkiye platform logosu hazır", "https://www.shopier.com", { store: "shopier" }, "full"],
      ["image_card", "Bento Grid & Özel Tema Stüdyosu", "68+ hazır tema, canlı önizleme ve Özel CSS", "https://llinktr.com/kayit", { image_url: "/static/assets/images/card-design.jpg", cta: "Keşfet" }, "full"],
      ["video", "Modern Vitrin & UI/UX Tasarım Rehberi", "Adım adım sayfa tasarımı", llVid.watch_url, llVid, "full"],
      [
        "gallery",
        "Vitrin Örnekleri",
        "Kaydırmalı veya 2×2 galeri bloğu",
        "",
        {
          layout: "carousel",
          nav_style: "top_right",
          autoplay_sec: 0,
          images: [
            { url: "/static/assets/images/card-design.jpg", caption: "Bento Vitrin" },
            { url: "/static/assets/images/card-workspace.jpg", caption: "Geliştirici Sayfası" },
            { url: "/static/assets/images/card-espresso.jpg", caption: "Kafe QR Menüsü" },
          ],
        },
        "full",
      ],
    ];
    for (let i = 0; i < llBlocks.length; i++) {
      const [bt, t, sub, u, cfg, sz] = llBlocks[i];
      await db
        .prepare("INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)")
        .bind(llPid, bt, t, sub, u, JSON.stringify(cfg), sz, i + 1, now, now)
        .run();
    }

    // Seed /@selin
    const selinPage = await db
      .prepare(
        `INSERT INTO pages (user_id, slug, title, bio, avatar_url, cover_url, theme_id, accent_color, text_color, button_style, button_radius, layout_mode, social_icons_json, social_position, social_style, header_style, font_pair, is_published, is_featured, views_count, created_at, updated_at)
         VALUES (?, 'selin', 'Selin Butik & Tasarım', ?, '/static/assets/images/logo-selin-butik.jpg', '/static/assets/images/showcase-butik.jpg', 'cyber_lime', '#D6FF00', '#F8FAFC', 'neon', 'rounded', 'bento', ?, 'top', 'glass', 'banner', 'modern', 1, 1, 0, ?, ?)`
      )
      .bind(
        selinId,
        "E-Ticaret & Kreatif Vitrin: Seçkin koleksiyonlar, Shopier dijital setler ve Nişantaşı showroom.",
        JSON.stringify([
          { platform: "instagram", url: "https://instagram.com" },
          { platform: "x", url: "https://x.com" },
          { platform: "behance", url: "https://behance.net" },
          { platform: "youtube", url: "https://youtube.com" },
        ]),
        now,
        now
      )
      .run();
    const selinPid = selinPage.meta.last_row_id;
    const selinVid = parseVideoEmbed("https://www.youtube.com/watch?v=fQc0hJfkYUQ");
    const selinMap = parseMapEmbed("41.0493, 28.9942");
    selinMap.map_mode = "single";
    selinMap.locations = [{ name: "Showroom Konumu — Nişantaşı", query: "41.0493, 28.9942", lat: selinMap.lat, lng: selinMap.lng, color: "#EF4444", external_url: selinMap.external_url, embed_url: selinMap.embed_url }];
    const selinBlocks = [
      ["social", "Instagram", "@selinkaya.studio", "https://instagram.com", { platform: "instagram" }, "half"],
      ["social", "Behance", "UI & Koleksiyon", "https://behance.net", { platform: "behance" }, "half"],
      ["button", "Yeni Sezon Lookbook & Dijital Setler", "Hızlı sipariş ve indirim kodu", "https://figma.com", { highlight: true, badge: "Yeni" }, "full"],
      ["commerce", "Shopier Tasarım Mağazam", "Poster, kapsül parça ve şablonlar", "https://www.shopier.com", { store: "shopier" }, "full"],
      ["image_card", "Nişantaşı Showroom Koleksiyonu", "Randevulu stil danışmanlığı & mağaza vitrini", "https://dribbble.com", { image_url: "/static/assets/images/showcase-butik.jpg", cta: "İncele" }, "full"],
      ["video", "Butik E-Ticaret & Tasarım Sürecim", "Yeni sezon vitrin kurgusu", selinVid.watch_url, selinVid, "full"],
      ["map", "Showroom Konumu — Nişantaşı", "Teşvikiye Mah., Şişli / İstanbul", selinMap.external_url, selinMap, "full"],
      ["contact", "Doğrudan İletişim", "Proje teklifi ve butik siparişleri", "mailto:selin@llinktr.com", { phone: "+90 532 555 01 44", email: "selin@llinktr.com", whatsapp: "+905325550144", address: "Teşvikiye Mah., Şişli / İstanbul" }, "full"],
    ];
    for (let i = 0; i < selinBlocks.length; i++) {
      const [bt, t, sub, u, cfg, sz] = selinBlocks[i];
      await db
        .prepare("INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)")
        .bind(selinPid, bt, t, sub, u, JSON.stringify(cfg), sz, i + 1, now, now)
        .run();
    }

    // Seed /@kaan-dev
    const kaanPage = await db
      .prepare(
        `INSERT INTO pages (user_id, slug, title, bio, avatar_url, cover_url, theme_id, accent_color, text_color, button_style, button_radius, layout_mode, social_icons_json, is_published, is_featured, views_count, created_at, updated_at)
         VALUES (?, 'kaan-dev', 'Kaan Demir — Stüdyo', ?, '/static/assets/images/logo-kaan-dev.jpg', '/static/assets/images/showcase-creator.jpg', 'neon_rings', '#D6FF00', '#F8FAFC', 'neon', 'rounded', 'bento', ?, 1, 1, 0, ?, ?)`
      )
      .bind(
        kaanId,
        "İçerik Üreticisi & Full-Stack Geliştirici. YouTube teknoloji incelemeleri, açık kaynak SaaS kitleri ve podcast.",
        JSON.stringify([
          { platform: "github", url: "https://github.com" },
          { platform: "x", url: "https://x.com" },
          { platform: "youtube", url: "https://youtube.com" },
          { platform: "linkedin", url: "https://linkedin.com" },
        ]),
        now,
        now
      )
      .run();
    const kaanPid = kaanPage.meta.last_row_id;
    const kaanVid = parseVideoEmbed("https://www.youtube.com/watch?v=DHjqpvDnNGE");
    const kaanBlocks = [
      ["social", "GitHub", "@kaandemir — 42 Repo", "https://github.com", { platform: "github" }, "half"],
      ["social", "X / Twitter", "Günlük teknoloji notları", "https://x.com", { platform: "x" }, "half"],
      ["button", "2026 Üretici Ekipman & SaaS Kiti", "Tüm kurulum rehberi ücretsiz", "https://github.com", { highlight: true, badge: "Popüler" }, "full"],
      ["image_card", "Çalışma Stüdyom & Kamera Kurulumu", "4K video ve podcast donanım listem", "https://github.com", { image_url: "/static/assets/images/showcase-creator.jpg", cta: "Detaylar" }, "full"],
      ["video", "100 Saniyede Modern JavaScript", "Full-stack geliştirme notları", kaanVid.watch_url, kaanVid, "full"],
      ["social", "YouTube", "Haftalık video incelemeler", "https://youtube.com", { platform: "youtube" }, "half"],
      ["social", "LinkedIn", "İş & marka iş birlikleri", "https://linkedin.com", { platform: "linkedin" }, "half"],
      ["contact", "Sponsorluk & Teknik Danışmanlık", "Hızlı iletişim kanalları", "mailto:kaan@llinktr.com", { email: "kaan@llinktr.com", phone: "+90 533 555 09 18", address: "Kadıköy, İstanbul" }, "full"],
    ];
    for (let i = 0; i < kaanBlocks.length; i++) {
      const [bt, t, sub, u, cfg, sz] = kaanBlocks[i];
      await db
        .prepare("INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)")
        .bind(kaanPid, bt, t, sub, u, JSON.stringify(cfg), sz, i + 1, now, now)
        .run();
    }

    // Seed /@roastlab
    const roastPage = await db
      .prepare(
        `INSERT INTO pages (user_id, slug, title, bio, avatar_url, cover_url, theme_id, accent_color, text_color, button_style, button_radius, layout_mode, social_icons_json, is_published, is_featured, views_count, created_at, updated_at)
         VALUES (?, 'roastlab', 'RoastLab Nitelikli Kahve', ?, '/static/assets/images/logo-roastlab.jpg', '/static/assets/images/showcase-cafe.jpg', 'premium_coffee', '#F5C16C', '#FFF7ED', 'solid', 'rounded', 'list', ?, 1, 1, 0, ?, ?)`
      )
      .bind(
        kaanId,
        "Kadıköy Moda'da haftalık taze kavrum nitelikli kahve çekirdekleri, QR masa menüsü ve online çekirdek mağazası.",
        JSON.stringify([
          { platform: "instagram", url: "https://instagram.com" },
          { platform: "whatsapp", url: "https://wa.me/905335550199" },
          { platform: "tiktok", url: "https://tiktok.com" },
        ]),
        now,
        now
      )
      .run();
    const roastPid = roastPage.meta.last_row_id;
    const roastMap = parseMapEmbed("40.9904, 29.0291");
    roastMap.map_mode = "single";
    roastMap.locations = [{ name: "RoastLab Moda Şubesi", query: "40.9904, 29.0291", lat: roastMap.lat, lng: roastMap.lng, color: "#EF4444", external_url: roastMap.external_url, embed_url: roastMap.embed_url }];
    const roastBlocks = [
      ["button", "Güncel Kahve & Tatlı QR Menüsü", "Masa menüsünü tek dokunuşla aç", "https://llinktr.com", { highlight: true, badge: "Menü" }, "full"],
      ["commerce", "Trendyol Çekirdek Mağazamız", "250g & 1kg taze kavrum paketler", "https://www.trendyol.com", { store: "trendyol" }, "full"],
      ["image_card", "Etiyopya Yirgacheffe & Cold Brew", "Haftanın özel çekirdeği tadım notları", "https://instagram.com", { image_url: "/static/assets/images/showcase-cafe.jpg", cta: "Keşfet" }, "full"],
      ["social", "Instagram", "@roastlab.moda", "https://instagram.com", { platform: "instagram" }, "half"],
      ["social", "WhatsApp Sipariş", "Hızlı paket kahve", "https://wa.me/905335550199", { platform: "whatsapp" }, "half"],
      ["map", "RoastLab Moda Şubesi", "Caferağa Mah., Kadıköy / İstanbul", roastMap.external_url, roastMap, "full"],
      ["contact", "Kafe İletişim & Çalışma Saatleri", "Her gün 08:30 – 22:30", "tel:+905335550199", { phone: "+90 533 555 01 99", email: "merhaba@roastlab.tr", whatsapp: "+905335550199", address: "Moda Cad. No:42, Kadıköy" }, "full"],
    ];
    for (let i = 0; i < roastBlocks.length; i++) {
      const [bt, t, sub, u, cfg, sz] = roastBlocks[i];
      await db
        .prepare("INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)")
        .bind(roastPid, bt, t, sub, u, JSON.stringify(cfg), sz, i + 1, now, now)
        .run();
    }

    // Seed /@mera-sofra
    await ensureMeraSofraPage(db, selinId, now);

    // Short links
    for (const [uid, code, orig, title] of [
      [selinId, "studyo", "https://figma.com", "Selin Stüdyo UI Kiti"],
      [kaanId, "roast", "https://www.trendyol.com", "RoastLab Çekirdek Kampanya"],
      [adminId, "tanitim", "https://llinktr.com", "llinktr Resmi Tanıtım"],
    ]) {
      await db
        .prepare("INSERT OR IGNORE INTO short_links (user_id, code, original_url, title, clicks_count, is_active, created_at) VALUES (?, ?, ?, ?, 0, 1, ?)")
        .bind(uid, code, orig, title, now)
        .run();
    }

    await db
      .prepare("INSERT OR IGNORE INTO contact_messages (name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, 'new', ?)")
      .bind("Elif Yılmaz", "elif@marka.tr", "Kurumsal Ajans Kullanımı", "Ajansımızdaki 8 müşteri hesabı için toplu yönetim hakkında bilgi almak istiyoruz.", now)
      .run();
  }

  await db
    .prepare("INSERT OR IGNORE INTO site_settings (key, value_json, updated_at) VALUES ('home_settings', ?, ?)")
    .bind(JSON.stringify(DEFAULT_HOME_SETTINGS), now)
    .run();

  for (const post of V7_BLOG_POSTS) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO blog_posts (slug, title, category, summary, content_json, cover_url, read_minutes, is_published, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)"
      )
      .bind(post.slug, post.title, post.category, post.summary, JSON.stringify(post.sections), post.cover_url, post.read_minutes, now, now)
      .run();
  }

  for (const art of V7_HELP_ARTICLES) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO help_articles (slug, title, category, summary, steps_json, tags_json, image_url, is_published, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)"
      )
      .bind(art.slug, art.title, art.category, art.summary, JSON.stringify(art.steps), JSON.stringify(art.tags), art.image_url, now, now)
      .run();
  }

  await db.prepare("INSERT OR IGNORE INTO site_settings (key, value_json, updated_at) VALUES ('seed_v1_cf', 'true', ?)").bind(now).run();
  await db.prepare("INSERT OR IGNORE INTO site_settings (key, value_json, updated_at) VALUES ('seed_v2_flagship_profiles', 'true', ?)").bind(now).run();
  _seededChecked = true;
}

async function ensureMeraSofraPage(db, ownerId, now) {
  const existing = await db.prepare("SELECT id FROM pages WHERE slug = 'mera-sofra'").first();
  if (existing) return existing.id;

  const meraRes = await db
    .prepare(
      `INSERT INTO pages (user_id, slug, title, bio, avatar_url, cover_url, theme_id, accent_color, text_color, button_style, button_radius, layout_mode, social_icons_json, social_position, social_style, header_style, font_pair, is_published, is_featured, views_count, created_at, updated_at)
       VALUES (?, 'mera-sofra', 'Mera Sofra & Bistro', ?, '/static/assets/images/logo-mera-sofra.jpg', '/static/assets/images/showcase-restaurant.jpg', 'gold_lux', '#FBBF24', '#FFFBEB', 'outline', 'rounded', 'bento', ?, 'top', 'glass', 'banner', 'editorial', 1, 1, 0, ?, ?)`
    )
    .bind(
      ownerId,
      "Akdeniz mutfağı, odun fırını lezzetleri, online masa rezervasyonu ve Yemeksepeti hızlı sipariş.",
      JSON.stringify([
        { platform: "instagram", url: "https://instagram.com" },
        { platform: "whatsapp", url: "https://wa.me/905325550888" },
      ]),
      now,
      now
    )
    .run();
  const meraPid = meraRes.meta.last_row_id;
  const meraMap = parseMapEmbed("41.0422, 29.0072");
  meraMap.map_mode = "single";
  meraMap.locations = [{ name: "Mera Sofra Beşiktaş Şubesi", query: "41.0422, 29.0072", lat: meraMap.lat, lng: meraMap.lng, color: "#EF4444", external_url: meraMap.external_url, embed_url: meraMap.embed_url }];
  const meraBlocks = [
    ["button", "Akşam Yemeği Masa Rezervasyonu", "WhatsApp ile 30 saniyede masa ayırt", "https://wa.me/905325550888", { highlight: true, badge: "Rezervasyon" }, "full"],
    ["commerce", "Yemeksepeti Online Sipariş", "Beşiktaş & Nişantaşı bölgesine sıcak teslimat", "https://www.yemeksepeti.com", { store: "yemeksepeti" }, "full"],
    ["image_card", "Şefin Tadım Menüsü & Meze Sofrası", "Mevsimlik yerel ürünlerle günlük taze hazırlık", "https://instagram.com", { image_url: "/static/assets/images/showcase-restaurant.jpg", cta: "Menüyü Gör" }, "full"],
    ["map", "Mera Sofra Beşiktaş Şubesi", "Sinanpaşa Mah., Beşiktaş / İstanbul", meraMap.external_url, meraMap, "full"],
    ["contact", "Rezervasyon & Özel Etkinlikler", "Her gün 12:00 – 00:00", "tel:+905325550888", { phone: "+90 532 555 08 88", email: "rezervasyon@merasofra.tr", whatsapp: "+905325550888", address: "Ihlamurdere Cad. No:18, Beşiktaş" }, "full"],
  ];
  for (let i = 0; i < meraBlocks.length; i++) {
    const [bt, t, sub, u, cfg, sz] = meraBlocks[i];
    await db
      .prepare("INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)")
      .bind(meraPid, bt, t, sub, u, JSON.stringify(cfg), sz, i + 1, now, now)
      .run();
  }
  return meraPid;
}

async function applyFlagshipV2Upgrade(db) {
  const now = utcNowIso();
  const selinVid = parseVideoEmbed("https://www.youtube.com/watch?v=fQc0hJfkYUQ");
  const kaanVid = parseVideoEmbed("https://www.youtube.com/watch?v=DHjqpvDnNGE");
  const llVid = parseVideoEmbed("https://www.youtube.com/watch?v=c9Wg6Cb_YlU");

  await db
    .prepare("UPDATE pages SET title = 'Selin Butik & Tasarım', avatar_url = '/static/assets/images/logo-selin-butik.jpg', cover_url = '/static/assets/images/showcase-butik.jpg', is_published = 1, is_featured = 1, updated_at = ? WHERE slug = 'selin'")
    .bind(now)
    .run();
  await db
    .prepare("UPDATE pages SET title = 'Kaan Demir — Stüdyo', avatar_url = '/static/assets/images/logo-kaan-dev.jpg', cover_url = '/static/assets/images/showcase-creator.jpg', is_published = 1, is_featured = 1, updated_at = ? WHERE slug = 'kaan-dev'")
    .bind(now)
    .run();
  await db
    .prepare("UPDATE pages SET title = 'RoastLab Nitelikli Kahve', avatar_url = '/static/assets/images/logo-roastlab.jpg', cover_url = '/static/assets/images/showcase-cafe.jpg', is_published = 1, is_featured = 1, updated_at = ? WHERE slug = 'roastlab'")
    .bind(now)
    .run();

  const selinRow = await db.prepare("SELECT id, user_id FROM pages WHERE slug = 'selin'").first();
  if (selinRow) {
    await db
      .prepare("UPDATE blocks SET title = 'Butik E-Ticaret & Tasarım Sürecim', subtitle = 'Yeni sezon vitrin kurgusu', url = ?, config_json = ?, updated_at = ? WHERE page_id = ? AND block_type = 'video'")
      .bind(selinVid.watch_url, JSON.stringify(selinVid), now, selinRow.id)
      .run();
    await ensureMeraSofraPage(db, selinRow.user_id, now);
  }

  const kaanRow = await db.prepare("SELECT id FROM pages WHERE slug = 'kaan-dev'").first();
  if (kaanRow) {
    await db
      .prepare("UPDATE blocks SET url = 'https://github.com', config_json = ?, updated_at = ? WHERE page_id = ? AND block_type = 'image_card'")
      .bind(JSON.stringify({ image_url: "/static/assets/images/showcase-creator.jpg", cta: "Detaylar" }), now, kaanRow.id)
      .run();
    const hasKaanVid = await db.prepare("SELECT id FROM blocks WHERE page_id = ? AND block_type = 'video'").bind(kaanRow.id).first();
    if (hasKaanVid) {
      await db
        .prepare("UPDATE blocks SET title = '100 Saniyede Modern JavaScript', subtitle = 'Full-stack geliştirme notları', url = ?, config_json = ?, updated_at = ? WHERE id = ?")
        .bind(kaanVid.watch_url, JSON.stringify(kaanVid), now, hasKaanVid.id)
        .run();
    } else {
      const maxP = (await db.prepare("SELECT COALESCE(MAX(position), 0) AS mp FROM blocks WHERE page_id = ?").bind(kaanRow.id).first())?.mp || 4;
      await db
        .prepare("INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at) VALUES (?, 'video', '100 Saniyede Modern JavaScript', 'Full-stack geliştirme notları', ?, ?, 'full', ?, 1, 0, ?, ?)")
        .bind(kaanRow.id, kaanVid.watch_url, JSON.stringify(kaanVid), maxP + 1, now, now)
        .run();
    }
  }

  const llRow = await db.prepare("SELECT id FROM pages WHERE slug = 'llinktr'").first();
  if (llRow) {
    const hasLlVid = await db.prepare("SELECT id FROM blocks WHERE page_id = ? AND block_type = 'video'").bind(llRow.id).first();
    if (hasLlVid) {
      await db
        .prepare("UPDATE blocks SET title = 'Modern Vitrin & UI/UX Tasarım Rehberi', subtitle = 'Adım adım sayfa tasarımı', url = ?, config_json = ?, updated_at = ? WHERE id = ?")
        .bind(llVid.watch_url, JSON.stringify(llVid), now, hasLlVid.id)
        .run();
    } else {
      const maxP = (await db.prepare("SELECT COALESCE(MAX(position), 0) AS mp FROM blocks WHERE page_id = ?").bind(llRow.id).first())?.mp || 6;
      await db
        .prepare("INSERT INTO blocks (page_id, block_type, title, subtitle, url, config_json, size, position, is_active, clicks_count, created_at, updated_at) VALUES (?, 'video', 'Modern Vitrin & UI/UX Tasarım Rehberi', 'Adım adım sayfa tasarımı', ?, ?, 'full', ?, 1, 0, ?, ?)")
        .bind(llRow.id, llVid.watch_url, JSON.stringify(llVid), maxP + 1, now, now)
        .run();
    }
  }

  // Ensure no legacy YouTube test URLs survive anywhere
  await db
    .prepare("UPDATE blocks SET url = ?, config_json = ?, updated_at = ? WHERE block_type = 'video' AND (url LIKE '%M7lc1UVf-VE%' OR url LIKE '%aqz-KE-bpKQ%')")
    .bind(llVid.watch_url, JSON.stringify(llVid), now)
    .run();

  await db
    .prepare("INSERT OR IGNORE INTO site_settings (key, value_json, updated_at) VALUES ('seed_v2_flagship_profiles', 'true', ?)")
    .bind(now)
    .run();
}

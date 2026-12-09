/**
 * Server-Side Rendered (SSR) HTML templates for llinktr.com on Cloudflare Workers.
 * Uses strict escaping (`esc`) and safe JSON embedding (`safeJson`), with zero inline JS.
 */

import { esc } from "./crypto.js";

function safeJson(obj) {
  return JSON.stringify(obj ?? {})
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function waDigits(raw) {
  return String(raw || "").replace(/[^0-9]/g, "");
}

function renderBase({
  title = "llinktr — %100 Ücretsiz Bio-Link, Bento & QR Platformu",
  metaDesc = "llinktr.com ile %100 ücretsiz, filigransız bio-link sayfaları, Bento Grid vitrinler, özel temalar, link kısaltıcı ve QR kod stüdyosu.",
  seoKeywords = "bio link, ücretsiz linktree alternatifi, tek link profil, bento grid, link kısaltıcı, qr kod, llinktr",
  seoRobots = "index, follow",
  canonicalUrl = "",
  ogTitle = "llinktr.com — %100 Ücretsiz Bio-Link, Link Kısaltıcı & QR Stüdyo",
  ogDesc = "llinktr.com ile sınırsız bağlantı, özel temalar, Bento Grid vitrinler, harita blokları ve canlı analitik tamamen ücretsiz.",
  ogImage = "/static/assets/brand/hero-phone.jpg",
  baseUrl = "https://llinktr.com",
  jsonLd = null,
  headExtra = "",
  bodyClass = "",
  body = "",
  scripts = "",
}) {
  const absOg = ogImage && ogImage.startsWith("http")
    ? ogImage
    : `${baseUrl.replace(/\/+$/, "")}${ogImage || "/static/assets/brand/hero-phone.jpg"}`;

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(metaDesc)}">
  <meta name="keywords" content="${esc(seoKeywords)}">
  <meta name="robots" content="${esc(seoRobots)}">
  ${canonicalUrl ? `<link rel="canonical" href="${esc(canonicalUrl)}">\n  <meta property="og:url" content="${esc(canonicalUrl)}">` : ""}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="llinktr.com">
  <meta property="og:title" content="${esc(ogTitle)}">
  <meta property="og:description" content="${esc(ogDesc)}">
  <meta property="og:image" content="${esc(absOg)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="/static/assets/brand/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=DM+Sans:wght@400;500;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&family=JetBrains+Mono:wght@400;600&family=Lora:wght@400;600&family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@500;700;800&family=Space+Grotesk:wght@500;700&family=Syne:wght@700;800&display=swap">
  <link rel="stylesheet" href="/static/css/design-system.css?v=10">
  <link rel="stylesheet" href="/static/css/bio-engine.css?v=16">
  ${jsonLd ? `<script type="application/ld+json">${safeJson(jsonLd)}</script>` : ""}
  ${headExtra}
</head>
<body class="${esc(bodyClass)}">
  ${body}
  <div id="toast-container" class="toast-container" aria-live="polite"></div>
  <script src="/static/js/common.js?v=9" defer></script>
  ${scripts}
</body>
</html>`;
}

function renderNavbar(currentUser) {
  const actionsHtml = currentUser
    ? `<a class="btn btn-primary btn-sm" href="${currentUser.role === "admin" ? "/admin31" : "/panel"}">${currentUser.role === "admin" ? "Admin31" : "Panelim"}</a>`
    : `<a class="btn btn-ghost btn-sm" href="/giris">Giriş Yap</a>\n       <a class="btn btn-primary btn-sm" href="/kayit">Ücretsiz Başla</a>`;

  const mobileCta = !currentUser
    ? `<div class="mobile-nav-cta-row">
         <a class="btn btn-outline btn-sm" href="/giris">Giriş Yap</a>
         <a class="btn btn-primary btn-sm" href="/kayit">Ücretsiz Başla</a>
       </div>`
    : "";

  return `<header class="topbar">
  <div class="container topbar-inner">
    <a class="brand" href="/">
      <img class="brand-logo" src="/static/assets/brand/logo.png" alt="llinktr.com">
      <span class="badge badge-lime">%100 Ücretsiz</span>
    </a>
    <nav class="nav-links" aria-label="Ana Menü">
      <a href="/#ozellikler">Özellikler</a>
      <a href="/#temalar">Temalar</a>
      <a href="/#ornekler">Örnekler</a>
      <a href="/kisaltici">Kısaltıcı</a>
      <a href="/qr">QR Stüdyo</a>
      <a href="/blog">Blog</a>
      <a href="/yardim">Yardım</a>
    </nav>
    <div class="nav-actions">
      ${actionsHtml}
      <button type="button" id="nav-drawer-toggle" class="nav-mobile-toggle" aria-label="Menüyü Aç/Kapat" aria-expanded="false" aria-controls="mobile-nav-drawer">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </button>
    </div>
  </div>
  <nav id="mobile-nav-drawer" class="mobile-nav-drawer hidden" aria-label="Mobil Menü">
    <div class="container mobile-nav-links">
      <a href="/#ozellikler">Özellikler</a>
      <a href="/#temalar">Temalar</a>
      <a href="/#ornekler">Örnek Profiller</a>
      <a href="/kisaltici">Link Kısaltıcı</a>
      <a href="/qr">QR Stüdyo</a>
      <a href="/blog">Blog</a>
      <a href="/yardim">Yardım Merkezi</a>
      <a href="/iletisim">İletişim</a>
      <a href="/hakkimizda">Hakkımızda</a>
      ${mobileCta}
    </div>
  </nav>
</header>`;
}

function renderSubnav(pathname = "") {
  const items = [
    ["/kisaltici", "Link Kısaltıcı"],
    ["/qr", "QR Stüdyo"],
    ["/blog", "Blog"],
    ["/yardim", "Yardım Merkezi"],
    ["/iletisim", "İletişim"],
    ["/hakkimizda", "Hakkımızda"],
    ["/kvkk", "KVKK"],
    ["/gizlilik", "Gizlilik"],
    ["/kosullar", "Koşullar"],
  ];
  return `<nav class="sub-nav-strip" aria-label="Sayfa Alt Menüsü">
  ${items
    .map(
      ([href, label]) =>
        `<a href="${href}" class="${pathname.startsWith(href) ? "is-active" : ""}">${label}</a>`
    )
    .join("\n  ")}
</nav>`;
}

function renderFooter() {
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <a class="brand" href="/">
          <img class="brand-logo" src="/static/assets/brand/logo.png" alt="llinktr.com" style="height:28px;">
          <span class="badge badge-lime">%100 Ücretsiz</span>
        </a>
        <p class="footer-brand-desc">
          Tek bio bağlantısında Bento vitrin, 68+ hazır tema, akıllı kısa link oluşturma, vektörel QR stüdyosu ve 24+ Türkiye mağaza kısayolu. Filigransız ve sınırsız.
        </p>
      </div>
      <div class="footer-col">
        <h4>Platform</h4>
        <ul class="footer-col-list">
          <li><a href="/#ozellikler">Özellikler</a></li>
          <li><a href="/#temalar">Hazır Temalar</a></li>
          <li><a href="/#ornekler">Örnek Profiller</a></li>
          <li><a href="/kayit">Ücretsiz Başla</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h4>Araçlar &amp; Rehberler</h4>
        <ul class="footer-col-list">
          <li><a href="/kisaltici">Akıllı Link Kısaltıcı</a></li>
          <li><a href="/qr">Vektörel QR Stüdyo</a></li>
          <li><a href="/blog">llinktr Blog</a></li>
          <li><a href="/yardim">Yardım Merkezi</a></li>
          <li><a href="/iletisim">İletişim &amp; Destek</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h4>Kurumsal &amp; Yasal</h4>
        <ul class="footer-col-list">
          <li><a href="/hakkimizda">Hakkımızda</a></li>
          <li><a href="/kvkk">KVKK Aydınlatma Metni</a></li>
          <li><a href="/gizlilik">Gizlilik Politikası</a></li>
          <li><a href="/kosullar">Kullanım Koşulları</a></li>
          <li><a href="/giris">Üye Girişi</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© 2026 llinktr.com — Herkes için sonsuza dek %100 ücretsiz Bio-Link &amp; QR stüdyosu.</span>
      <div class="footer-links">
        <a href="/hakkimizda">Hakkımızda</a>
        <a href="/kvkk">KVKK</a>
        <a href="/gizlilik">Gizlilik</a>
        <a href="/kosullar">Koşullar</a>
      </div>
    </div>
  </div>
</footer>`;
}

function renderStageVars(theme) {
  return `--bio-bg: ${esc(theme.bg_css)}; --bio-bg-size: ${esc(theme.bg_size)}; --bio-fade-color: ${esc(theme.fade_color)}; --bio-card: ${esc(theme.card_bg)}; --bio-border: ${esc(theme.card_border)}; --bio-text: ${esc(theme.text_color)}; --bio-muted: ${esc(theme.muted_color)}; --bio-accent: ${esc(theme.accent_color)}; --bio-btn-bg: ${esc(theme.button_bg)}; --bio-btn-text: ${esc(theme.button_text)}; --bio-btn-border: ${esc(theme.button_border)}; --bio-radius: ${esc(theme.button_radius_css)}; --bio-font-heading: ${esc(theme.font_heading)}; --bio-font-body: ${esc(theme.font_body)};`;
}

function renderHeaderMarkup(b, cfg) {
  const hasCfg = Boolean(cfg && cfg.heading_size);
  const hSize = ["sm", "md", "lg", "xl"].includes(cfg.heading_size) ? cfg.heading_size : "sm";
  const align = ["left", "center", "right"].includes(cfg.align) ? cfg.align : (hasCfg ? "center" : "left");
  const tone = ["text", "accent"].includes(cfg.tone) ? cfg.tone : (hasCfg ? "text" : "accent");
  const upper = hasCfg ? Boolean(cfg.uppercase) : true;
  return `<div class="bio-block"><div class="bio-section-header bio-head-align-${esc(align)} bio-head-size-${esc(hSize)} bio-head-tone-${esc(tone)}${upper ? " bio-head-upper" : ""}"><div class="bio-section-header-title">${esc(b.title)}</div>${b.subtitle ? `<div class="bio-section-header-sub">${esc(b.subtitle)}</div>` : ""}</div></div>`;
}

function renderHeroPreviewBlock(b, slug, socialPlatforms, commercePresets) {
  const cfg = b.config || {};
  const href = `/@${esc(slug)}`;
  if (b.block_type === "header") {
    return renderHeaderMarkup(b, cfg);
  }
  if (b.block_type === "divider") {
    return `<div class="bio-block"><div class="bio-divider bio-divider-solid bio-divider-continuous"></div></div>`;
  }
  if (b.block_type === "social") {
    const plat = socialPlatforms[cfg.platform || "web"] || socialPlatforms.web;
    return `<div class="bio-block size-${esc(b.size)}">
      <a class="bio-card" href="${href}">
        <span class="bio-icon-box"><img class="bio-logo-img" src="${esc(plat.logo)}" alt="${esc(plat.label)}"></span>
        <div class="bio-card-body">
          <div class="bio-card-title">${esc(b.title)}</div>
          ${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}
        </div>
      </a>
    </div>`;
  }
  if (b.block_type === "commerce") {
    const store = commercePresets[cfg.store || "shopier"] || commercePresets.trendyol;
    return `<div class="bio-block size-${esc(b.size)}">
      <a class="bio-card" href="${href}">
        <span class="bio-icon-box"><img class="bio-logo-img" src="${esc(store.logo)}" alt="${esc(store.label)}"></span>
        <div class="bio-card-body">
          <div class="bio-card-title">${esc(b.title)}</div>
          ${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}
        </div>
        <span class="bio-badge-pill">${esc(cfg.badge || store.badge)}</span>
      </a>
    </div>`;
  }
  if (b.block_type === "button") {
    return `<div class="bio-block size-${esc(b.size)}">
      <a class="bio-card ${cfg.highlight ? "bio-card-highlight" : ""}" href="${href}">
        <div class="bio-card-body">
          <div class="bio-card-title">${esc(b.title)}</div>
          ${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}
        </div>
        <span class="bio-badge-pill">${esc(cfg.badge || "↗")}</span>
      </a>
    </div>`;
  }
  if (b.block_type === "image_card") {
    return `<div class="bio-block size-${esc(b.size)}">
      <a class="bio-card bio-image-card" href="${href}">
        <img src="${esc(cfg.image_url)}" alt="${esc(b.title)}">
        <div class="bio-image-meta">
          <div class="bio-card-body">
            <div class="bio-card-title">${esc(b.title)}</div>
            ${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}
          </div>
          <span class="bio-badge-pill">${esc(cfg.cta || "İncele")}</span>
        </div>
      </a>
    </div>`;
  }
  if (b.block_type === "gallery") {
    const imgs = (cfg.images || []).slice(0, 2);
    return `<div class="bio-block">
      <div class="bio-card bio-gallery-card">
        <div class="bio-card-title">${esc(b.title)}</div>
        <div class="bio-gallery-grid2">
          ${imgs
            .map(
              (gi) => `<div class="bio-gallery-tile"><img src="${esc(gi.url)}" alt="${esc(gi.caption || b.title)}"></div>`
            )
            .join("")}
        </div>
      </div>
    </div>`;
  }
  if (b.block_type === "video") {
    return `<div class="bio-block">
      <a class="bio-card" href="${href}">
        <span class="bio-icon-box"><img class="bio-logo-img" src="/static/assets/logos/youtube.png" alt="Video"></span>
        <div class="bio-card-body">
          <div class="bio-card-title">${esc(b.title)}</div>
          ${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}
        </div>
        <span class="bio-badge-pill">▶ Video</span>
      </a>
    </div>`;
  }
  if (b.block_type === "map") {
    return `<div class="bio-block">
      <a class="bio-card" href="${href}">
        <span class="bio-icon-box"><img class="bio-logo-img" src="/static/assets/logos/web.png" alt="Konum"></span>
        <div class="bio-card-body">
          <div class="bio-card-title">${esc(b.title)}</div>
          ${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}
        </div>
        <span class="bio-badge-pill">Harita ↗</span>
      </a>
    </div>`;
  }
  if (b.block_type === "contact") {
    return `<div class="bio-block">
      <a class="bio-card" href="${href}">
        <span class="bio-icon-box"><img class="bio-logo-img" src="/static/assets/logos/phone.png" alt="İletişim"></span>
        <div class="bio-card-body">
          <div class="bio-card-title">${esc(b.title)}</div>
          ${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}
        </div>
        <span class="bio-badge-pill">İletişim</span>
      </a>
    </div>`;
  }
  if (b.block_type === "social_row") {
    return `<div class="bio-block">
      <div class="bio-card bio-text-card">
        <div class="bio-card-title">${esc(b.title || "Sosyal Ağlar")}</div>
        <div class="bio-card-sub">${(cfg.items || []).length} platform bağlantısı</div>
      </div>
    </div>`;
  }
  if (b.block_type === "logo") {
    const lSize = ["sm", "md", "lg"].includes(cfg.logo_size) ? cfg.logo_size : "md";
    const lShape = cfg.logo_shape === "rounded" ? "rounded" : "circle";
    const lFit = cfg.logo_fit === "contain" ? "contain" : "cover";
    const tSize = ["sm", "md", "lg", "xl"].includes(cfg.title_size) ? cfg.title_size : "md";
    const tag = b.url ? "a" : "div";
    const attr = b.url ? `href="${href}"` : "";
    return `<div class="bio-block"><${tag} class="bio-logo-block" ${attr}>
      <span class="bio-logo-avatar bio-logo-${esc(lSize)} bio-logo-shape-${esc(lShape)} bio-logo-fit-${esc(lFit)}"><img src="${esc(cfg.image_url || "/static/assets/brand/favicon.png")}" alt="${esc(b.title || "Logo")}" loading="lazy"></span>
      ${b.title ? `<span class="bio-logo-title bio-logo-title-${esc(tSize)}">${esc(b.title)}</span>` : ""}
      ${b.subtitle ? `<span class="bio-logo-sub">${esc(b.subtitle)}</span>` : ""}
    </${tag}></div>`;
  }
  const txtAlign = ["left", "center", "right"].includes(cfg.align) ? cfg.align : "center";
  const txtSize = ["sm", "md", "lg"].includes(cfg.text_size) ? cfg.text_size : "md";
  return `<div class="bio-block">
    <div class="bio-card bio-text-card bio-text-align-${esc(txtAlign)} bio-text-size-${esc(txtSize)}">
      <div class="bio-text-inner">
        ${b.title ? `<div class="bio-text-title">${esc(b.title)}</div>` : ""}
        ${b.subtitle ? `<div class="bio-text-body">${esc(b.subtitle)}</div>` : ""}
      </div>
    </div>
  </div>`;
}

export function renderLandingPage({
  currentUser,
  homeSettings,
  heroPage,
  heroBlocks,
  heroTheme,
  themes,
  featuredPages,
  stats,
  commerceLogos,
  socialLogos,
  socialPlatforms,
  commercePresets,
  baseUrl,
}) {
  const heroSocialBar =
    heroPage && heroPage.social_icons && heroPage.social_icons.length && heroTheme?.social_position === "top"
      ? `<nav class="bio-social-bar" aria-label="Vitrin Sosyal Medya">
          ${heroPage.social_icons
            .map((sc) => {
              const splat = socialPlatforms[sc.platform] || socialPlatforms.web;
              const isTel = String(sc.url || "").startsWith("tel:");
              return `<a class="bio-social-circle" href="${esc(sc.url)}" ${isTel ? "" : 'target="_blank" rel="noopener noreferrer"'} title="${esc(splat.label)}">
                <img src="${esc(splat.logo)}" alt="${esc(splat.label)}" width="22" height="22">
              </a>`;
            })
            .join("")}
        </nav>`
      : "";

  const heroPhoneHtml =
    heroPage && heroTheme
      ? `<div id="hero-phone-screen"
             data-default-theme="${esc(heroPage.theme_id)}"
             data-default-header="${esc(heroTheme.header_style)}"
             data-default-effect="${esc(heroTheme.bg_effect)}"
             data-default-social-style="${esc(heroTheme.social_style)}"
             data-default-social-size="${esc(heroTheme.social_size)}"
             data-bio-effect="${esc(heroTheme.bg_effect)}"
             class="phone-screen bio-stage btn-style-${esc(heroTheme.button_style)} bio-header-${esc(heroTheme.header_style)} bio-effect-${esc(heroTheme.bg_effect)} social-style-${esc(heroTheme.social_style)} social-size-${esc(heroTheme.social_size)}"
             style="${renderStageVars(heroTheme)}">
          <div class="bio-shell bio-shell-compact">
            ${heroPage.cover_url && heroTheme.header_style !== "minimal" ? `<div class="bio-cover"><img src="${esc(heroPage.cover_url)}" alt="${esc(heroPage.title)} kapak görseli"></div>` : ""}
            <div class="bio-hero">
              <img class="bio-avatar" src="${esc(heroPage.avatar_url)}" alt="${esc(heroPage.title)}">
              <div class="bio-handle">@${esc(heroPage.slug)}</div>
              <h2 class="bio-title">${esc(heroPage.title)}</h2>
              ${heroPage.bio ? `<p class="bio-desc">${esc(heroPage.bio)}</p>` : ""}
            </div>
            ${heroSocialBar}
            <div id="hero-preview-blocks" class="bio-blocks layout-${esc(heroPage.layout_mode)}">
              ${heroBlocks.slice(0, 12).map((b) => renderHeroPreviewBlock(b, heroPage.slug, socialPlatforms, commercePresets)).join("")}
            </div>
            <div class="bio-footer"><a href="/@${esc(heroPage.slug)}">llinktr.com ile oluşturuldu</a></div>
          </div>
        </div>`
      : "";

  const marqueeItems = [...commerceLogos, ...socialLogos, ...commerceLogos, ...socialLogos]
    .map(
      (item) => `<span class="logo-pill-item">
        <span class="logo-pill-icon"><img src="${esc(item.logo)}" alt="${esc(item.label)}" loading="lazy"></span>
        <span>${esc(item.label)}</span>
      </span>`
    )
    .join("");

  const featuredSection = featuredPages.length
    ? `<section id="ornekler" class="section section-alt">
      <div class="container">
        <div class="section-head" data-elastic>
          <h2>Sektörel Örnek Profiller</h2>
          <p>Gerçek görsellerle ve aktif bloklarla hazırlanmış vitrinleri canlı inceleyip kendi markana uyarla.</p>
        </div>
        <div class="showcase-profiles-grid" data-stagger-group>
          ${featuredPages
            .map(
              (fp, idx) => `<article class="showcase-profile-card stagger-row" style="--stagger-idx:${idx};">
                <div class="showcase-card-cover">
                  <img src="${esc(fp.cover_url || "/static/assets/images/cover-studio.jpg")}" alt="${esc(fp.title)} vitrin görseli">
                  <span class="badge badge-lime showcase-card-tag">${fp.layout_mode === "bento" ? "Bento Grid" : "Klasik Liste"}</span>
                </div>
                <div class="showcase-card-body">
                  <div class="showcase-card-identity">
                    <img class="showcase-card-avatar" src="${esc(fp.avatar_url || "/static/assets/images/avatar-selin.jpg")}" alt="${esc(fp.title)}">
                    <div>
                      <h3>${esc(fp.title)}</h3>
                      <span class="showcase-card-slug">llinktr.com/@${esc(fp.slug)}</span>
                    </div>
                  </div>
                  ${fp.bio ? `<p class="showcase-card-bio">${esc(fp.bio)}</p>` : ""}
                  <div class="showcase-card-foot">
                    <span class="badge badge-muted">${Number(fp.block_count || 0)} Aktif Blok</span>
                    <a class="btn btn-outline btn-sm" href="/@${esc(fp.slug)}" target="_blank" rel="noopener">Vitrini İncele →</a>
                  </div>
                </div>
              </article>`
            )
            .join("")}
        </div>
      </div>
    </section>`
    : "";

  const body = `${renderNavbar(currentUser)}
<canvas id="cursor-trail-canvas" aria-hidden="true"></canvas>
<main>
  <section id="hero-choreo-stage" class="hero-section hero-choreo-stage">
    <div class="hero-sticky-viewport">
      <div class="container hero-stage-inner">
        <div class="hero-grid">
          <div id="hero-copy-col" class="hero-copy-col" data-elastic>
            <span class="badge badge-lime">${esc(homeSettings.hero_badge)}</span>
            <h1 class="hero-title">${esc(homeSettings.hero_title)}</h1>
            <p class="hero-lead">${esc(homeSettings.hero_subtitle)}</p>
            <form id="claim-form" class="claim-box" autocomplete="off">
              <span class="claim-prefix">llinktr.com/@</span>
              <input id="claim-input" class="claim-input" type="text" placeholder="markan-veya-adin" maxlength="40" aria-label="Sayfa adresi">
              <button id="claim-submit" type="submit" class="btn btn-primary">${esc(homeSettings.hero_cta_text)}</button>
            </form>
            <div id="claim-status" class="claim-status">Örnek: atolye, kahve-evi, marka-vitrin</div>
            <div class="eco-switcher">
              <div class="eco-tabs" role="tablist" aria-label="Platform Modülleri">
                <button type="button" class="eco-tab-btn active" data-eco-mode="biolink">Bio-Link Vitrin</button>
                <button type="button" class="eco-tab-btn" data-eco-mode="shortener">Link Kısaltıcı</button>
                <button type="button" class="eco-tab-btn" data-eco-mode="qr">Vektörel QR Stüdyo</button>
              </div>
              <div class="eco-panel">
                <span id="eco-desc">10 farklı sayfa, sayfa başına 50 blok, ${stats.themes_count}+ tema, Özel CSS ve yuvarlak sosyal medya ikonları.</span>
                <a id="eco-cta" class="btn btn-outline btn-sm" href="/kayit">Ücretsiz Başla →</a>
              </div>
            </div>
            <div class="hero-trust-row">
              <span>✓ 10 Farklı Sayfa</span>
              <span>✓ Sayfa Başına 50 Blok</span>
              <span>✓ ${stats.themes_count}+ Tema &amp; Özel Tema</span>
              <span>✓ Özel CSS Dahil</span>
            </div>
          </div>
          <div id="hero-preview-col" class="preview-column">
            <div id="hero-preview-controls" class="preview-controls" aria-label="Canlı Önizleme Kontrolleri">
              <button type="button" class="pill-toggle active" data-layout-btn="bento">Bento Grid</button>
              <button type="button" class="pill-toggle" data-layout-btn="list">Klasik Liste</button>
              ${themes
                .slice(0, 4)
                .map(
                  (t) =>
                    `<button type="button" class="pill-toggle ${heroPage && heroPage.theme_id === t.id ? "active" : ""}" data-theme-btn="${esc(t.id)}">${esc(t.name)}</button>`
                )
                .join("")}
            </div>
            <div class="phone-frame iphone-chassis">
              <span class="iphone-side-btn iphone-btn-action" aria-hidden="true"></span>
              <span class="iphone-side-btn iphone-btn-vol-up" aria-hidden="true"></span>
              <span class="iphone-side-btn iphone-btn-vol-down" aria-hidden="true"></span>
              <span class="iphone-side-btn iphone-btn-power" aria-hidden="true"></span>
              <div class="iphone-bezel">
                <div class="iphone-top-bar" aria-hidden="true">
                  <span class="iphone-time">9:41</span>
                  <div class="iphone-dynamic-island">
                    <span class="iphone-speaker-mesh"></span>
                    <span class="iphone-camera-lens"></span>
                  </div>
                  <div class="iphone-status-icons">
                    <svg width="14" height="10" viewBox="0 0 15 10" fill="currentColor"><rect x="0" y="6" width="2.2" height="4" rx="0.6"/><rect x="3.4" y="4.2" width="2.2" height="5.8" rx="0.6"/><rect x="6.8" y="2.2" width="2.2" height="7.8" rx="0.6"/><rect x="10.2" y="0" width="2.2" height="10" rx="0.6"/></svg>
                    <svg width="20" height="10" viewBox="0 0 22 11" fill="none"><rect x="0.8" y="0.8" width="18" height="9.4" rx="2.6" stroke="currentColor" stroke-width="1.2"/><rect x="2.4" y="2.4" width="14.8" height="6.2" rx="1.4" fill="currentColor"/><path d="M20 3.6v3.8a1.2 1.2 0 0 0 0-3.8z" fill="currentColor"/></svg>
                  </div>
                </div>
                <div id="phone-act-banner" class="phone-act-banner" aria-hidden="true">
                  <span class="phone-act-dot"></span>
                  <span>%100 ÜCRETSİZ · TÜM TEMALAR AÇIK</span>
                </div>
                ${heroPhoneHtml}
                <div class="iphone-home-indicator" aria-hidden="true"></div>
              </div>
            </div>
          </div>
        </div>
        <div id="story-act-themes" class="story-act-card story-pos-left" aria-hidden="true">
          <span class="badge badge-lime">SAHNE 02 · SINIRSIZ TEMA MOTORU</span>
          <h3>${stats.themes_count}+ Tema ve Özel Arka Plan,<br>%100 Ücretsiz</h3>
          <p>Ücretli plan kilidi veya filigran yok. Araba, manzara, butik dükkan ve canlı degrade temalar arasında tek tıkla geçiş yap; ister kendi fotoğrafını yükle.</p>
          <div class="story-theme-chips">
            <span class="story-chip">llinktr İmza</span>
            <span class="story-chip">Spor Araba</span>
            <span class="story-chip">Göl Gün Batımı</span>
            <span class="story-chip">Butik Vitrin</span>
          </div>
        </div>
        <div id="story-act-css" class="story-act-card story-pos-right" aria-hidden="true">
          <span class="badge badge-lime">SAHNE 03 · ÖZEL CSS &amp; ANİMASYON</span>
          <h3>Canlı Özel CSS &amp; Parlayan<br>Blok Efektleri</h3>
          <p>Sadece hazır kalıplarla kalma. Görünüm stüdyosundan Özel CSS, Google Fonts, arka plan partikülleri ve interaktif kart efektlerini anında uygula.</p>
          <pre class="story-code-box"><code>.bio-card:hover {\n  border-color: #d6ff00;\n  box-shadow: 0 0 24px rgba(214,255,0,.28);\n  transform: translateY(-2px) scale(1.02);\n}</code></pre>
        </div>
        <div id="story-act-eco" class="story-act-card story-pos-left" aria-hidden="true">
          <span class="badge badge-lime">SAHNE 04 · TÜRKİYE E-TİCARET &amp; HARİTA</span>
          <h3>24+ Marka Logosu, Galeri,<br>Google Haritalar &amp; QR Stüdyo</h3>
          <p>Trendyol, Shopier, WhatsApp, Biletix ve Telefon ikonlarını yuvarlak veya blok olarak ekle; mağaza konumunu haritada göster, vektörel QR kodunu indir.</p>
          <div class="story-theme-chips">
            <span class="story-chip">Görsel Galeri (4’lü)</span>
            <span class="story-chip">Google Haritalar</span>
            <span class="story-chip">WhatsApp &amp; Telefon</span>
          </div>
        </div>
        <div id="hero-story-dots" class="hero-story-dots" aria-hidden="true">
          <span class="story-dot active" data-dot-idx="0" title="Sahne 1: Vitrin"></span>
          <span class="story-dot" data-dot-idx="1" title="Sahne 2: Temalar"></span>
          <span class="story-dot" data-dot-idx="2" title="Sahne 3: Özel CSS"></span>
          <span class="story-dot" data-dot-idx="3" title="Sahne 4: Ekosistem"></span>
          <span class="story-dot" data-dot-idx="4" title="Sahne 5: Hemen Başla"></span>
        </div>
      </div>
      <button type="button" id="hero-scroll-cue" class="hero-scroll-cue" aria-label="Aşağı kaydır — deneyimi başlat">
        <span>Aşağı Kaydır — Deneyimi Başlat</span>
        <span class="scroll-cue-arrow" aria-hidden="true">↓</span>
      </button>
      <button type="button" id="hero-scroll-cue-corner" class="hero-scroll-cue-corner" aria-label="Aşağı Kaydır">
        <span>Kaydır</span>
        <span class="scroll-cue-arrow" aria-hidden="true">↓</span>
      </button>
    </div>
  </section>

  <section class="logo-strip-section" aria-label="Desteklenen Platformlar">
    <div class="container"><div class="logo-strip-caption">Türkiye ve Dünya Platformlarıyla Tek Tıkla Entegre</div></div>
    <div class="logo-marquee-wrap"><div class="logo-marquee-track">${marqueeItems}</div></div>
  </section>

  <section class="section stack-showcase-section">
    <div class="container">
      <div class="section-head" data-elastic>
        <h2>Tek Bir Linkte Güçlü Vitrin Deneyimi</h2>
        <p>Aşağı kaydırdıkça kartların katmanlı akışıyla llinktr stüdyosunun temel gücünü inceleyin.</p>
      </div>
      <div class="stack-cards-wrap">
        <article class="stack-card" style="--stack-idx:0;">
          <div class="stack-card-copy">
            <span class="badge badge-lime">01 · BENTO VİTRİN &amp; MARKA LOGOLARI</span>
            <h3>Tek Linkte Tüm Dijital Dünyan.</h3>
            <p>Trendyol, Shopier, Hepsiburada, WhatsApp, Instagram ve YouTube bağlantılarını gerçek yüksek çözünürlüklü logolarla 1×1 veya 2×1 Bento ızgarada sergile; üstelik sayfa başına 50 blok tamamen ücretsiz.</p>
            <div class="stack-tags"><span>✓ 24+ Mağaza Logosu</span><span>✓ Sürükle-Bırak Sıralama</span><span>✓ 4 Fotoğraflı Galeri Bloğu</span></div>
          </div>
          <div class="stack-card-visual">
            <div class="stack-mini-logos">
              <div class="stack-mini-pill"><img src="/static/assets/logos/trendyol.png" alt="Trendyol"><span>Trendyol</span></div>
              <div class="stack-mini-pill"><img src="/static/assets/logos/shopier.png" alt="Shopier"><span>Shopier</span></div>
              <div class="stack-mini-pill"><img src="/static/assets/logos/instagram.png" alt="Instagram"><span>Instagram</span></div>
              <div class="stack-mini-pill"><img src="/static/assets/logos/youtube.png" alt="YouTube"><span>YouTube</span></div>
              <div class="stack-mini-pill"><img src="/static/assets/logos/whatsapp.png" alt="WhatsApp"><span>WhatsApp</span></div>
              <div class="stack-mini-pill"><img src="/static/assets/logos/spotify.png" alt="Spotify"><span>Spotify</span></div>
            </div>
          </div>
        </article>
        <article class="stack-card" style="--stack-idx:1;">
          <div class="stack-card-copy">
            <span class="badge badge-lime">02 · AKILLI URL, QR STÜDYO &amp; KISA LİNK</span>
            <h3>Yapıştır, Algılasın, Saniyeler İçinde Paylaş.</h3>
            <p>Herhangi bir YouTube, Google Haritalar veya e-ticaret bağlantısını yapıştırdığın anda llinktr bloğunu tanır. Özel renkli vektörel SVG QR kodunu ve kısa linklerini tek tıkla indir.</p>
            <div class="stack-tags"><span>✓ Akıllı URL Algılama</span><span>✓ Renkli Vektörel QR</span><span>✓ Google Maps Konum</span></div>
          </div>
          <div class="stack-card-visual stack-qr-box">
            <img src="/api/public/qr.svg?text=https%3A%2F%2Fllinktr.com&dark=%2307090C&light=%23D6FF00" alt="llinktr QR Önizleme" width="132" height="132">
            <div><strong>llinktr.com/@seninmarkan</strong><span style="display:block; font-size:0.82rem; color:var(--text-muted); margin-top:4px;">Kartvizit, masa menüsü ve vitrinler için sınırsız SVG indirme.</span></div>
          </div>
        </article>
        <article class="stack-card" style="--stack-idx:2;">
          <div class="stack-card-copy">
            <span class="badge badge-lime">03 · ÖZEL TEMA, FONT &amp; %100 ÜCRETSİZ</span>
            <h3>Sınır Yok, Pro Kilidi Yok, Kredi Kartı Yok.</h3>
            <p>Başka platformlarda ücretli olan Özel CSS alanı, yazı tipi eşleşmeleri, arka plan fotoğrafı yükleme, kendi renk paletin ve WCAG kontrast düzeltici llinktr.com’da herkese sonsuza dek açık.</p>
            <div class="stack-tags"><span>✓ 6 Tipografi Çifti</span><span>✓ Canlı 7 Günlük Analitik</span><span>✓ %100 Ücretsiz Özel CSS</span></div>
          </div>
          <div class="stack-card-visual stack-theme-bars">
            <div class="stack-swatch" style="background:linear-gradient(135deg,#07090C,#14201A); border-color:rgba(214,255,0,0.45);"><span>llinktr İmza</span><i style="background:#D6FF00;"></i></div>
            <div class="stack-swatch" style="background:linear-gradient(135deg,#07111F,#0D1B30); border-color:rgba(56,189,248,0.45);"><span>Gece Lacivert</span><i style="background:#38BDF8;"></i></div>
            <div class="stack-swatch" style="background:linear-gradient(135deg,#21160F,#362317); border-color:rgba(245,193,108,0.45);"><span>Kahve Premium</span><i style="background:#F5C16C;"></i></div>
          </div>
        </article>
      </div>
    </div>
  </section>

  <section class="section section-alt">
    <div class="container">
      <div class="section-head" data-elastic><h2>3 Adımda Yayına Al</h2><p>Kredi kartı yok, gizli pro planı yok. Dakikalar içinde kendi adresini yayınla.</p></div>
      <div class="steps-grid">
        <article class="step-card elastic-card"><span class="step-num">1</span><h3>Kullanıcı Adını Seç</h3><p><code>llinktr.com/@markan</code> adresini ücretsiz kap ve Sayfalarım Hub paneline saniyeler içinde gir.</p></article>
        <article class="step-card elastic-card"><span class="step-num">2</span><h3>Bloklarını ve Logolarını Diz</h3><p>Sosyal medya yuvarlak ikonlarını, Trendyol/Shopier mağaza kartlarını, galeri, video ve harita bloklarını düzenle.</p></article>
        <article class="step-card elastic-card"><span class="step-num">3</span><h3>Tema Seç, Kısalt &amp; QR Paylaş</h3><p>Görünüm Stüdyosunda WCAG kontrastını kontrol et, kısa linklerini ve tek tıkla vektörel QR kodunu paylaş.</p></article>
      </div>
    </div>
  </section>

  <section id="ozellikler" class="section">
    <div class="container">
      <div class="section-head" data-elastic><h2>İki Aşamalı Güçlü Stüdyo, Sıfır Ücret Duvarı</h2><p>Sayfalarım Hub’ından performansını izle; Görünüm &amp; Blok Stüdyosunda her detayı özgürce tasarla.</p></div>
      <div class="feature-grid">
        <article class="feature-card elastic-card"><div class="feature-icon">10×</div><h3>Sayfalarım Hub &amp; 10 Sayfa Hakkı</h3><p>Önce tüm sayfalarını, tıklamalarını ve CTR oranlarını gördüğün Hub paneline in; tek tıkla Düzenle diyerek stüdyoya geç.</p></article>
        <article class="feature-card elastic-card"><div class="feature-icon" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div><h3>2 Bölümlü Blok Kütüphanesi (50 Blok)</h3><p>Arama çubuğu, gerçek marka logoları, görsel galerisi ve Türkiye e-ticaret ızgarasıyla kilitlenmemiş bloklar ekle.</p></article>
        <article class="feature-card elastic-card"><div class="feature-icon">◈</div><h3>Drill-Down Görünüm &amp; WCAG Kontrol</h3><p>Yazı tipi eşleşmeleri, özel renk seçimi, kontrast düzeltici, arka plan efektleri ve %100 ücretsiz Özel CSS alanı.</p></article>
        <article class="feature-card elastic-card"><div class="feature-icon">⊞</div><h3>Hibrit Bento Grid &amp; Yuvarlak İkonlar</h3><p>Üst veya alt bölümde ve sayfa içinde boyutu ayarlanabilir dairesel sosyal ağ çubuğu, altında ise Bento Grid kartları sun.</p></article>
        <article class="feature-card elastic-card"><div class="feature-icon">↗</div><h3>Ücretsiz Link Kısaltıcı &amp; QR Modal</h3><p>Özel kısa linkler üret; profil sayfanda tek bir Paylaş butonuyla QR indirme + sosyal paylaşımı birleştir.</p></article>
        <article class="feature-card elastic-card"><div class="feature-icon" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg></div><h3>24+ Türkiye E-Ticaret Logosu Hazır</h3><p>Trendyol, Shopier, Hepsiburada, Amazon, Sahibinden, Yemeksepeti, Biletix, Dolap, Gardrops, Passo ve daha fazlası.</p></article>
      </div>
    </div>
  </section>

  <section id="temalar" class="section section-alt">
    <div class="container">
      <div class="section-head" data-elastic><h2>Hazır Temalar — Tıkla ve Yukarıdaki Telefonda Dene</h2><p>Herhangi bir temaya tıkla, canlı telefon önizlemesi anında dönüşsün.</p></div>
      <div class="theme-gallery">
        ${themes
          .slice(0, 8)
          .map(
            (t) => `<button type="button" class="theme-tile elastic-card" data-pick-theme="${esc(t.id)}">
              <div class="theme-preview-swatch" style="background: ${esc(t.bg_css)}; background-size: ${esc(t.bg_size)};">
                <span class="theme-accent-dot" style="background: ${esc(t.accent_color)};"></span>
              </div>
              <h3>${esc(t.name)}</h3>
              <p>${esc(t.description)}</p>
            </button>`
          )
          .join("")}
      </div>
    </div>
  </section>

  <section id="senaryolar" class="section">
    <div class="container">
      <div class="section-head" data-elastic><h2>Her Sektöre Hazır Akıllı Vitrinler</h2><p>E-ticaret mağazasından çok şubeli işletmelere kadar her ihtiyacın için modüler bloklar.</p></div>
      <div id="sektor-vitrin" class="sector-spotlight-wrap elastic-card">
        <div class="sector-tabs" role="tablist" aria-label="Sektör Vitrini Seçimi">
          <button type="button" class="sector-tab-btn active" data-sector-tab="butik">E-Ticaret &amp; Butik</button>
          <button type="button" class="sector-tab-btn" data-sector-tab="cafe">Kafe &amp; QR Menü</button>
          <button type="button" class="sector-tab-btn" data-sector-tab="creator">İçerik Üreticisi &amp; Tech</button>
          <button type="button" class="sector-tab-btn" data-sector-tab="restaurant">Restoran &amp; Rezervasyon</button>
        </div>
        <div class="sector-spotlight-grid">
          <div class="sector-spotlight-media">
            <img id="sec-spot-img" src="/static/assets/images/showcase-butik.jpg" alt="Selin Butik & Tasarım Vitrini">
            <div class="sector-media-badge">
              <img id="sec-spot-avatar" src="/static/assets/images/logo-selin-butik.jpg" alt="Selin Butik">
              <div><strong id="sec-spot-handle">@selin</strong><span id="sec-spot-theme">Tema: Cyber Lime · Bento Grid</span></div>
            </div>
          </div>
          <div class="sector-spotlight-body">
            <span id="sec-spot-badge" class="badge badge-lime">E-Ticaret &amp; Mağaza Vitrini</span>
            <h3 id="sec-spot-title">Selin Butik &amp; Tasarım Vitrini</h3>
            <p id="sec-spot-desc">Shopier, Instagram ve Lookbook bağlantılarını gerçek mağaza fotoğrafınla tek vitrinde birleştir; Nişantaşı showroom konumun ve WhatsApp siparişin tek dokunuş uzağında olsun.</p>
            <ul id="sec-spot-bullets" class="sector-bullet-list">
              <li>✓ Trendyol / Shopier gerçek logolu mağaza blokları</li>
              <li>✓ Tam genişlik görsel vitrin kartı &amp; yeni sezon butonu</li>
              <li>✓ İnteraktif şube haritası &amp; WhatsApp hızlı iletişim</li>
            </ul>
            <div class="sector-spotlight-actions">
              <a id="sec-spot-live" class="btn btn-primary btn-sm" href="/@selin" target="_blank" rel="noopener">Canlı Sayfayı Gör →</a>
              <a id="sec-spot-clone" class="btn btn-outline btn-sm" href="/kayit?slug=butik-vitrin">Bu Şablonla Kur</a>
            </div>
          </div>
        </div>
      </div>

      <div class="sector-grid" data-stagger-group>
        <article class="sector-card stagger-row" style="--stagger-idx:0;">
          <div class="sector-head">
            <span class="feature-icon" aria-hidden="true">
              <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
            </span>
            <span class="badge badge-lime">E-Ticaret &amp; Butik</span>
          </div>
          <h3>Mağaza &amp; Pazaryeri Vitrini</h3>
          <p>Trendyol, Shopier, Hepsiburada ve Dolap bağlantalarını gerçek marka logoları ve özel ürün bannerlarıyla sun.</p>
          <a class="btn btn-outline btn-sm" href="/kayit">Mağaza Vitrini Kur →</a>
        </article>
        <article class="sector-card stagger-row" style="--stagger-idx:1;">
          <div class="sector-head">
            <span class="feature-icon" aria-hidden="true">
              <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            </span>
            <span class="badge badge-lime">Çok Şubeli İşletme</span>
          </div>
          <h3>Renkli Pinli Şube Haritası</h3>
          <p>Tüm şubelerini tek interaktif haritada özel pin renkleriyle göster; müşterin tek dokunuşla yol tarifi alsın.</p>
          <a class="btn btn-outline btn-sm" href="/kayit">Harita Bloğu Ekle →</a>
        </article>
        <article class="sector-card stagger-row" style="--stagger-idx:2;">
          <div class="sector-head">
            <span class="feature-icon" aria-hidden="true">
              <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
            </span>
            <span class="badge badge-lime">Kafe &amp; Portfolyo</span>
          </div>
          <h3>QR Menü &amp; 4’lü Galeri</h3>
          <p>Kaydırmalı veya 2×2 galeri bloklarıyla ürünlerini sergile, özel renkli SVG QR kodunu masalara indir.</p>
          <a class="btn btn-outline btn-sm" href="/qr">QR Stüdyoyu Aç →</a>
        </article>
        <article class="sector-card stagger-row" style="--stagger-idx:3;">
          <div class="sector-head">
            <span class="feature-icon" aria-hidden="true">
              <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </span>
            <span class="badge badge-lime">Üretici &amp; Ajans</span>
          </div>
          <h3>Video, Müzik &amp; Canlı Analitik</h3>
          <p>YouTube videolarını doğrudan sayfa içinde oynat, gerçek zamanlı tıklama ve şehir bazlı trafiği izle.</p>
          <a class="btn btn-outline btn-sm" href="/kayit">Ücretsiz Başla →</a>
        </article>
      </div>
    </div>
  </section>

  ${featuredSection}

  <section class="section ${featuredPages.length ? "" : "section-alt"}">
    <div class="container">
      <div class="section-head" data-elastic><h2>Hızlı Karşılaştırma</h2><p>Diğer araçlarda ücretli olan özellikler llinktr.com’da varsayılan olarak açık.</p></div>
      <div class="compare-wrap">
        <table class="compare-table" data-stagger-group>
          <thead><tr><th>Özellik</th><th>llinktr.com (%100 Ücretsiz)</th><th>Klasik Bio-Link Araçları</th></tr></thead>
          <tbody>
            <tr class="stagger-row" style="--stagger-idx:0;"><td>Aynı hesapta 10 sayfa + sayfa başına 50 blok</td><td class="yes-text">✓ Tamamen Ücretsiz</td><td>Genelde 1 sayfa sınırı</td></tr>
            <tr class="stagger-row" style="--stagger-idx:1;"><td>Özel CSS, Yazı Tipi Eşleşmeleri &amp; Renk Kontrast Düzeltici</td><td class="yes-text">✓ Tamamen Açık</td><td>Pro abonelik gerektirir</td></tr>
            <tr class="stagger-row" style="--stagger-idx:2;"><td>Trendyol / Shopier / WhatsApp / Video / Harita / Galeri Blokları</td><td class="yes-text">✓ Akıllı URL Algılama ile Hazır</td><td>Kısıtlı veya eklenti ücretli</td></tr>
            <tr class="stagger-row" style="--stagger-idx:3;"><td>Akıllı Link Kısaltıcı + Özel Renkli SVG QR &amp; Tek Modal Paylaşım</td><td class="yes-text">✓ Dahil &amp; Filigransız</td><td>Ayrı araç / ücretli plan</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="section-head" data-elastic><h2>Sıkça Sorulan Sorular</h2><p>llinktr hesabı, sayfa limitleri ve özel temalar hakkında merak edilenler.</p></div>
      <div class="faq-list" data-stagger-group>
        <details class="faq-item stagger-row" style="--stagger-idx:0;" open><summary>llinktr.com tamamen ücretsiz mi?</summary><p>Evet. 10 bio-link sayfası, sayfa başına 50 blok, ${stats.themes_count}+ tema, özel tema oluşturucu, Özel CSS, Link Kısaltıcı ve QR Stüdyo %100 ücretsizdir.</p></details>
        <details class="faq-item stagger-row" style="--stagger-idx:1;"><summary>Ziyaretçiler sayfamdaki tıklama veya görüntülenme sayılarını görür mü?</summary><p>Hayır. Ziyaretçi sayfanız temiz ve reklamsız sunulur; tıklama, CTR ve görüntülenme analizleri yalnızca kendi Panel ve Stüdyonuzda size özel gösterilir.</p></details>
        <details class="faq-item stagger-row" style="--stagger-idx:2;"><summary>Özel CSS ve font eşleşmeleri için kredi kartı veya Pro plan gerekiyor mu?</summary><p>Hayır. Görünüm Stüdyosundaki tüm yazı tipleri, renk uyumları, arka plan efektleri ve Özel CSS alanı hiçbir kısıtlama olmadan herkese açıktır.</p></details>
      </div>
    </div>
  </section>
</main>
${renderFooter()}
<script id="landing-themes-data" type="application/json">${safeJson(themes)}</script>`;

  return renderBase({
    title: "llinktr — %100 Ücretsiz Linktree & Bento Bio-Link Platformu",
    canonicalUrl: `${baseUrl}/`,
    baseUrl,
    bodyClass: "landing-cinema-page",
    headExtra: `<link rel="stylesheet" href="/static/css/landing.css?v=12">`,
    body,
    scripts: `<script src="/static/vendor/gsap/gsap.min.js?v=1" defer></script>
<script src="/static/vendor/gsap/ScrollTrigger.min.js?v=1" defer></script>
<script src="/static/js/bio-effects.js?v=4" defer></script>
<script src="/static/js/landing.js?v=13" defer></script>`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "llinktr.com",
      url: baseUrl,
      applicationCategory: "SocialNetworkingApplication",
      operatingSystem: "Web",
      offers: { "@type": "Offer", price: "0", priceCurrency: "TRY" },
      description: "llinktr.com ile %100 ücretsiz, filigransız bio-link sayfaları, Bento Grid vitrinler, link kısaltıcı ve QR stüdyosu.",
    },
  });
}

export function renderAuthPage({ mode = "login", prefillSlug = "", baseUrl }) {
  const isReg = mode === "register";
  const formHtml = isReg
    ? `<form id="register-form">
        <div class="field"><label for="reg-fullname">Ad Soyad / Marka</label><input id="reg-fullname" class="input" type="text" required minlength="2" maxlength="80" placeholder="Örn. Selin Kaya"></div>
        <div class="field"><label for="reg-username">Kullanıcı Adı</label><input id="reg-username" class="input" type="text" required minlength="3" maxlength="28" value="${esc(prefillSlug)}" placeholder="kucuk_harf"></div>
        <div class="field"><label for="reg-slug">İlk Bio-Link Adresin (/@adres)</label><input id="reg-slug" class="input" type="text" required minlength="3" maxlength="40" value="${esc(prefillSlug)}" placeholder="orn-markam"></div>
        <div class="field"><label for="reg-email">E-posta</label><input id="reg-email" class="input" type="email" required maxlength="120" placeholder="ad@ornek.com"></div>
        <div class="field"><label for="reg-password">Parola (en az 8 karakter)</label><input id="reg-password" class="input" type="password" required minlength="8" maxlength="128" placeholder="••••••••"></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">Ücretsiz Hesabı Oluştur</button>
      </form>
      <p class="auth-subtitle" style="margin-top:16px; margin-bottom:0; text-align:center;">Zaten hesabın var mı? <a href="/giris" style="color:var(--lime); font-weight:700;">Giriş Yap</a></p>`
    : `<form id="login-form">
        <div class="field"><label for="login-identifier">E-posta veya Kullanıcı Adı</label><input id="login-identifier" class="input" type="text" required placeholder="ornek@gmail.com"></div>
        <div class="field"><label for="login-password">Parola</label><input id="login-password" class="input" type="password" required placeholder="••••••••"></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">Panele Giriş Yap</button>
      </form>
      <p class="auth-subtitle" style="margin-top:16px; margin-bottom:0; text-align:center;">Hesabın yok mu? <a href="/kayit" style="color:var(--lime); font-weight:700;">Ücretsiz Kayıt Ol</a></p>`;

  const body = `${renderNavbar(null)}
<main class="auth-shell">
  <section class="auth-card">
    <h1>${isReg ? "Ücretsiz Hesap Oluştur" : "Tekrar Hoş Geldin"}</h1>
    <p class="auth-subtitle">${isReg ? "llinktr.com’da 10 sayfa, 50’şer blok ve tüm temalar anında açık." : "llinktr Sayfalarım Hub paneline giriş yap."}</p>
    <div id="auth-alert" class="alert alert-error hidden"></div>
    ${formHtml}
  </section>
</main>`;

  return renderBase({
    title: `${isReg ? "Ücretsiz Kayıt Ol" : "Üye Girişi"} — llinktr`,
    baseUrl,
    seoRobots: "noindex, nofollow",
    body,
    scripts: `<script src="/static/js/auth.js" defer></script>`,
  });
}

export function renderDashboardPage({ currentUser, csrfToken, maxPages = 10, maxBlocks = 50, baseUrl }) {
  const body = `<header class="topbar">
  <div class="container topbar-inner">
    <a class="brand" href="/"><img class="brand-logo" src="/static/assets/brand/logo.png" alt="llinktr.com"><span id="hub-limit-badge" class="badge badge-lime">0 / ${maxPages} Sayfa</span></a>
    <nav class="nav-links" aria-label="Panel Menü">
      <a href="/panel" style="color:var(--lime);">Sayfalarım</a>
      <a href="/kisaltici">Link Kısaltıcı</a>
      <a href="/qr">QR Stüdyo</a>
      ${currentUser.role === "admin" ? `<a href="/admin31">Admin31</a>` : ""}
    </nav>
    <div class="nav-actions">
      <button type="button" id="btn-account-modal" class="btn btn-outline btn-sm">Hesabım (@${esc(currentUser.username)})</button>
      <button type="button" id="btn-logout" class="btn btn-ghost btn-sm">Çıkış</button>
    </div>
  </div>
</header>
<main class="hub-shell">
  <section class="hub-hero">
    <div>
      <span class="badge badge-lime">Sayfalarım Hub · %100 Ücretsiz</span>
      <h1>Hoş geldin, ${esc(currentUser.full_name)}</h1>
      <p style="margin:0; color:var(--text-muted); font-size:0.92rem;">Tüm bio-link sayfalarını tek merkezden yönet, performansını analiz et veya yeni bir vitrin aç.</p>
    </div>
    <div style="display:flex; gap:10px; flex-wrap:wrap;"><button type="button" id="btn-open-create" class="btn btn-primary">+ Yeni Bio Sayfası</button></div>
  </section>
  <section class="hub-kpi-grid" aria-label="Özet Metrikler">
    <div class="hub-kpi"><div><div class="hub-kpi-label">Toplam Görüntülenme</div><div id="kpi-views" class="hub-kpi-val">0</div></div><div class="hub-mini-bars"><span style="height:35%"></span><span style="height:48%"></span><span style="height:60%"></span><span style="height:75%"></span><span style="height:95%"></span></div></div>
    <div class="hub-kpi"><div><div class="hub-kpi-label">Toplam Tıklama</div><div id="kpi-clicks" class="hub-kpi-val">0</div></div><div class="hub-mini-bars"><span style="height:28%"></span><span style="height:42%"></span><span style="height:58%"></span><span style="height:82%"></span><span style="height:90%"></span></div></div>
    <div class="hub-kpi"><div><div class="hub-kpi-label">En İyi Sayfa</div><div id="kpi-best" class="hub-kpi-val">-</div></div><div id="kpi-best-sub" style="font-size:0.78rem; color:var(--lime); font-weight:700;">-</div></div>
    <div class="hub-kpi"><div><div class="hub-kpi-label">Aktif Sayfalar</div><div id="kpi-active" class="hub-kpi-val">0 / ${maxPages}</div></div><div style="font-size:0.78rem; color:var(--text-muted);">Her sayfada max ${maxBlocks} blok</div></div>
    <div class="hub-kpi"><div><div class="hub-kpi-label">Ortalama CTR</div><div id="kpi-ctr" class="hub-kpi-val">0%</div></div><div style="font-size:0.78rem; color:var(--text-muted);">Tıklama / Görüntülenme</div></div>
  </section>
  <section class="hub-tools-grid">
    <a class="hub-tool-card" href="/kisaltici"><div><div style="font-weight:800; font-size:1rem;">Akıllı Link Kısaltıcı</div><div style="font-size:0.84rem; color:var(--text-muted); margin-top:3px;">Uzun URL’lerini kısalt ve tıklamaları takip et. <span id="hub-short-count" style="color:var(--lime); font-weight:700;"></span></div></div><span class="btn btn-outline btn-sm">Aç →</span></a>
    <a class="hub-tool-card" href="/qr"><div><div style="font-weight:800; font-size:1rem;">QR Kod Stüdyo</div><div style="font-size:0.84rem; color:var(--text-muted); margin-top:3px;">Özel renkli, yüksek çözünürlüklü vektörel SVG QR üret ve indir.</div></div><span class="btn btn-outline btn-sm">Aç →</span></a>
  </section>
  <section>
    <div class="hub-toolbar">
      <h2 style="margin:0; font-size:1.2rem;">Bio Sayfalarım</h2>
      <div class="hub-filters">
        <input id="hub-search" class="input" type="search" placeholder="Sayfa veya slug ara..." style="width:210px;">
        <select id="hub-status" class="select" style="width:auto;"><option value="all">Tüm Durumlar</option><option value="published">Yayında</option><option value="draft">Taslak</option></select>
        <select id="hub-sort" class="select" style="width:auto;"><option value="updated">Son Güncellenen</option><option value="views">En Çok Görüntülenen</option><option value="clicks">En Çok Tıklanan</option><option value="title">Ada Göre</option></select>
      </div>
    </div>
    <div id="hub-pages-grid" class="hub-pages-grid"></div>
  </section>
</main>
<div id="create-page-modal" class="modal-backdrop hidden"><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="cp-title-head"><div class="modal-header"><h3 id="cp-title-head">Yeni Bio-Link Sayfası Oluştur</h3><button type="button" id="cp-close" class="btn btn-ghost btn-sm">Kapat</button></div><form id="create-page-form"><div class="field"><label for="cp-slug">Kısa Adres (llinktr.com/@adres)</label><input id="cp-slug" class="input" type="text" required minlength="3" maxlength="40" placeholder="orn-marka-magaza"></div><div class="field"><label for="cp-title">Sayfa Başlığı</label><input id="cp-title" class="input" type="text" required minlength="2" maxlength="80" placeholder="Örn. Stüdyo Vitrini"></div><div class="field"><label for="cp-bio">Kısa Açıklama</label><textarea id="cp-bio" class="textarea" maxlength="280" placeholder="Takipçilerini karşılayan kısa bio..."></textarea></div><div class="field"><label for="cp-layout">Düzen Modu</label><select id="cp-layout" class="select"><option value="bento">Bento Grid (2 Sütun Modüler)</option><option value="list">Klasik Liste (Tek Sütun)</option></select></div><div style="display:flex; justify-content:flex-end; gap:8px;"><button type="button" id="cp-cancel" class="btn btn-outline">Vazgeç</button><button type="submit" id="cp-submit" class="btn btn-primary">Oluştur &amp; Düzenle</button></div></form></div></div>
<div id="analytics-modal" class="modal-backdrop hidden"><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="an-title"><div class="modal-header"><h3 id="an-title">Sayfa Analizi</h3><button type="button" id="an-close" class="btn btn-ghost btn-sm">Kapat</button></div><div id="an-body"></div></div></div>
<div id="account-modal" class="modal-backdrop hidden"><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="acc-title"><div class="modal-header"><h3 id="acc-title">Hesap Ayarları</h3><button type="button" id="acc-close" class="btn btn-ghost btn-sm">Kapat</button></div><form id="account-form"><div class="field"><label for="acc-fullname">Ad Soyad / Marka</label><input id="acc-fullname" class="input" type="text" required minlength="2" maxlength="80" value="${esc(currentUser.full_name)}"></div><div class="field"><label for="acc-email">E-posta / Gmail Adresi</label><input id="acc-email" class="input" type="email" required maxlength="140" value="${esc(currentUser.email)}" data-initial-email="${esc(currentUser.email)}" placeholder="ornek@gmail.com"></div><div class="field"><label for="acc-cur-pw">Mevcut Parola (E-posta veya parola değişecekse)</label><input id="acc-cur-pw" class="input" type="password" placeholder="••••••••"></div><div class="field"><label for="acc-new-pw">Yeni Parola (İsteğe bağlı)</label><input id="acc-new-pw" class="input" type="password" minlength="8" placeholder="En az 8 karakter"></div><button type="submit" class="btn btn-primary" style="width:100%;">Değişiklikleri Kaydet</button></form></div></div>
<script id="hub-bootstrap" type="application/json">${safeJson({ csrf_token: csrfToken, max_pages: maxPages, max_blocks: maxBlocks })}</script>`;

  return renderBase({
    title: "Sayfalarım Hub — llinktr",
    baseUrl,
    seoRobots: "noindex, nofollow",
    headExtra: `<link rel="stylesheet" href="/static/css/dashboard.css?v=6">`,
    body,
    scripts: `<script src="/static/js/dashboard-hub.js?v=4" defer></script>`,
  });
}

export function renderBuilderPage({
  page,
  csrfToken,
  maxBlocks = 50,
  themes,
  themeCategories,
  socialPlatforms,
  commercePresets,
  blockTypes,
  fontPairings,
  colorHarmonies,
  baseUrl,
}) {
  const sbOptions = Object.entries(socialPlatforms)
    .map(
      ([pkey, pmeta]) =>
        `<button type="button" class="sb-picker-opt ${pkey === "instagram" ? "active" : ""}" data-sb-opt="${esc(pkey)}" data-sb-label="${esc(pmeta.label)}" data-sb-logo="${esc(pmeta.logo)}"><img class="sb-picker-logo" src="${esc(pmeta.logo)}" alt="${esc(pmeta.label)}"><span>${esc(pmeta.label)}</span></button>`
    )
    .join("");

  const catPills = themeCategories
    .map(
      (c) =>
        `<button type="button" class="pill-toggle ${c.id === "all" ? "active" : ""}" data-theme-cat="${esc(c.id)}">${esc(c.label)}</button>`
    )
    .join("");

  const effectButtons = [
    ["static", "Statik (Sade)", "Ek hareket veya parıltı olmadan maksimum odak"],
    ["glow", "Hareketli Işık Küreleri (Aurora)", "Arka planda vurgu renginizde yavaşça yüzen iki neon ışık halesi oluşturur"],
    ["float", "Yüzen Parıltılar &amp; Nabız", "Profil fotoğrafına yumuşak süzülme, arka plana ise ince yıldız ışıltıları ekler"],
    ["reveal", "Dalga Girişi &amp; Parlak Hover", "Bloklar açılışta sırayla yükselir ve kartların üzerinden ışık şeridi geçer"],
    ["rain", "Neon Yağmur &amp; Dokunuş Sıçraması", "Renkli yağmur damlaları yağar, dokunulan noktada halkalar oluşur"],
    ["touch_ripple", "Gökkuşağı Dalga Halkaları", "İmlecin gezdiği ve tıklandığı her noktadan renkli su halkaları yayılır"],
    ["touch_sparks", "Renkli Kıvılcım İzi", "Dokunuş ve fare hareketiyle parlayan çok renkli yıldız kıvılcımları saçılır"],
    ["aurora_mesh", "Aurora Renk Cümbüşü", "Canlı neon renk bulutları imleci takip ederek yavaşça dans eder"],
    ["starfield", "Kozmik Yıldız Yağmuru", "Derinlikli parıldayan yıldızlar imleç yönüne göre paralaks hareket eder"],
    ["matrix_rain", "Dijital Kod Akışı", "Elektrik lime ve camgöbeği karakterlerden oluşan siber yağmur"],
    ["floating_orbs", "Etkileşimli Bokeh Küreleri", "Yüzen renkli ışık küreleri parmağınız/imleciniz yaklaştıkça kenara çekilir"],
    ["cyber_net", "Siber Takımyıldız Ağı", "Düğümler arasında ince ışık bağları kurulur ve imlece bağlanır"],
    ["confetti_flow", "Kutlama Konfeti Şöleni", "Çok renkli hafif konfetiler sayfanızda süzülür"],
    ["snow_crystal", "Kış Kar Kristalleri", "İnce kar taneleri sayfa boyunca zarifçe süzülür"],
  ]
    .map(
      ([k, t, d]) =>
        `<button type="button" class="option-select-card" data-effect-opt="${k}"><strong>${t}</strong><div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">${d}</div></button>`
    )
    .join("");

  const body = `<header class="builder-topbar">
  <div class="builder-topbar-inner">
    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
      <a id="btn-builder-back" class="btn btn-outline btn-sm" href="/panel">← Sayfalarım</a>
      <img src="/static/assets/brand/logo.png" alt="llinktr" style="height:24px; flex-shrink:0;">
      <span id="builder-slug-badge" class="badge badge-lime">/@${esc(page.slug)}</span>
      <button type="button" id="builder-copy-link" class="btn btn-outline btn-xs" title="Sayfa linkini kopyala" style="display:inline-flex;align-items:center;gap:5px;">
        <svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        <span>Kopyala</span>
      </button>
      <span id="builder-block-badge" class="badge badge-muted">0 / ${maxBlocks} Blok</span>
    </div>
    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
      <button type="button" id="btn-undo-delete" class="btn btn-outline btn-xs hidden" title="Silinen son öğeyi geri getir (Ctrl+Z)">↶ Geri Al (Ctrl+Z)</button>
      <a id="builder-live-link" class="btn btn-outline btn-sm" href="/@${esc(page.slug)}" target="_blank" rel="noopener">Canlı Gör ↗</a>
      <button type="button" id="btn-builder-save-all" class="btn btn-primary btn-sm" style="display:inline-flex;align-items:center;gap:6px;">
        <svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
        <span id="btn-save-all-text">Kaydet</span>
      </button>
    </div>
  </div>
</header>
<main class="builder-shell">
  <section style="min-width:0;">
    <div class="builder-tabs" role="tablist">
      <button type="button" class="builder-tab active" data-studio-tab="blocks">Bloklar &amp; Linkler</button>
      <button type="button" class="builder-tab" data-studio-tab="themes">Görünüm</button>
      <button type="button" class="builder-tab" data-studio-tab="settings">Profil &amp; Medya</button>
      <button type="button" class="builder-tab" data-studio-tab="analytics">Analitik &amp; QR</button>
    </div>
    <div id="studio-tab-blocks">
      <div class="studio-card social-bar-slim" id="social-bar-card">
        <div class="studio-card-head" style="margin-bottom:10px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;"><h2 style="font-size:0.94rem;">Üst / Alt Yuvarlak İkonlar</h2><span style="font-size:0.74rem; color:var(--text-muted);">Sayfa başında veya sonunda sade sıra</span></div>
          <button type="button" id="btn-jump-social-style" class="btn btn-outline btn-xs">Stil &amp; Konum</button>
        </div>
        <div id="social-bar-chips" class="social-chips-row"></div>
        <form id="social-bar-add-form" class="social-add-row">
          <div class="sb-picker-wrap">
            <input type="hidden" id="sb-platform" value="instagram">
            <button type="button" id="sb-picker-btn" class="sb-picker-btn" aria-haspopup="listbox" aria-expanded="false">
              <span class="sb-picker-selected"><img id="sb-picker-logo" class="sb-picker-logo" src="/static/assets/logos/instagram.png" alt="Instagram"><span id="sb-picker-label">Instagram</span></span>
              <span aria-hidden="true">▾</span>
            </button>
            <div id="sb-picker-menu" class="sb-picker-menu hidden" role="listbox">${sbOptions}</div>
          </div>
          <input id="sb-url" class="input" type="text" placeholder="https://instagram.com/kullaniciadin" required>
          <button type="submit" class="btn btn-primary btn-sm">+ İkon Ekle</button>
        </form>
      </div>
      <div class="studio-card">
        <div class="studio-card-head"><h2>Akıllı Hızlı Link Ekle</h2><button type="button" id="btn-open-library" class="btn btn-primary btn-sm">+ Blok Kütüphanesi</button></div>
        <form id="smart-add-form" class="smart-add-bar">
          <input id="smart-url-input" type="text" placeholder="Instagram, YouTube, Trendyol, Shopier veya herhangi bir URL yapıştır..." required>
          <button type="submit" id="smart-add-submit" class="btn btn-primary btn-sm" style="display:inline-flex;align-items:center;gap:5px;"><svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>Akıllı Ekle</span></button>
        </form>
        <div id="smart-detect-hint" class="smart-detect-hint">Örnek: https://instagram.com/hesabin, https://youtube.com/watch?v=..., https://trendyol.com/...</div>
      </div>
      <div class="studio-card">
        <div class="studio-card-head"><h2>Sayfa Blokları (Sürükle-Bırak veya ↑ / ↓ ile Sırala)</h2><span style="font-size:0.8rem; color:var(--text-muted);">Düzenlemek için bloğun üzerine tıklayın</span></div>
        <div id="builder-blocks-list" class="block-accordion-list"></div>
      </div>
    </div>

    <div id="studio-tab-themes" class="hidden">
      <div id="g-view-main" class="studio-card">
        <div class="studio-card-head"><h2>Görünüm</h2><div style="display:flex; gap:8px; align-items:center;"><span id="g-saved-pill" class="badge badge-lime">✓ Hazır</span><button type="button" id="btn-reset-style-overrides" class="btn btn-outline btn-sm">Şablona Sıfırla</button></div></div>
        <div class="gorunum-group-label">Tema &amp; Arka Plan</div>
        <div class="gorunum-group">
          <button type="button" class="gorunum-menu-row" data-g-open="tema"><span class="gorunum-row-left"><span id="g-theme-thumb" class="gorunum-row-icon" style="font-size:0.75rem;">Aa</span><span><strong id="g-theme-name" style="display:block; font-size:0.94rem;">Tema</strong><span style="font-size:0.76rem; color:var(--text-muted);">Hazır temalar, arka plan görseli ve özel tema oluşturma</span></span></span><span class="gorunum-row-right">Değiştir ›</span></button>
        </div>
        <div class="gorunum-group-label">Profil ve Tipografi</div>
        <div class="gorunum-group">
          <button type="button" class="gorunum-menu-row" data-g-open="ust"><span class="gorunum-row-left"><span class="gorunum-row-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span><strong style="font-size:0.94rem;">Üst Kısım</strong></span><span class="gorunum-row-right"><span id="g-val-header">Classic</span> ›</span></button>
          <button type="button" class="gorunum-menu-row" data-g-open="metin"><span class="gorunum-row-left"><span class="gorunum-row-icon">Aa</span><strong style="font-size:0.94rem;">Metin</strong></span><span class="gorunum-row-right"><span id="g-val-font">Modern Üretici</span> ›</span></button>
        </div>
        <div class="gorunum-group-label">Sosyal Medya ve Efektler</div>
        <div class="gorunum-group">
          <button type="button" class="gorunum-menu-row" data-g-open="sosyal"><span class="gorunum-row-left"><span class="gorunum-row-icon">@</span><strong style="font-size:0.94rem;">Sosyal Medya</strong></span><span class="gorunum-row-right"><span id="g-val-social">Üstte</span> ›</span></button>
          <button type="button" class="gorunum-menu-row" data-g-open="efekt"><span class="gorunum-row-left"><span class="gorunum-row-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg></span><strong style="font-size:0.94rem;">Efektler</strong></span><span class="gorunum-row-right"><span id="g-val-effect">Statik</span> ›</span></button>
        </div>
        <div class="gorunum-group-label">Bloklar ve Düğmeler</div>
        <div class="gorunum-group">
          <button type="button" class="gorunum-menu-row" data-g-open="butonlar"><span class="gorunum-row-left"><span class="gorunum-row-icon">▭</span><strong style="font-size:0.94rem;">Butonlar</strong></span><span class="gorunum-row-right"><span id="g-val-button">Varsayılan</span> ›</span></button>
          <button type="button" class="gorunum-menu-row" data-g-open="kartlar"><span class="gorunum-row-left"><span class="gorunum-row-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg></span><strong style="font-size:0.94rem;">Kartlar ve Bileşenler</strong></span><span class="gorunum-row-right"><span id="g-val-layout">Bento</span> ›</span></button>
        </div>
        <div class="gorunum-group-label">Renkler ve İşaretleme</div>
        <div class="gorunum-group">
          <button type="button" class="gorunum-menu-row" data-g-open="renkler"><span class="gorunum-row-left"><span class="gorunum-row-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg></span><strong style="font-size:0.94rem;">Renkler</strong></span><span class="gorunum-row-right"><span id="g-val-colors">Kendi Rengini Ayarla</span> ›</span></button>
          <button type="button" class="gorunum-menu-row" data-g-open="altbilgi"><span class="gorunum-row-left"><span class="gorunum-row-icon">⫶</span><strong style="font-size:0.94rem;">Alt Bilgi</strong></span><span class="gorunum-row-right"><span id="g-val-footer">Standart</span> ›</span></button>
          <button type="button" class="gorunum-menu-row" data-g-open="ozelcss"><span class="gorunum-row-left"><span class="gorunum-row-icon">&lt;/&gt;</span><strong style="font-size:0.94rem;">Özel CSS <span class="badge badge-lime" style="margin-left:6px;">Ücretsiz</span></strong></span><span class="gorunum-row-right">Düzenle ›</span></button>
        </div>
      </div>

      <div id="g-view-tema" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Tema &amp; Arka Plan</h2></div><div style="display:flex; gap:8px; flex-wrap:wrap;"><button type="button" id="btn-shuffle-theme" class="btn btn-outline btn-sm">⇄ Karıştır</button><button type="button" id="btn-open-theme-creator" class="btn btn-primary btn-sm">+ Özel Tema Ekle</button></div></div>
        <div id="theme-cat-pills" style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:14px;">${catPills}<button type="button" class="pill-toggle" data-theme-cat="bg_image">Arka Plan Görseli</button></div>
        <div id="builder-theme-grid" class="theme-studio-grid"></div>
        <div id="tema-bg-panel" class="tema-bg-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;"><strong style="font-size:0.92rem;">Sayfa Arka Plan Görseli (İsteğe Bağlı)</strong><span id="g-val-bg" class="badge badge-muted">Tema Zemini</span></div>
          <div class="img-thumb-row"><div class="img-thumb-box" id="g-bg-url-thumb-box"><img id="g-bg-url-thumb" class="hidden" alt="Arka plan önizleme"><span class="img-thumb-empty">Yok</span></div><input id="g-bg-url" class="input" type="text" style="flex:1;" placeholder="/static/assets/themes/arch-marble.jpg"><button type="button" class="btn btn-outline btn-sm" data-pick-gallery="g-bg-url">Galeri</button><label class="btn btn-outline btn-sm" style="cursor:pointer;">Yükle<input id="g-up-bg" type="file" accept="image/*" class="hidden"></label><button type="button" id="btn-clear-bg-url" class="btn-img-clear" title="Arka plan görselini kaldır" aria-label="Arka plan görselini kaldır">✕</button></div>
          <div class="img-dim-hint">Önerilen boyut: 1080×1920 px (9:16 Dikey) · Otomatik kalite korumalı sıkıştırma (20 MB’a kadar yükleyin)</div>
          <div style="margin-top:10px; display:flex; gap:8px;"><button type="button" id="btn-save-bg-url" class="btn btn-primary btn-sm">Arka Plan Görselini Uygula</button></div>
        </div>
      </div>

      <div id="g-view-ust" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Üst Kısım Düzeni</h2></div></div>
        <div class="font-pair-grid">
          <button type="button" class="option-select-card" data-header-opt="classic"><strong>Klasik</strong><div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">Ortalanmış büyük avatar ve temiz başlık</div></button>
          <button type="button" class="option-select-card" data-header-opt="banner"><strong>Geniş Kapak (Banner)</strong><div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">Kapak fotoğrafını öne çıkaran keskin vitrin başlığı</div></button>
          <button type="button" class="option-select-card" data-header-opt="fade_banner"><strong>Yumuşak Geçişli Kapak (Fade)</strong><div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">Kapak fotoğrafı alt kısımda tema renginizle kusursuzca eriyip bütünleşir</div></button>
          <button type="button" class="option-select-card" data-header-opt="minimal"><strong>Minimal</strong><div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">Kapaksız kompakt profil, linkler en üstte</div></button>
          <button type="button" class="option-select-card" data-header-opt="card"><strong>Kutu Kart Başlık</strong><div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">Cam yüzey içinde çerçeveli profil kutusu</div></button>
        </div>
      </div>

      <div id="g-view-metin" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Metin</h2></div><button type="button" class="btn btn-outline btn-sm" data-g-open="renkler">Metin renkleri →</button></div>
        <div id="font-preview-card" style="padding:16px; border-radius:14px; border:1px solid var(--border); background:#0b0f16; margin-bottom:16px;"><strong id="fp-title" style="display:block; font-size:1.2rem;">Sayfa Başlığı</strong><div id="fp-slug" style="font-size:0.84rem; color:var(--text-muted);">@slug</div><p id="fp-bio" style="margin:6px 0 0; font-size:0.9rem; color:#cbd5e1;">Seçtiğiniz font eşleşmesi profil başlığına ve sayfadaki tüm blok kartlarına anında uygulanır.</p></div>
        <h3 style="margin:0 0 10px; font-size:0.92rem; color:var(--text-muted);">Önerilen Font Eşleşmeleri</h3>
        <div id="font-pair-grid" class="font-pair-grid"></div>
      </div>

      <div id="g-view-sosyal" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Sosyal Medya İkon Çubuğu</h2></div><button type="button" id="btn-edit-social-items" class="btn btn-primary btn-sm">İkonları Düzenle</button></div>
        <div class="inline-grid-3">
          <div class="field"><label for="g-social-pos">Konum</label><select id="g-social-pos" class="select"><option value="top">Biyografinin Altında (Üstte)</option><option value="bottom">Blokların Altında (Altta)</option></select></div>
          <div class="field"><label for="g-social-style">Yuvarlak İkon Stili</label><select id="g-social-style" class="select"><option value="glass">Buzlu Cam (Glass)</option><option value="solid">Net Dolgulu (Solid)</option><option value="outline">Vurgu Çerçeveli</option><option value="brand">Klasik Beyaz Rozet</option></select></div>
          <div class="field"><label for="g-social-size">Yuvarlak İkon Boyutu</label><select id="g-social-size" class="select"><option value="sm">Küçük (32px)</option><option value="md">Orta (38px)</option><option value="lg">Büyük (46px)</option></select></div>
        </div>
      </div>

      <div id="g-view-efekt" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Sayfa Efektleri</h2></div></div>
        <p style="margin:0 0 14px; font-size:0.84rem; color:var(--text-muted);">Seçtiğiniz efekt hem sağdaki canlı telefon önizlemesinde hem de gerçek profil sayfanızda arka plan ve kartlara uygulanır.</p>
        <div class="font-pair-grid">${effectButtons}</div>
      </div>

      <div id="g-view-butonlar" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Butonlar</h2></div></div>
        <div class="inline-grid-2">
          <div class="field"><label for="ov-button-style">Buton Stili</label><select id="ov-button-style" class="select"><option value="">Tema Varsayılanı</option><option value="solid">Dolu (Solid)</option><option value="glass">Buzlu Cam (Glass)</option><option value="outline">Çerçeveli (Outline)</option><option value="neon">Neon Parıltı</option><option value="brutal">Retro Brutal</option></select></div>
          <div class="field"><label for="ov-radius">Köşe Yuvarlaklığı</label><select id="ov-radius" class="select"><option value="rounded">Yumuşak (18px)</option><option value="pill">Tam Yuvarlak (Pill)</option><option value="sharp">Keskin (8px)</option></select></div>
        </div>
        <button type="button" id="btn-save-buttons" class="btn btn-primary btn-sm">Buton Ayarlarını Kaydet</button>
      </div>

      <div id="g-view-kartlar" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Kartlar ve Bileşenler</h2></div></div>
        <div class="field"><label>Sayfa Izgara Düzeni</label><div style="display:flex; gap:8px; flex-wrap:wrap;"><button type="button" class="btn btn-sm btn-outline" data-layout-opt="bento">⊞ Bento Grid (2 Kolon)</button><button type="button" class="btn btn-sm btn-outline" data-layout-opt="list">☰ Klasik Liste</button></div></div>
      </div>

      <div id="g-view-renkler" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Renkler</h2></div><button type="button" id="btn-toggle-custom-colors" class="btn btn-primary btn-sm">Kendi Rengini Ayarla</button></div>
        <div id="contrast-banner" class="contrast-banner good"><div><strong id="contrast-title" style="display:block; font-size:0.9rem;">Kontrast Kontrolü</strong><span id="contrast-desc" style="font-size:0.78rem; color:var(--text-muted);">Okunabilirlik oranı hesaplanıyor...</span></div><button type="button" id="btn-fix-contrast" class="btn btn-primary btn-sm">Kontrastı Düzelt</button></div>
        <div id="custom-colors-panel" class="tema-bg-panel" style="margin-top:0; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;"><strong style="font-size:0.92rem;">Kendi Site Renklerini Ayarla</strong><button type="button" id="btn-reset-custom-colors" class="btn btn-ghost btn-sm">Tema Renklerine Sıfırla</button></div>
          <div class="inline-grid-2">
            <div class="field"><label for="ov-bg-color">Sayfa Arka Plan Rengi</label><input id="ov-bg-color" class="input" type="color" value="#07090C" style="height:42px; padding:4px;"></div>
            <div class="field"><label for="ov-card-color">Kart Yüzey Rengi</label><input id="ov-card-color" class="input" type="color" value="#10141C" style="height:42px; padding:4px;"></div>
            <div class="field"><label for="ov-text-color">Metin &amp; Başlık Rengi</label><input id="ov-text-color" class="input" type="color" value="#F8FAFC" style="height:42px; padding:4px;"></div>
            <div class="field"><label for="ov-accent">Marka Vurgu Rengi</label><input id="ov-accent" class="input" type="color" value="#D6FF00" style="height:42px; padding:4px;"></div>
          </div>
          <button type="button" id="btn-apply-style-overrides" class="btn btn-primary btn-sm">Özel Renkleri Uygula</button>
        </div>
        <h3 style="margin:0 0 10px; font-size:0.92rem; color:var(--text-muted);">Hazır Renk Uyumları</h3>
        <div id="color-harmony-grid" class="harmony-grid"></div>
      </div>

      <div id="g-view-altbilgi" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Alt Bilgi (Footer)</h2></div></div>
        <div class="font-pair-grid">
          <button type="button" class="option-select-card" data-footer-opt="standard"><strong>Standart Rozet</strong><div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">"llinktr.com ile oluşturuldu" imza bağlantısı</div></button>
          <button type="button" class="option-select-card" data-footer-opt="minimal"><strong>Minimal</strong><div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">Yalnızca sade "llinktr.com" rozeti</div></button>
        </div>
      </div>

      <div id="g-view-ozelcss" class="studio-card hidden">
        <div class="subview-head"><div class="subview-back-wrap"><button type="button" class="btn-circle-back" data-g-back aria-label="Geri">‹</button><h2 style="margin:0;">Özel CSS</h2></div><span class="badge badge-lime">%100 Ücretsiz</span></div>
        <div class="field"><label for="g-custom-css">Sayfaya Özel Güvenli CSS (ör. .bio-card { border-width: 2px; })</label><textarea id="g-custom-css" class="textarea" rows="6" maxlength="2500" placeholder=".bio-title { letter-spacing: -0.03em; }"></textarea></div>
        <div style="display:flex; gap:8px;"><button type="button" id="btn-save-custom-css" class="btn btn-primary btn-sm">Özel CSS'i Kaydet</button><button type="button" id="btn-clear-custom-css" class="btn btn-outline btn-sm">Temizle</button></div>
      </div>
    </div>

    <div id="studio-tab-settings" class="hidden">
      <div class="studio-card">
        <div class="studio-card-head"><h2>Profil, Görseller &amp; Yayın Durumu</h2></div>
        <form id="builder-settings-form">
          <div class="field"><label for="bs-slug">Kısa Adres (/@adres)</label><input id="bs-slug" class="input" type="text" required minlength="3" maxlength="40"></div>
          <div class="field"><label for="bs-title">Görünen Başlık</label><input id="bs-title" class="input" type="text" required minlength="2" maxlength="80"></div>
          <div class="field"><label for="bs-bio">Biyografi</label><textarea id="bs-bio" class="textarea" maxlength="280"></textarea></div>
          <div class="field"><label for="bs-avatar">Avatar Görseli</label><div class="img-thumb-row"><div class="img-thumb-box" id="bs-avatar-thumb-box"><img id="bs-avatar-thumb" class="hidden" alt="Avatar önizleme"><span class="img-thumb-empty">Yok</span></div><input id="bs-avatar" class="input" type="text" style="flex:1;" required><button type="button" class="btn btn-outline btn-sm" data-pick-gallery="bs-avatar">Galeri</button><label class="btn btn-outline btn-sm" style="cursor:pointer;">Yükle<input id="up-avatar" type="file" accept="image/*" class="hidden"></label><button type="button" class="btn-img-clear" data-reset-avatar="bs-avatar" title="Varsayılan avatara dön" aria-label="Avatarı varsayılana sıfırla">✕</button></div><div class="img-dim-hint">Önerilen boyut: 400×400 px (1:1 Kare) · JPG, PNG veya WebP</div></div>
          <div class="field"><label for="bs-cover">Kapak Fotoğrafı (İsteğe bağlı)</label><div class="img-thumb-row"><div class="img-thumb-box" id="bs-cover-thumb-box"><img id="bs-cover-thumb" class="hidden" alt="Kapak önizleme"><span class="img-thumb-empty">Yok</span></div><input id="bs-cover" class="input" type="text" style="flex:1;"><button type="button" class="btn btn-outline btn-sm" data-pick-gallery="bs-cover">Galeri</button><label class="btn btn-outline btn-sm" style="cursor:pointer;">Yükle<input id="up-cover" type="file" accept="image/*" class="hidden"></label><button type="button" class="btn-img-clear" data-clear-input="bs-cover" title="Kapak görselini kaldır" aria-label="Kapak görselini kaldır">✕</button></div><div class="img-dim-hint">Önerilen boyut: 1200×400 px (3:1 Yatay Kapak)</div></div>
          <div class="field"><label for="bs-custom-bg">Özel Arka Plan Fotoğrafı</label><div class="img-thumb-row"><div class="img-thumb-box" id="bs-custom-bg-thumb-box"><img id="bs-custom-bg-thumb" class="hidden" alt="Arka plan önizleme"><span class="img-thumb-empty">Yok</span></div><input id="bs-custom-bg" class="input" type="text" style="flex:1;"><button type="button" class="btn btn-outline btn-sm" data-pick-gallery="bs-custom-bg">Galeri</button><label class="btn btn-outline btn-sm" style="cursor:pointer;">Yükle<input id="up-custom-bg" type="file" accept="image/*" class="hidden"></label><button type="button" class="btn-img-clear" data-clear-input="bs-custom-bg" title="Arka plan görselini kaldır" aria-label="Arka plan görselini kaldır">✕</button></div><div class="img-dim-hint">Önerilen boyut: 1080×1920 px (9:16 Dikey)</div></div>
          <div class="field" style="flex-direction:row; align-items:center; gap:10px;"><input id="bs-published" type="checkbox" style="width:18px; height:18px;"><label for="bs-published" style="margin:0;">Sayfa herkese açık yayında olsun</label></div>
          <button type="submit" class="btn btn-primary">Profil Ayarlarını Kaydet</button>
        </form>
      </div>
    </div>

    <div id="studio-tab-analytics" class="hidden">
      <div class="studio-card">
        <div class="studio-card-head"><h2>Sayfa Performansı</h2><div style="display:flex; align-items:center; gap:8px;"><span id="bs-analytics-live-dot" class="badge badge-lime">● Canlı</span><button type="button" id="btn-refresh-analytics" class="btn btn-outline btn-sm">↻ Yenile</button></div></div>
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-bottom:16px;">
          <div class="hub-metric-box" style="background:#0c1017; border:1px solid var(--border); border-radius:14px; padding:12px; text-align:center;"><div style="font-size:0.78rem; color:var(--text-muted);">Görüntülenme</div><strong id="bs-stat-views" style="font-size:1.45rem;">0</strong></div>
          <div class="hub-metric-box" style="background:#0c1017; border:1px solid var(--border); border-radius:14px; padding:12px; text-align:center;"><div style="font-size:0.78rem; color:var(--text-muted);">Tıklama</div><strong id="bs-stat-clicks" style="font-size:1.45rem;">0</strong></div>
          <div class="hub-metric-box" style="background:#0c1017; border:1px solid var(--border); border-radius:14px; padding:12px; text-align:center;"><div style="font-size:0.78rem; color:var(--text-muted);">CTR</div><strong id="bs-stat-ctr" style="font-size:1.45rem; color:var(--lime);">0%</strong></div>
        </div>
        <div id="bs-analytics-chart" class="analytics-trend-card"></div>
        <div id="bs-analytics-list" class="block-accordion-list"></div>
      </div>
      <div class="studio-card">
        <div class="studio-card-head"><h2>Vektörel SVG QR Kod</h2></div>
        <div style="display:flex; gap:18px; align-items:center; flex-wrap:wrap;"><img id="bs-qr-img" src="/@${esc(page.slug)}/qr.svg" alt="QR" style="width:140px; height:140px; background:#fff; padding:6px; border-radius:14px;"><div><p style="margin:0 0 10px; color:var(--text-muted); font-size:0.88rem;">Kartvizit ve vitrinler için sınırsız ölçeklenebilir QR kod.</p><a id="bs-qr-dl" class="btn btn-primary btn-sm" href="/@${esc(page.slug)}/qr.svg?download=1">SVG QR İndir</a></div></div>
      </div>
    </div>
  </section>
  <aside class="builder-preview-aside" aria-label="Canlı Sağ Önizleme">
    <div style="display:flex; align-items:center; justify-content:space-between; width:100%; max-width:358px;"><strong style="font-size:0.88rem;">Canlı Sağ Önizleme</strong><button type="button" id="btn-refresh-preview" class="btn btn-outline btn-xs">↻ Yenile</button></div>
    <div class="builder-phone-frame"><div id="builder-preview-stage" class="builder-phone-screen bio-stage"><div id="builder-preview-content" class="bio-shell bio-shell-compact"></div></div></div>
  </aside>
</main>
<div id="library-drawer" class="modal-backdrop hidden"><div class="lib-modal-card" role="dialog" aria-modal="true" aria-labelledby="lib-search"><div class="lib-modal-top"><div class="lib-search-wrap"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg><input id="lib-search" type="search" placeholder="Bağlantı yapıştır veya ara (Trendyol, YouTube, Shopier, Harita...)"></div><button type="button" id="lib-close" class="btn btn-ghost btn-sm">✕</button></div><div class="lib-modal-shell"><aside class="lib-sidebar"><div class="lib-nav-list"><button type="button" class="lib-cat-btn active" data-lib-cat="all">Hepsi</button><button type="button" class="lib-cat-btn" data-lib-cat="core">Temel</button><button type="button" class="lib-cat-btn" data-lib-cat="media">Medya</button><button type="button" class="lib-cat-btn" data-lib-cat="commerce">E-Ticaret (TR)</button><button type="button" class="lib-cat-btn" data-lib-cat="social">Sosyal Medya</button><button type="button" class="lib-cat-btn" data-lib-cat="contact">Konum &amp; İletişim</button></div><div class="lib-free-note"><strong style="color:var(--lime); display:block; margin-bottom:4px;">%100 Ücretsiz</strong>Kilitli blok veya ücretli plan yok. Tüm e-ticaret logoları ve medya blokları tamamen açık.</div></aside><div id="lib-grid" class="lib-main-pane"></div></div></div></div>
<div id="theme-creator-modal" class="modal-backdrop hidden"><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="tc-title" style="max-width:520px;"><div class="modal-header"><h3 id="tc-title">Özel Tema Oluştur</h3><button type="button" id="tc-close" class="btn btn-ghost btn-sm">Kapat</button></div><div class="tc-mode-switch" role="tablist"><button type="button" class="tc-mode-btn active" data-tc-mode="preset">Bizim Sunduğumuz Stiller</button><button type="button" class="tc-mode-btn" data-tc-mode="photo">Kendi Görselini Ekle</button></div><form id="theme-creator-form"><div class="field"><label for="tc-name">Tema Adı</label><input id="tc-name" class="input" type="text" required minlength="2" maxlength="60" placeholder="Örn. Stüdyo Gece Mavisi"></div><div id="tc-panel-preset" class="inline-grid-2"><div class="field"><label for="tc-bg-type">Arka Plan Tipi</label><select id="tc-bg-type" class="select"><option value="gradient">Gradyan</option><option value="solid">Düz Renk</option><option value="grid">Izgara Desen</option></select></div><div class="field"><label for="tc-btn-style">Buton Stili</label><select id="tc-btn-style" class="select"><option value="neon">Neon Parıltı</option><option value="solid">Dolu</option><option value="glass">Buzlu Cam</option><option value="outline">Çerçeveli</option><option value="brutal">Brutal</option></select></div><div class="field"><label for="tc-bg1">Zemin Renk 1</label><input id="tc-bg1" class="input" type="color" value="#07090C" style="height:40px; padding:3px;"></div><div class="field"><label for="tc-bg2">Zemin Renk 2</label><input id="tc-bg2" class="input" type="color" value="#16213E" style="height:40px; padding:3px;"></div></div><div id="tc-panel-photo" class="hidden" style="margin-bottom:12px;"><div class="field"><label for="tc-bg-image">Özel Tema Arka Plan Görseli</label><div class="img-thumb-row"><div class="img-thumb-box" id="tc-bg-image-thumb-box"><img id="tc-bg-image-thumb" class="hidden" alt="Tema arka plan önizleme"><span class="img-thumb-empty">Yok</span></div><input id="tc-bg-image" class="input" type="text" style="flex:1;" placeholder="/static/assets/themes/arch-marble.jpg"><button type="button" class="btn btn-outline btn-sm" data-pick-gallery="tc-bg-image">Galeri</button><label class="btn btn-outline btn-sm" style="cursor:pointer;">Yükle<input id="up-tc-bg" type="file" accept="image/*" class="hidden"></label><button type="button" class="btn-img-clear" data-clear-input="tc-bg-image" title="Görseli kaldır" aria-label="Görseli kaldır">✕</button></div><div class="img-dim-hint">Önerilen boyut: 1080×1920 px (9:16 Dikey) · Otomatik kalite korumalı sıkıştırma (20 MB’a kadar yükleyin)</div></div></div><div class="inline-grid-2"><div class="field"><label for="tc-accent">Vurgu Rengi</label><input id="tc-accent" class="input" type="color" value="#D6FF00" style="height:40px; padding:3px;"></div><div class="field"><label for="tc-text">Yazı Rengi</label><input id="tc-text" class="input" type="color" value="#F8FAFC" style="height:40px; padding:3px;"></div></div><button type="submit" class="btn btn-primary" style="width:100%; margin-top:8px;">Temayı Kaydet &amp; Sayfaya Uygula</button></form></div></div>
<div id="block-composer-modal" class="modal-backdrop hidden"><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="bc-modal-title" style="max-width:590px;"><div class="modal-header"><h3 id="bc-modal-title">Blok Düzenle &amp; Ekle</h3><button type="button" id="bc-close" class="btn btn-ghost btn-sm">✕ Kapat</button></div><form id="block-composer-form"><div id="bc-fields"></div><div style="display:flex; gap:8px; justify-content:flex-end; margin-top:14px;"><button type="button" id="bc-cancel" class="btn btn-outline btn-sm">Vazgeç</button><button type="submit" id="bc-submit" class="btn btn-primary btn-sm">Bloğu Sayfaya Ekle</button></div></form></div></div>
<div id="unsaved-exit-modal" class="modal-backdrop hidden"><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="unsaved-exit-title" style="max-width:410px; padding:18px 20px;"><div class="modal-header" style="margin-bottom:10px;"><h3 id="unsaved-exit-title" style="font-size:1.05rem;">Kaydetmeden Çıkıyorsunuz</h3></div><p style="margin:0 0 16px; color:var(--text-muted); font-size:0.86rem; line-height:1.5;">Henüz kaydetmediğiniz değişiklikler var. Devam etmeden önce seçin:</p><div style="display:flex; gap:8px; justify-content:flex-end; flex-wrap:nowrap;"><button type="button" id="btn-exit-stay" class="btn btn-outline btn-xs" style="white-space:nowrap; padding:7px 11px;">Geri Dön</button><button type="button" id="btn-exit-confirm" class="btn btn-danger btn-xs" style="white-space:nowrap; padding:7px 11px;">Kaydetmeden Çık</button><button type="button" id="btn-exit-save-leave" class="btn btn-primary btn-xs" style="white-space:nowrap; padding:7px 12px;">Kaydet &amp; Çık</button></div></div></div>
<div id="gallery-modal" class="modal-backdrop hidden" style="z-index:110;"><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="gm-title"><div class="modal-header"><h3 id="gm-title">Hazır Fotoğraf &amp; Yüklemeler</h3><button type="button" id="gm-close" class="btn btn-ghost btn-sm">Kapat</button></div><div id="gallery-grid" class="gallery-grid"></div></div></div>
<script id="builder-bootstrap" type="application/json">${safeJson({
    csrf_token: csrfToken,
    page_id: page.id,
    max_blocks: maxBlocks,
    themes,
    social_platforms: socialPlatforms,
    commerce_presets: commercePresets,
    block_types: blockTypes,
    font_pairings: fontPairings,
    color_harmonies: colorHarmonies,
  })}</script>`;

  return renderBase({
    title: `Bio Stüdyo (@${page.slug}) — llinktr`,
    baseUrl,
    seoRobots: "noindex, nofollow",
    headExtra: `<link rel="stylesheet" href="/static/vendor/leaflet/leaflet.css?v=1">\n<link rel="stylesheet" href="/static/css/builder.css?v=11">`,
    body,
    scripts: `<script src="/static/vendor/leaflet/leaflet.min.js?v=1" defer></script>
<script src="/static/js/bio-effects.js?v=4" defer></script>
<script src="/static/js/map-renderer.js?v=9" defer></script>
<script src="/static/js/builder.js?v=16" defer></script>`,
  });
}

function renderPublicSocialBar(page, socialPlatforms, posClass = "") {
  if (!page.social_icons || !page.social_icons.length) return "";
  return `<nav class="bio-social-bar ${posClass}" aria-label="Sosyal Medya Bağlantıları">
    ${page.social_icons
      .map((sc) => {
        const splat = socialPlatforms[sc.platform] || socialPlatforms.web;
        const isTel = String(sc.url || "").startsWith("tel:");
        return `<a class="bio-social-circle" data-track-social="${page.id}" href="${esc(sc.url)}" ${isTel ? "" : 'target="_blank" rel="noopener noreferrer"'} title="${esc(splat.label)}" aria-label="${esc(splat.label)}"><img src="${esc(splat.logo)}" alt="${esc(splat.label)}" width="22" height="22"></a>`;
      })
      .join("")}
  </nav>`;
}

function renderPublicBlock(b, socialPlatforms, commercePresets) {
  const cfg = b.config || {};
  if (b.block_type === "header") {
    return renderHeaderMarkup(b, cfg);
  }
  if (b.block_type === "divider") {
    const dStyle = cfg.line_style || "solid";
    const dThick = Number(cfg.thickness || 2);
    const dColor = cfg.color || "";
    const lowTitle = String(b.title || "").trim().toLowerCase();
    const showTitle = b.title && !["ayırıcı", "divider", "çizgi"].includes(lowTitle);
    const contClass = !showTitle && !["diamond", "split", "none"].includes(dStyle) ? " bio-divider-continuous" : "";
    return `<div class="bio-block">
      <div class="bio-divider bio-divider-${esc(dStyle)}${contClass}" style="--div-thick: ${dThick}px;${dColor ? ` --div-color: ${esc(dColor)};` : ""}">
        ${dStyle !== "none" && showTitle ? `<span>${esc(b.title)}</span>` : dStyle === "diamond" ? `<span class="bio-divider-diamond-mark" aria-hidden="true"></span>` : ""}
      </div>
    </div>`;
  }
  if (b.block_type === "text") {
    const banner = cfg.banner_url;
    const align = ["left", "center", "right"].includes(cfg.align) ? cfg.align : "center";
    const textSize = ["sm", "md", "lg"].includes(cfg.text_size) ? cfg.text_size : "md";
    return `<div class="bio-block"><div class="bio-card bio-text-card bio-text-align-${esc(align)} bio-text-size-${esc(textSize)} ${banner ? "bio-card-has-banner" : ""}">
      ${banner ? `<img class="bio-card-banner" src="${esc(banner)}" alt="${esc(b.title || "Açıklama")}" loading="lazy">` : ""}
      <div class="bio-text-inner">${b.title ? `<div class="bio-text-title">${esc(b.title)}</div>` : ""}${b.subtitle ? `<div class="bio-text-body">${esc(b.subtitle)}</div>` : ""}</div>
    </div></div>`;
  }
  if (b.block_type === "social_row") {
    const rItems = cfg.items || [];
    const rStyle = cfg.style || "glass";
    const rSize = cfg.size || "md";
    const lowTitle = String(b.title || "").trim().toLowerCase();
    const showTitle = b.title && !["yuvarlak sosyal ikonlar", "sosyal ikonlar", "hızlı iletişim & sosyal ağlar", "ayırıcı"].includes(lowTitle);
    return `<div class="bio-block">
      <div class="bio-social-row-block social-style-${esc(rStyle)} social-size-${esc(rSize)}">
        ${showTitle ? `<div class="bio-social-row-title">${esc(b.title)}</div>` : ""}
        <nav class="bio-social-bar bio-social-bar-inline" aria-label="${esc(b.title || "Sosyal Ağlar")}">
          ${rItems
            .map((sc) => {
              const splat = socialPlatforms[sc.platform] || socialPlatforms.web;
              const isTel = String(sc.url || "").startsWith("tel:");
              return `<a class="bio-social-circle" data-track-block="${b.id}" href="${esc(sc.url)}" ${isTel ? "" : 'target="_blank" rel="noopener noreferrer"'} title="${esc(splat.label)}" aria-label="${esc(splat.label)}"><img src="${esc(splat.logo)}" alt="${esc(splat.label)}" width="22" height="22"></a>`;
            })
            .join("")}
        </nav>
      </div>
    </div>`;
  }
  if (b.block_type === "logo") {
    const lSize = ["sm", "md", "lg"].includes(cfg.logo_size) ? cfg.logo_size : "md";
    const lShape = cfg.logo_shape === "rounded" ? "rounded" : "circle";
    const lFit = cfg.logo_fit === "contain" ? "contain" : "cover";
    const tSize = ["sm", "md", "lg", "xl"].includes(cfg.title_size) ? cfg.title_size : "md";
    const imgSrc = cfg.image_url || "/static/assets/brand/favicon.png";
    const inner = `<span class="bio-logo-avatar bio-logo-${esc(lSize)} bio-logo-shape-${esc(lShape)} bio-logo-fit-${esc(lFit)}"><img src="${esc(imgSrc)}" alt="${esc(b.title || "Marka Logosu")}" loading="lazy"></span>
      ${b.title ? `<span class="bio-logo-title bio-logo-title-${esc(tSize)}">${esc(b.title)}</span>` : ""}
      ${b.subtitle ? `<span class="bio-logo-sub">${esc(b.subtitle)}</span>` : ""}`;
    if (b.url) {
      return `<div class="bio-block"><a class="bio-logo-block" data-track-block="${b.id}" href="/r/${b.id}" target="_blank" rel="noopener noreferrer">${inner}</a></div>`;
    }
    return `<div class="bio-block"><div class="bio-logo-block">${inner}</div></div>`;
  }
  if (b.block_type === "social") {
    const plat = socialPlatforms[cfg.platform || "web"] || socialPlatforms.web;
    const banner = cfg.banner_url;
    const cIcon = cfg.custom_icon;
    const hIcon = cfg.hide_icon;
    if (cfg.platform === "instagram" && cfg.ig_preview_mode === "embed" && cfg.ig_embed_url) {
      return `<div class="bio-block">
        <div class="bio-card bio-ig-showcase-card">
          <div class="bio-ig-embed-wrap"><iframe class="bio-ig-embed-frame" src="${esc(cfg.ig_embed_url)}" title="${esc(b.title || "Instagram Gönderisi")}" loading="lazy" scrolling="no" allowtransparency="true"></iframe></div>
          <a class="bio-ig-link-bar" data-track-block="${b.id}" href="/r/${b.id}" target="_blank" rel="noopener noreferrer">
            ${!hIcon ? `<span class="bio-icon-box"><img class="bio-logo-img" src="${esc(cIcon || plat.logo)}" alt="${esc(plat.label)}"></span>` : ""}
            <div class="bio-card-body"><div class="bio-card-title">${esc(b.title || "Instagram")}</div>${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}</div>
            <span class="bio-badge-pill" aria-hidden="true">↗</span>
          </a>
        </div>
      </div>`;
    }
    if (cfg.platform === "instagram" && cfg.ig_preview_mode === "image" && cfg.ig_image_url) {
      return `<div class="bio-block">
        <div class="bio-card bio-ig-showcase-card">
          <img class="bio-ig-photo" src="${esc(cfg.ig_image_url)}" alt="${esc(b.title || "Instagram")}" loading="lazy">
          <a class="bio-ig-link-bar" data-track-block="${b.id}" href="/r/${b.id}" target="_blank" rel="noopener noreferrer">
            ${!hIcon ? `<span class="bio-icon-box"><img class="bio-logo-img" src="${esc(cIcon || plat.logo)}" alt="${esc(plat.label)}"></span>` : ""}
            <div class="bio-card-body"><div class="bio-card-title">${esc(b.title || "Instagram")}</div>${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}</div>
            <span class="bio-badge-pill" aria-hidden="true">↗</span>
          </a>
        </div>
      </div>`;
    }
    return `<div class="bio-block size-${esc(b.size)}"><a class="bio-card ${banner ? "bio-card-has-banner" : ""}" href="/r/${b.id}" target="_blank" rel="noopener noreferrer">
      ${banner ? `<img class="bio-card-banner" src="${esc(banner)}" alt="${esc(b.title)}" loading="lazy">` : ""}
      <div class="${banner ? "bio-card-banner-inner" : "bio-card-row-flat"}">
        ${!hIcon ? `<span class="bio-icon-box"><img class="bio-logo-img" src="${esc(cIcon || plat.logo)}" alt="${esc(plat.label)}"></span>` : ""}
        <div class="bio-card-body"><div class="bio-card-title">${esc(b.title)}</div>${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}</div>
        <span class="bio-badge-pill" aria-hidden="true">↗</span>
      </div>
    </a></div>`;
  }
  if (b.block_type === "commerce") {
    const store = commercePresets[cfg.store || "trendyol"] || commercePresets.trendyol;
    const banner = cfg.banner_url;
    const cIcon = cfg.custom_icon;
    const hIcon = cfg.hide_icon;
    return `<div class="bio-block size-${esc(b.size)}"><a class="bio-card ${banner ? "bio-card-has-banner" : ""}" href="/r/${b.id}" target="_blank" rel="noopener noreferrer">
      ${banner ? `<img class="bio-card-banner" src="${esc(banner)}" alt="${esc(b.title)}" loading="lazy">` : ""}
      <div class="${banner ? "bio-card-banner-inner" : "bio-card-row-flat"}">
        ${!hIcon ? `<span class="bio-icon-box"><img class="bio-logo-img" src="${esc(cIcon || store.logo)}" alt="${esc(store.label)}"></span>` : ""}
        <div class="bio-card-body"><div class="bio-card-title">${esc(b.title)}</div>${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}</div>
        <span class="bio-badge-pill">${esc(cfg.badge || store.badge)}</span>
      </div>
    </a></div>`;
  }
  if (b.block_type === "button") {
    const banner = cfg.banner_url;
    const cIcon = cfg.custom_icon;
    const hIcon = cfg.hide_icon;
    const cleanSub = b.subtitle && b.subtitle !== "Beni yakından tanıyın" ? b.subtitle : "";
    return `<div class="bio-block size-${esc(b.size)}"><a class="bio-card ${cfg.highlight ? "bio-card-highlight" : ""} ${banner ? "bio-card-has-banner" : ""}" href="/r/${b.id}" target="_blank" rel="noopener noreferrer">
      ${banner ? `<img class="bio-card-banner" src="${esc(banner)}" alt="${esc(b.title)}" loading="lazy">` : ""}
      <div class="${banner ? "bio-card-banner-inner" : "bio-card-row-flat"}">
        ${cIcon && !hIcon ? `<span class="bio-icon-box"><img class="bio-logo-img" src="${esc(cIcon)}" alt="${esc(b.title)}"></span>` : ""}
        <div class="bio-card-body"><div class="bio-card-title">${esc(b.title)}</div>${cleanSub ? `<div class="bio-card-sub">${esc(cleanSub)}</div>` : ""}</div>
        <span class="bio-badge-pill">${esc(cfg.badge || "↗")}</span>
      </div>
    </a></div>`;
  }
  if (b.block_type === "image_card") {
    return `<div class="bio-block size-${esc(b.size)}"><a class="bio-card bio-image-card" href="/r/${b.id}" target="_blank" rel="noopener noreferrer">
      <img src="${esc(cfg.image_url)}" alt="${esc(b.title)}" loading="lazy">
      <div class="bio-image-meta"><div class="bio-card-body"><div class="bio-card-title">${esc(b.title)}</div>${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}</div><span class="bio-badge-pill">${esc(cfg.cta || "İncele")}</span></div>
    </a></div>`;
  }
  if (b.block_type === "video") {
    return `<div class="bio-block"><div class="bio-card bio-embed-card">
      <div class="bio-embed-head"><div><div class="bio-card-title">${esc(b.title)}</div>${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}</div><a class="bio-badge-pill" href="/r/${b.id}" target="_blank" rel="noopener noreferrer">Aç ↗</a></div>
      <div class="bio-embed-frame-wrap"><iframe src="${esc(cfg.embed_url)}" title="${esc(b.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>
    </div></div>`;
  }
  if (b.block_type === "map") {
    const banner = cfg.banner_url;
    const locs = Array.isArray(cfg.locations) ? cfg.locations : [];
    const isMulti = locs.length > 1;
    return `<div class="bio-block"><div class="bio-card bio-embed-card ${banner ? "bio-card-has-banner" : ""}">
      ${banner ? `<img class="bio-card-banner" src="${esc(banner)}" alt="${esc(b.title)}" loading="lazy">` : ""}
      <div class="${banner ? "bio-embed-banner-inner" : ""}" style="display:flex; flex-direction:column; gap:10px; width:100%;">
        <div class="bio-embed-head">
          <div><div class="bio-card-title">${esc(b.title)}</div>${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}</div>
          ${isMulti ? `<button type="button" class="bio-badge-pill" data-map-sheet-toggle="${b.id}" aria-expanded="false">Haritada Aç ▾ (${locs.length})</button>` : `<a class="bio-badge-pill" href="/r/${b.id}" target="_blank" rel="noopener noreferrer">Haritada Aç ↗</a>`}
        </div>
        ${isMulti ? `<div class="bio-map-sheet hidden" data-map-sheet="${b.id}">${locs
          .map(
            (loc) => `<a class="bio-map-sheet-row" data-track-block="${b.id}" href="${esc(loc.external_url)}" target="_blank" rel="noopener noreferrer"><span style="display:inline-flex; align-items:center; gap:8px;"><span class="bio-map-dot" style="background:${esc(loc.color || "#EF4444")};"></span><span>${esc(loc.name)}</span></span><span style="font-size:0.74rem; color:var(--bio-accent);">Google Haritalar ↗</span></a>`
          )
          .join("")}</div>` : ""}
        ${locs.length ? `<div class="ll-leaflet-map" data-block-id="${b.id}" data-locations="${esc(JSON.stringify(locs))}"></div>${isMulti ? `<div class="bio-map-pills">${locs
          .map(
            (loc, i) => `<button type="button" class="bio-map-pill ${i === 0 ? "active" : ""}" data-pin-idx="${i}"><span class="bio-map-dot" style="background:${esc(loc.color || "#EF4444")};"></span><span>${esc(loc.name)}</span></button>`
          )
          .join("")}</div>` : ""}` : `<div class="bio-embed-frame-wrap"><iframe src="${esc(cfg.embed_url)}" title="${esc(b.title)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>`}
      </div>
    </div></div>`;
  }
  if (b.block_type === "gallery") {
    const gLayout = cfg.layout || "carousel";
    const gNav = cfg.nav_style || "top_right";
    const gAuto = Number(cfg.autoplay_sec || 0);
    const gImgs = (cfg.images || []).slice(0, 4);
    const hasMulti = gImgs.length > 1;
    const inner = gLayout === "grid2x2"
      ? `<div class="bio-gallery-grid2">${gImgs
          .map(
            (item) => `<div class="bio-gallery-tile"><img src="${esc(item.url)}" alt="${esc(item.caption || b.title)}" loading="lazy">${item.caption ? `<div class="bio-gallery-caption">${esc(item.caption)}</div>` : ""}</div>`
          )
          .join("")}</div>`
      : `<div class="bio-gallery-carousel-wrap">
          ${hasMulti && (gNav === "sides" || gNav === "sides_dots") ? `<button type="button" class="bio-gallery-side-btn bio-gallery-side-prev" data-gal-prev="${b.id}" aria-label="Önceki görsel">‹</button><button type="button" class="bio-gallery-side-btn bio-gallery-side-next" data-gal-next="${b.id}" aria-label="Sonraki görsel">›</button>` : ""}
          <div class="bio-gallery-track" data-gal-track="${b.id}">${gImgs
            .map(
              (item) => `<div class="bio-gallery-slide"><img src="${esc(item.url)}" alt="${esc(item.caption || b.title)}" loading="lazy">${item.caption ? `<div class="bio-gallery-caption">${esc(item.caption)}</div>` : ""}</div>`
            )
            .join("")}</div>
        </div>
        ${hasMulti && (gNav === "bottom" || gNav === "sides_dots") ? `<div class="bio-gallery-bottom-bar">${gNav === "bottom" ? `<button type="button" class="bio-gallery-nav-btn" data-gal-prev="${b.id}" aria-label="Önceki görsel">‹</button>` : ""}<div class="bio-gallery-dots">${gImgs
          .map(
            (_, i) => `<button type="button" class="bio-gallery-dot ${i === 0 ? "active" : ""}" data-gal-dot="${i}" aria-label="${i + 1}. görsel"></button>`
          )
          .join("")}</div>${gNav === "bottom" ? `<button type="button" class="bio-gallery-nav-btn" data-gal-next="${b.id}" aria-label="Sonraki görsel">›</button>` : ""}</div>` : ""}`;
    return `<div class="bio-block"><div class="bio-card bio-gallery-card" data-gal-card="${b.id}" data-gal-autoplay="${gAuto}">
      <div class="bio-gallery-head"><div><div class="bio-card-title">${esc(b.title)}</div>${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}</div>${gLayout === "carousel" && hasMulti && gNav === "top_right" ? `<div class="bio-gallery-nav"><button type="button" class="bio-gallery-nav-btn" data-gal-prev="${b.id}" aria-label="Önceki görsel">‹</button><button type="button" class="bio-gallery-nav-btn" data-gal-next="${b.id}" aria-label="Sonraki görsel">›</button></div>` : ""}</div>
      ${inner}
    </div></div>`;
  }
  if (b.block_type === "contact") {
    return `<div class="bio-block"><div class="bio-card bio-contact-card">
      <div class="bio-contact-head">
        <div class="bio-card-body">
          <div class="bio-card-title">${esc(b.title)}</div>
          ${b.subtitle ? `<div class="bio-card-sub">${esc(b.subtitle)}</div>` : ""}
          ${cfg.address ? `<div class="bio-contact-addr"><svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg><span>${esc(cfg.address)}</span></div>` : ""}
        </div>
      </div>
      <div class="bio-contact-actions">
        ${cfg.phone ? `<a class="bio-contact-btn bio-contact-primary" data-track-block="${b.id}" href="tel:${esc(cfg.phone)}"><svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg><span>Ara · ${esc(cfg.phone)}</span></a>` : ""}
        ${cfg.email ? `<a class="bio-contact-btn" data-track-block="${b.id}" href="mailto:${esc(cfg.email)}"><svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 7-10-7"/></svg><span>${esc(cfg.email)}</span></a>` : ""}
        ${cfg.whatsapp ? `<a class="bio-contact-btn bio-contact-wa" data-track-block="${b.id}" href="https://wa.me/${waDigits(cfg.whatsapp)}" target="_blank" rel="noopener noreferrer"><img src="/static/assets/logos/whatsapp.png" alt="WhatsApp" width="17" height="17"> WhatsApp ile Yaz</a>` : ""}
      </div>
    </div></div>`;
  }
  return "";
}

export function renderPublicProfilePage({ page, blocks, theme, socialPlatforms, commercePresets, profileUrl, baseUrl }) {
  const uTitle = encodeURIComponent(page.title);
  const uUrl = encodeURIComponent(profileUrl);
  const uWa = encodeURIComponent(`${page.title} - ${profileUrl}`);
  const customStyleTag = theme.custom_css ? `<style>${theme.custom_css}</style>` : "";

  const body = `<div class="bio-stage btn-style-${esc(theme.button_style)} bio-header-${esc(theme.header_style)} bio-effect-${esc(theme.bg_effect)} social-style-${esc(theme.social_style)} social-size-${esc(theme.social_size)}"
     data-bio-effect="${esc(theme.bg_effect)}"
     style="${renderStageVars(theme)} min-height:100vh;">
  <main class="bio-shell" style="padding-top:20px;">
    <div class="pub-topbar">
      <button type="button" id="pub-share-open" class="pub-share-fab" aria-label="Paylaş ve QR Kodu" title="Paylaş ve QR Kodu">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
      </button>
    </div>
    ${page.cover_url && theme.header_style !== "minimal" ? `<div class="bio-cover"><img src="${esc(page.cover_url)}" alt="${esc(page.title)} kapak görseli"></div>` : ""}
    <header class="bio-hero">
      <img class="bio-avatar" src="${esc(page.avatar_url)}" alt="${esc(page.title)}">
      <div class="bio-handle">@${esc(page.slug)}</div>
      <h1 class="bio-title">${esc(page.title)}</h1>
      ${page.bio ? `<p class="bio-desc">${esc(page.bio)}</p>` : ""}
    </header>
    ${theme.social_position === "top" ? renderPublicSocialBar(page, socialPlatforms) : ""}
    <section class="bio-blocks layout-${esc(page.layout_mode)}" aria-label="Bağlantılar ve Bloklar">
      ${blocks.map((b) => renderPublicBlock(b, socialPlatforms, commercePresets)).join("\n")}
    </section>
    ${theme.social_position === "bottom" ? renderPublicSocialBar(page, socialPlatforms, "bio-social-bar-bottom") : ""}
    <footer class="bio-footer"><a href="/"><img src="/static/assets/brand/favicon.png" alt="llinktr" style="width:16px; height:16px; border-radius:4px;"><span>${theme.footer_style === "minimal" ? "llinktr.com" : "llinktr.com ile oluşturuldu"}</span></a></footer>
  </main>
  <div class="pub-report-wrap">
    <div class="pub-report-tooltip" role="tooltip">Bu linki ihbar et</div>
    <button type="button" id="pub-report-open" class="pub-float-fab pub-report-fab" aria-label="Bu linki ihbar et" title="Bu linki ihbar et">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
    </button>
  </div>
  <div id="pub-scroll-controls" class="pub-scroll-controls" aria-label="Sayfa kaydırma kontrolleri">
    <button type="button" id="pub-scroll-up" class="pub-float-fab" aria-label="Yukarı kaydır" title="Yukarı kaydır">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>
    </button>
    <button type="button" id="pub-scroll-down" class="pub-float-fab" aria-label="Aşağı kaydır" title="Aşağı kaydır">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>
    </button>
  </div>
</div>
<div id="pub-qr-modal" class="modal-backdrop hidden">
  <div class="modal-card share-modal-card" role="dialog" aria-modal="true" aria-labelledby="pub-qr-title">
    <div class="modal-header"><h3 id="pub-qr-title">@${esc(page.slug)} Paylaş</h3><button type="button" id="pub-qr-close" class="btn btn-ghost btn-sm" style="color:#475569;">Kapat</button></div>
    <div class="share-qr-box"><img id="pub-qr-img" src="/@${esc(page.slug)}/qr.svg" width="196" height="196" alt="@${esc(page.slug)} QR"><div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;"><a class="btn btn-primary btn-sm" href="/@${esc(page.slug)}/qr.svg?download=1">QR'ı İndir</a><button type="button" id="pub-copy-url" class="btn btn-outline btn-sm" style="color:#0f172a; border-color:#cbd5e1;" data-url="${esc(profileUrl)}">Linki Kopyala</button><button type="button" id="pub-native-share" class="btn btn-outline btn-sm" style="color:#0f172a; border-color:#cbd5e1;">Diğer...</button></div></div>
    <div style="font-size:0.78rem; font-weight:700; color:#64748b; text-transform:uppercase; letter-spacing:0.06em;">Sosyal Ağlarda Paylaş</div>
    <div class="share-social-grid">
      <a class="share-social-btn" data-share-net="whatsapp" href="https://wa.me/?text=${uWa}" target="_blank" rel="noopener noreferrer" title="WhatsApp"><img src="/static/assets/logos/whatsapp.png" alt="WhatsApp"></a>
      <a class="share-social-btn" data-share-net="x" href="https://twitter.com/intent/tweet?text=${uTitle}&url=${uUrl}" target="_blank" rel="noopener noreferrer" title="X"><img src="/static/assets/logos/x.png" alt="X"></a>
      <a class="share-social-btn" data-share-net="telegram" href="https://t.me/share/url?url=${uUrl}&text=${uTitle}" target="_blank" rel="noopener noreferrer" title="Telegram"><img src="/static/assets/logos/telegram.png" alt="Telegram"></a>
      <a class="share-social-btn" data-share-net="linkedin" href="https://www.linkedin.com/sharing/share-offsite/?url=${uUrl}" target="_blank" rel="noopener noreferrer" title="LinkedIn"><img src="/static/assets/logos/linkedin.png" alt="LinkedIn"></a>
      <a class="share-social-btn" data-share-net="facebook" href="https://www.facebook.com/sharer/sharer.php?u=${uUrl}" target="_blank" rel="noopener noreferrer" title="Facebook"><img src="/static/assets/logos/facebook.png" alt="Facebook"></a>
      <a class="share-social-btn" data-share-net="pinterest" href="https://pinterest.com/pin/create/button/?url=${uUrl}&description=${uTitle}" target="_blank" rel="noopener noreferrer" title="Pinterest"><img src="/static/assets/logos/pinterest.png" alt="Pinterest"></a>
      <a class="share-social-btn" data-share-net="email" href="mailto:?subject=${uTitle}&body=${uUrl}" title="E-posta" aria-label="E-posta"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg></a>
    </div>
    <div class="share-claim-banner"><span><strong>llinktr.com/kullaniciadin</strong> ile kendi sayfanı kur</span><a class="btn btn-primary btn-sm" href="/kayit">Ücretsiz başla</a></div>
  </div>
</div>
<div id="pub-report-modal" class="modal-backdrop hidden">
  <div class="modal-card pub-report-card" role="dialog" aria-modal="true" aria-labelledby="pub-report-title">
    <div class="modal-header"><h3 id="pub-report-title">Bu linki ihbar et (@${esc(page.slug)})</h3><button type="button" id="pub-report-close" class="btn btn-ghost btn-sm" style="color:#475569;">Kapat</button></div>
    <form id="pub-report-form" data-slug="${esc(page.slug)}">
      <div class="field">
        <label for="pub-report-reason">İhbar Nedeni</label>
        <select id="pub-report-reason" class="select">
          <option value="Sahte / Dolandırıcılık">Sahte / Dolandırıcılık</option>
          <option value="Spam / Yanıltıcı İçerik">Spam / Yanıltıcı İçerik</option>
          <option value="Telif / Marka İhlali">Telif / Marka İhlali</option>
          <option value="Uygunsuz İçerik">Uygunsuz İçerik</option>
          <option value="Diğer">Diğer</option>
        </select>
      </div>
      <div class="field">
        <label for="pub-report-details">Açıklama</label>
        <textarea id="pub-report-details" class="textarea" required minlength="8" maxlength="1500" placeholder="Sorunu kısaca açıklayın..."></textarea>
      </div>
      <div class="field">
        <label for="pub-report-email">E-posta Adresiniz (İsteğe bağlı)</label>
        <input id="pub-report-email" class="input" type="email" maxlength="140" placeholder="Geri dönüş isterseniz e-posta girin">
      </div>
      <div style="display:flex; justify-content:flex-end; gap:8px;">
        <button type="button" id="pub-report-cancel" class="btn btn-outline btn-sm" style="color:#0f172a; border-color:#cbd5e1;">Vazgeç</button>
        <button type="submit" class="btn btn-primary btn-sm">İhbarı Gönder</button>
      </div>
    </form>
  </div>
</div>`;

  return renderBase({
    title: `${page.title} (@${page.slug}) — llinktr`,
    metaDesc: page.bio || `${page.title} — llinktr.com sayfası`,
    canonicalUrl: profileUrl,
    ogTitle: `${page.title} (@${page.slug}) — llinktr`,
    ogDesc: page.bio || `${page.title} — llinktr.com sayfası`,
    ogImage: page.avatar_url || "/static/assets/brand/favicon.png",
    seoKeywords: `${page.title}, @${page.slug}, bio link, llinktr`,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/vendor/leaflet/leaflet.css?v=1">\n${customStyleTag}`,
    body,
    scripts: `<script src="/static/vendor/leaflet/leaflet.min.js?v=1" defer></script>
<script src="/static/js/bio-effects.js?v=4" defer></script>
<script src="/static/js/map-renderer.js?v=9" defer></script>
<script src="/static/js/public-profile.js?v=10" defer></script>`,
  });
}

export function renderBlogListPage({ currentUser, posts, baseUrl }) {
  const cards = posts
    .map(
      (p) => `<article class="blog-card">
      <img src="${esc(p.cover_url)}" alt="${esc(p.title)}" loading="lazy">
      <div class="blog-card-body">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;"><span class="badge badge-lime">${esc(p.category)}</span></div>
        <h2 style="margin:6px 0 4px; font-size:1.06rem; line-height:1.35;">${esc(p.title)}</h2>
        <p style="margin:0; color:var(--text-muted); font-size:0.86rem; flex:1;">${esc(p.summary)}</p>
        <a class="btn btn-outline btn-sm" href="/blog/${esc(p.slug)}" style="margin-top:10px; width:fit-content;">Yazıyı Oku →</a>
      </div>
    </article>`
    )
    .join("");

  const body = `${renderNavbar(currentUser)}
<main class="page-shell">
  ${renderSubnav("/blog")}
  <section class="page-hero"><span class="badge badge-lime">llinktr Blog</span><h1>Büyüme, Tasarım ve Dönüşüm Rehberleri</h1><p>Bio-link sayfalarından daha yüksek tıklama, e-ticaret satışı ve marka tutarlılığı elde etmek için pratik stratejiler.</p></section>
  <section class="content-grid-3">${cards}</section>
</main>
${renderFooter()}`;

  return renderBase({
    title: "Blog — llinktr.com | Bio-Link, E-Ticaret ve QR Büyüme Rehberleri",
    canonicalUrl: `${baseUrl}/blog`,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/css/content-pages.css?v=2">`,
    body,
  });
}

export function renderBlogDetailPage({ currentUser, post, baseUrl }) {
  const secs = (post.sections || [])
    .map(
      (s) =>
        `<section style="margin-bottom:20px;"><h2 style="font-size:1.18rem; color:var(--lime); margin:0 0 8px;">${esc(s.heading)}</h2><p style="margin:0; color:#cbd5e1; line-height:1.7;">${esc(s.body)}</p></section>`
    )
    .join("");

  const body = `${renderNavbar(currentUser)}
<main class="page-shell" style="max-width:820px;">
  ${renderSubnav("/blog")}
  <a class="btn btn-ghost btn-sm" href="/blog" style="margin-bottom:16px;">← Tüm Yazılar</a>
  <article style="background:var(--surface); border:1px solid var(--border); border-radius:22px; overflow:hidden;">
    <img src="${esc(post.cover_url)}" alt="${esc(post.title)}" style="width:100%; max-height:360px; object-fit:cover;">
    <div style="padding:28px;">
      <div style="display:flex; gap:10px; align-items:center; margin-bottom:10px;"><span class="badge badge-lime">${esc(post.category)}</span></div>
      <h1 style="margin:0 0 12px; font-size:clamp(1.5rem,3vw,2.15rem); line-height:1.2;">${esc(post.title)}</h1>
      <p style="color:var(--text-muted); font-size:1rem; margin:0 0 24px;">${esc(post.summary)}</p>
      ${secs}
      <div style="margin-top:28px; padding-top:20px; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;"><strong>Kendi sayfanı hemen ücretsiz kurmaya hazır mısın?</strong><a class="btn btn-primary btn-sm" href="/kayit">Ücretsiz Başla →</a></div>
    </div>
  </article>
</main>
${renderFooter()}`;

  return renderBase({
    title: `${post.title} — llinktr Blog`,
    metaDesc: post.summary,
    canonicalUrl: `${baseUrl}/blog/${post.slug}`,
    ogTitle: `${post.title} — llinktr Blog`,
    ogDesc: post.summary,
    ogImage: post.cover_url,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/css/content-pages.css?v=2">`,
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.summary,
      datePublished: post.created_at,
    },
  });
}

export function renderHelpListPage({ currentUser, articles, baseUrl }) {
  const cards = articles
    .map((a) => {
      const imgSrc = a.image_url ? (a.image_url.includes("?") ? `${a.image_url}&v=8` : `${a.image_url}?v=8`) : "";
      const hay = `${a.title} ${a.category} ${a.summary} ${(a.tags || []).join(" ")}`.toLowerCase();
      return `<article class="help-card" data-help-cat="${esc(a.category.toLowerCase())}" data-help-text="${esc(hay)}" style="display:flex; flex-direction:column;">
        ${imgSrc ? `<div class="help-thumb-wrap" data-help-zoom="${esc(imgSrc)}" data-help-caption="${esc(a.title)}"><img src="${esc(imgSrc)}" alt="${esc(a.title)} görsel rehberi" loading="lazy"><span class="help-zoom-chip">Büyüt 🔍</span></div>` : ""}
        <span class="badge badge-lime" style="width:fit-content;">${esc(a.category)}</span>
        <h2 style="margin:10px 0 6px; font-size:1.08rem;">${esc(a.title)}</h2>
        <p style="margin:0; color:var(--text-muted); font-size:0.88rem;">${esc(a.summary)}</p>
        <ol class="help-steps" style="flex:1;">${(a.steps || []).slice(0, 3).map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
        <a class="btn btn-outline btn-sm" href="/yardim/${esc(a.slug)}" style="margin-top:14px; width:fit-content;">Detaylı Rehberi Aç →</a>
      </article>`;
    })
    .join("");

  const body = `${renderNavbar(currentUser)}
<main class="page-shell">
  ${renderSubnav("/yardim")}
  <section class="page-hero"><span class="badge badge-lime">llinktr Yardım Merkezi · ${articles.length} Görsel Rehber</span><h1>Adım Adım Kullanım &amp; Sorun Giderme Rehberleri</h1><p>Her özellik için işaretli gerçek arayüz ekran görüntüleri, yakınlaştırılabilir adımlar ve sık karşılaşılan hataların hızlı çözümleri.</p></section>
  <div class="help-filter-bar">
    <div id="help-cat-pills" class="help-cat-pills">
      <button type="button" class="pill-toggle active" data-help-cat="all">Tümü (${articles.length})</button>
      <button type="button" class="pill-toggle" data-help-cat="başlangıç">Başlangıç</button>
      <button type="button" class="pill-toggle" data-help-cat="blok stüdyo">Blok Stüdyo</button>
      <button type="button" class="pill-toggle" data-help-cat="tasarım">Tasarım</button>
      <button type="button" class="pill-toggle" data-help-cat="analitik">Analitik</button>
      <button type="button" class="pill-toggle" data-help-cat="araçlar">Araçlar</button>
    </div>
    <input id="help-search" class="input" type="search" placeholder="Rehberlerde ara (harita, galeri, analiz, ikon...)" style="max-width:340px;">
  </div>
  <section id="help-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(330px, 1fr)); gap:18px;">${cards}</section>
</main>
<div id="help-lightbox" class="modal-backdrop hidden"><div class="modal-card" role="dialog" aria-modal="true" style="max-width:940px; padding:18px;"><div class="modal-header" style="margin-bottom:10px;"><h3 id="help-lightbox-title" style="font-size:1rem;">Görsel Rehber</h3><button type="button" id="help-lightbox-close" class="btn btn-ghost btn-sm">✕ Kapat</button></div><img id="help-lightbox-img" src="" alt="Görsel rehber" style="width:100%; border-radius:12px; border:1px solid var(--border); display:block;"></div></div>
${renderFooter()}
<script src="/static/js/help.js?v=2" defer></script>`;

  return renderBase({
    title: "Yardım Merkezi & Görsel Rehberler — llinktr.com",
    canonicalUrl: `${baseUrl}/yardim`,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/css/content-pages.css?v=2">`,
    body,
  });
}

export function renderHelpDetailPage({ currentUser, article, relatedArticles, baseUrl }) {
  const imgSrc = article.image_url ? (article.image_url.includes("?") ? `${article.image_url}&v=8` : `${article.image_url}?v=8`) : "";
  const body = `${renderNavbar(currentUser)}
<main class="page-shell" style="max-width:1020px;">
  ${renderSubnav("/yardim")}
  <a class="btn btn-ghost btn-sm" href="/yardim" style="margin-bottom:16px;">← Tüm Yardım Rehberleri</a>
  <div class="two-col" style="grid-template-columns: minmax(0, 1.55fr) minmax(0, 0.72fr);">
    <article style="background:var(--surface); border:1px solid var(--border); border-radius:22px; padding:28px;">
      <span class="badge badge-lime">${esc(article.category)}</span>
      <h1 style="margin:12px 0 10px; font-size:clamp(1.45rem, 2.8vw, 2rem); line-height:1.25;">${esc(article.title)}</h1>
      <p style="margin:0 0 20px; color:var(--text-muted); font-size:0.96rem; line-height:1.65;">${esc(article.summary)}</p>
      ${imgSrc ? `<div class="help-thumb-wrap" data-help-zoom="${esc(imgSrc)}" data-help-caption="${esc(article.title)}" style="margin-bottom:22px;"><img src="${esc(imgSrc)}" alt="${esc(article.title)} işaretli ekran görüntüsü"><span class="help-zoom-chip">Tam Boyut İncele 🔍</span></div>` : ""}
      <h2 style="font-size:1.05rem; margin:0 0 12px; color:var(--lime);">Adım Adım Uygulama &amp; Sorun Giderme</h2>
      <ol class="help-steps" style="margin:0; font-size:0.95rem; line-height:1.75; color:#e2e8f0;">${(article.steps || []).map((s) => `<li style="margin-bottom:10px; padding-left:4px;">${esc(s)}</li>`).join("")}</ol>
      ${article.tags?.length ? `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:24px; padding-top:18px; border-top:1px solid var(--border);">${article.tags.map((t) => `<span class="badge" style="background:rgba(255,255,255,0.06); border:1px solid var(--border);">#${esc(t)}</span>`).join("")}</div>` : ""}
      <div style="margin-top:24px; padding:18px; border-radius:16px; background:rgba(214,255,0,0.07); border:1px solid rgba(214,255,0,0.22); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;"><div><strong style="display:block; margin-bottom:2px;">Hâlâ takıldığınız bir nokta mı var?</strong><span style="font-size:0.86rem; color:var(--text-muted);">İletişim formumuzdan konu seçerek ekibimize hemen ulaşabilirsiniz.</span></div><a class="btn btn-primary btn-sm" href="/iletisim">İletişime Geç →</a></div>
    </article>
    <aside style="display:flex; flex-direction:column; gap:14px;">
      <div class="help-card"><h3 style="margin:0 0 12px; font-size:0.98rem;">Diğer Yardım Rehberleri</h3><div style="display:flex; flex-direction:column; gap:10px;">${relatedArticles
        .map(
          (rel) => `<a href="/yardim/${esc(rel.slug)}" style="display:block; padding:10px 12px; border-radius:12px; border:1px solid var(--border); background:rgba(255,255,255,0.02);"><span style="display:block; font-size:0.74rem; color:var(--lime); font-weight:700;">${esc(rel.category)}</span><span style="display:block; font-size:0.88rem; font-weight:600; margin-top:2px;">${esc(rel.title)}</span></a>`
        )
        .join("")}</div></div>
      <div class="help-card"><h3 style="margin:0 0 8px; font-size:0.98rem;">Hızlı Başlangıç</h3><p style="margin:0 0 12px; font-size:0.85rem; color:var(--text-muted);">Tüm temalar, Bento düzeni ve mağaza kısayolları tamamen ücretsizdir.</p><a class="btn btn-outline btn-sm" href="/kayit" style="width:100%;">Ücretsiz Hesap Oluştur</a></div>
    </aside>
  </div>
</main>
<div id="help-lightbox" class="modal-backdrop hidden"><div class="modal-card" role="dialog" aria-modal="true" style="max-width:940px; padding:18px;"><div class="modal-header" style="margin-bottom:10px;"><h3 id="help-lightbox-title" style="font-size:1rem;">Görsel Rehber</h3><button type="button" id="help-lightbox-close" class="btn btn-ghost btn-sm">✕ Kapat</button></div><img id="help-lightbox-img" src="" alt="Görsel rehber" style="width:100%; border-radius:12px; border:1px solid var(--border); display:block;"></div></div>
${renderFooter()}
<script src="/static/js/help.js?v=2" defer></script>`;

  return renderBase({
    title: `${article.title} — Yardım Merkezi | llinktr.com`,
    metaDesc: article.summary,
    canonicalUrl: `${baseUrl}/yardim/${article.slug}`,
    ogImage: article.image_url || "/static/assets/brand/hero-phone.jpg",
    seoKeywords: `${(article.tags || []).join(", ")}, llinktr yardım`,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/css/content-pages.css?v=2">`,
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: article.title,
      description: article.summary,
      step: (article.steps || []).map((st, idx) => ({ "@type": "HowToStep", position: idx + 1, text: st })),
    },
  });
}

export function renderAboutPage({ currentUser, stats, baseUrl }) {
  const body = `${renderNavbar(currentUser)}
<main class="page-shell">
  ${renderSubnav("/hakkimizda")}
  <section class="about-hero-card">
    <span class="badge badge-lime">llinktr.com Hakkında · Bağımsız &amp; %100 Ücretsiz</span>
    <h1 style="margin:12px 0 10px; font-size:clamp(1.85rem, 3.6vw, 2.75rem); letter-spacing:-0.03em; line-height:1.12;">Dijital Kimliğin Tek Akıllı Linkte,<br>Reklamsız ve Sonsuza Kadar Ücretsiz.</h1>
    <p style="margin:0; color:#cbd5e1; font-size:1rem; max-width:740px; line-height:1.68;"><strong>llinktr.com</strong>; içerik üreticilerinin, bağımsız markaların, KOBİ'lerin ve ekiplerin sosyal medyadaki tek link sınırını aşması için sıfırdan tasarlanmış hepsi bir arada dijital vitrin platformudur. Risk sermayesi baskısı veya reklam takipçileri olmadan, doğrudan üreticilere odaklanan sade ve hızlı bir araç sunuyoruz.</p>
    <div class="about-stats-row">
      <div class="about-stat-box"><strong>${stats.themes_count}+</strong><span>Ücretsiz Hazır &amp; Desenli Tema</span></div>
      <div class="about-stat-box"><strong>${stats.platforms_count}+</strong><span>Sosyal Ağ &amp; Türkiye Mağaza Logosu</span></div>
      <div class="about-stat-box"><strong>${stats.effects_count}</strong><span>Etkileşimli Arka Plan Efekti</span></div>
      <div class="about-stat-box"><strong>%100</strong><span>Ücretsiz · Filigransız · Sınırsız CTA</span></div>
    </div>
  </section>
  <section class="about-section">
    <div class="about-section-head"><span class="badge badge-lime">Felsefemiz</span><h2>Yatırımcılara Değil, Üreticilere Hizmet Ediyoruz</h2><p>Temel dijital kimlik araçları hiçbir zaman kilitli ücret duvarlarının arkasına saklanmamalıdır.</p></div>
    <div class="content-grid-3">
      <article class="about-card"><span class="badge badge-muted">01 · Kilit Yok</span><h3>Tüm Temalar ve Bloklar Herkese Açık</h3><p>Rakiplerin "Pro Plan" diyerek kilitlediği çoklu harita pinleri, kaydırmalı görsel galerileri, yumuşak geçişli kapaklar, özel CSS ve Türkiye pazaryeri logoları her hesapta ilk günden ücretsizdir.</p></article>
      <article class="about-card"><span class="badge badge-muted">02 · Sıfır İzleme Piksel Çöplüğü</span><h3>Hızlı Yerel Varlıklar &amp; Temiz Vitrin</h3><p>Kamu profil sayfalarınız ağır üçüncü taraf reklam betikleri yüklemez. Tüm marka logoları ve tema varlıkları Cloudflare Edge ağından milisaniyeler içinde sunulur.</p></article>
      <article class="about-card"><span class="badge badge-muted">03 · Tam Kontrol</span><h3>Tek Hesapta 10 Sayfa, Sayfada 50 Blok</h3><p>Her üyeye kişisel profili, markası, kafesi veya etkinliği için ayrı ayrı tasarlanabilen 10 bağımsız Bio-Link sayfası ve her sayfa için 50 modüler blok hakkı tanımlanır.</p></article>
    </div>
  </section>
  <section class="about-section">
    <div class="about-section-head"><span class="badge badge-lime">Ekosistem</span><h2>Tek Çatı Altında 4 Güçlü Dijital Araç</h2><p>Sadece bir link listesi değil; yönlendirme, QR kod ve dönüşüm analitiğini tek panelde birleştirdik.</p></div>
    <div class="about-grid-2">
      <article class="about-card"><span class="badge badge-lime">Bio Stüdyo</span><h3>Bento Grid &amp; Canlı Telefon Önizlemeli Tasarım</h3><p>2×1 geniş ve 1×1 yan yana Bento kutularıyla mağazanızı, YouTube videonuzu, harita konumunuzu ve görsel galerinizi tek ekranda sergileyin; değişimleri anlık canlı önizlemede görün.</p></article>
      <article class="about-card"><span class="badge badge-lime">Link Kısaltıcı</span><h3>Markalı Kısa Bağlantılar (/s/)</h3><p>Uzun kampanya URL'lerini saniyeler içinde okunaklı <code>llinktr.com/s/kod</code> bağlantısına dönüştürün, SMS, afiş ve sosyal medya paylaşımlarında tıklama sayısını ölçün.</p></article>
      <article class="about-card"><span class="badge badge-lime">QR Stüdyo</span><h3>Vektörel SVG QR Kod &amp; Paylaşım Penceresi</h3><p>Kartvizit, ürün ambalajı veya kafe masaları için renk özelleştirmeli net SVG QR kodları tek tıkla indirin; her canlı profilde birleşik Paylaş + QR penceresi hazır gelir.</p></article>
      <article class="about-card"><span class="badge badge-lime">Canlı Analitik</span><h3>Gerçek Zamanlı Görüntülenme, Tıklama &amp; CTR</h3><p>Ham IP adresi saklamadan her sayfa açılışını, sosyal ikon barı ve blok tıklamalarını kaydedin; 7 günlük performans grafiğini stüdyo içinden canlı takip edin.</p></article>
    </div>
  </section>
  <section class="about-section">
    <div class="about-card" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px;">
      <div style="max-width:720px;"><span class="badge badge-lime">Güvenlik &amp; KVKK Mimarisi</span><h3 style="margin-top:8px;">Uçtan Uca Savunmalı Altyapı</h3><p>PBKDF2-SHA512 parola özetleme, HttpOnly + SameSite imzalı oturumlar, parametreli D1 SQLite sorguları, katı CSP ve otomatik zararlı URL/CSS filtrelemesiyle verileriniz ve ziyaretçileriniz koruma altındadır.</p></div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;"><a class="btn btn-outline btn-sm" href="/kvkk">KVKK Metni</a><a class="btn btn-outline btn-sm" href="/gizlilik">Gizlilik</a><a class="btn btn-outline btn-sm" href="/yardim">Yardım (${stats.help_count} Rehber)</a></div>
    </div>
  </section>
  <section class="about-cta-banner"><div><strong style="font-size:1.25rem; display:block; margin-bottom:4px;">Kendi llinktr.com Vitrinini 60 Saniyede Yayına Al</strong><span style="color:var(--text-muted); font-size:0.92rem;">Kredi kartı yok, filigran yok. Özel kullanıcı adını al ve hemen özelleştirmeye başla.</span></div><div style="display:flex; gap:10px; flex-wrap:wrap;"><a class="btn btn-outline btn-sm" href="/iletisim">Bize Ulaşın</a><a class="btn btn-primary btn-sm" href="/kayit">Ücretsiz Hesap Oluştur →</a></div></section>
</main>
${renderFooter()}`;

  return renderBase({
    title: "Hakkımızda — llinktr.com | Bağımsız & %100 Ücretsiz Dijital Kimlik Platformu",
    canonicalUrl: `${baseUrl}/hakkimizda`,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/css/content-pages.css?v=2">`,
    body,
  });
}

export function renderContactPage({ currentUser, baseUrl }) {
  const body = `${renderNavbar(currentUser)}
<main class="page-shell" style="max-width:780px;">
  ${renderSubnav("/iletisim")}
  <section class="page-hero"><span class="badge badge-lime">llinktr Destek &amp; İş Birliği</span><h1>Bize Ulaşın</h1><p>Aşağıdan konuyu seçip mesajınızı bırakın; talebiniz doğrudan ekibimizin gelen kutusuna iletilir.</p></section>
  <section style="background:var(--surface); border:1px solid var(--border); border-radius:20px; padding:26px;">
    <div id="contact-alert" class="alert hidden"></div>
    <form id="contact-form">
      <div class="inline-grid-2">
        <div class="field"><label for="c-name">Ad Soyad</label><input id="c-name" class="input" type="text" required minlength="2" maxlength="80" placeholder="Adınız Soyadınız"></div>
        <div class="field"><label for="c-email">E-posta</label><input id="c-email" class="input" type="email" required maxlength="120" placeholder="ad@ornek.com"></div>
      </div>
      <div class="field">
        <label>Görüşmek İstediğiniz Konu</label>
        <input id="c-subject" type="hidden" value="Genel Destek">
        <div id="c-topic-bar" class="contact-topic-bar" role="radiogroup" aria-label="Konu Seçimi">
          <button type="button" class="contact-topic-pill active" data-topic-val="Genel Destek">Genel Destek</button>
          <button type="button" class="contact-topic-pill" data-topic-val="Teknik Hata Bildirimi">Teknik Hata Bildirimi</button>
          <button type="button" class="contact-topic-pill" data-topic-val="Tema &amp; Özellik Önerisi">Tema &amp; Özellik Önerisi</button>
          <button type="button" class="contact-topic-pill" data-topic-val="Hesap / Giriş Sorunu">Hesap / Giriş Sorunu</button>
          <button type="button" class="contact-topic-pill" data-topic-val="İş Birliği &amp; Kurumsal">İş Birliği &amp; Kurumsal</button>
          <button type="button" class="contact-topic-pill" data-topic-val="__other__">Diğer</button>
        </div>
      </div>
      <div id="c-custom-subject-wrap" class="field hidden"><label for="c-custom-subject">Özel Konu Başlığı</label><input id="c-custom-subject" class="input" type="text" maxlength="120" placeholder="Konu başlığınızı kısaca yazın..."></div>
      <div class="field"><label for="c-message">Mesajınız</label><textarea id="c-message" class="textarea" required minlength="8" maxlength="2000" placeholder="Yaşadığınız durumu veya talebinizi detaylarıyla yazın..."></textarea></div>
      <button type="submit" class="btn btn-primary" style="width:100%;">Mesajı Gönder</button>
    </form>
  </section>
</main>
${renderFooter()}`;

  return renderBase({
    title: "İletişim — llinktr.com Destek & İş Birliği",
    canonicalUrl: `${baseUrl}/iletisim`,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/css/content-pages.css?v=2">`,
    body,
    scripts: `<script src="/static/js/contact.js?v=2" defer></script>`,
  });
}

export function renderLegalPage({ currentUser, doc, path, baseUrl }) {
  const body = `${renderNavbar(currentUser)}
<main class="page-shell" style="max-width:860px;">
  ${renderSubnav(path)}
  <article style="background:var(--surface); border:1px solid var(--border); border-radius:22px; padding:30px;">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;"><span class="badge badge-lime">${esc(doc.eyebrow)}</span><span style="font-size:0.8rem; color:var(--text-muted);">Son güncelleme: ${esc(doc.updated_at)}</span></div>
    <h1 style="margin:0 0 10px; font-size:clamp(1.6rem, 3vw, 2.2rem); letter-spacing:-0.025em;">${esc(doc.title)}</h1>
    <p style="margin:0 0 26px; color:var(--text-muted); font-size:0.98rem; line-height:1.65;">${esc(doc.summary)}</p>
    ${doc.sections
      .map(
        (s) =>
          `<section style="margin-bottom:22px; padding-top:18px; border-top:1px solid var(--border);"><h2 style="font-size:1.12rem; color:var(--lime); margin:0 0 8px;">${esc(s.heading)}</h2><p style="margin:0; color:#cbd5e1; line-height:1.72;">${esc(s.body)}</p></section>`
      )
      .join("")}
    <div style="margin-top:26px; padding-top:20px; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;"><strong>Kendi llinktr sayfanızı saniyeler içinde yayınlayın.</strong><div style="display:flex; gap:10px;"><a class="btn btn-outline btn-sm" href="/iletisim">Bize Ulaşın</a><a class="btn btn-primary btn-sm" href="/kayit">Ücretsiz Başla →</a></div></div>
  </article>
</main>
${renderFooter()}`;

  return renderBase({
    title: `${doc.title} — llinktr.com`,
    metaDesc: doc.summary,
    canonicalUrl: `${baseUrl}${path}`,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/css/content-pages.css?v=2">`,
    body,
  });
}

export function renderQrToolsPage({ currentUser, baseUrl }) {
  const body = `${renderNavbar(currentUser)}
<main class="page-shell">
  ${renderSubnav("/qr")}
  <section class="page-hero"><span class="badge badge-lime">llinktr Araçlar · Filigransız</span><h1>Özel Renkli Vektörel QR Stüdyo</h1><p>Bio sayfaların, Wi-Fi, menü veya mağazan için sınırsız ölçeklenebilir SVG QR kod oluştur.</p></section>
  <div class="two-col">
    <section style="background:var(--surface); border:1px solid var(--border); border-radius:20px; padding:22px;">
      <form id="qr-studio-form">
        <div class="field"><label for="qr-text">URL veya Metin</label><input id="qr-text" class="input" type="text" value="https://llinktr.com/@selin" required maxlength="500"></div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;"><div class="field"><label for="qr-dark">QR Modül Rengi</label><input id="qr-dark" class="input" type="color" value="#07090C" style="height:44px; padding:4px;"></div><div class="field"><label for="qr-light">Arka Plan Rengi</label><input id="qr-light" class="input" type="color" value="#D6FF00" style="height:44px; padding:4px;"></div></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">QR Kodu Güncelle</button>
      </form>
    </section>
    <section style="background:var(--surface); border:1px solid var(--border); border-radius:20px; padding:22px; text-align:center;">
      <img id="qr-preview-img" src="/api/public/qr.svg?text=https%3A%2F%2Fllinktr.com%2F%40selin&dark=%2307090C&light=%23D6FF00" width="230" height="230" alt="QR Önizleme" style="width:230px; height:230px; margin:0 auto 16px; border-radius:18px; border:1px solid var(--border); background:#fff; padding:8px;">
      <a id="qr-download-btn" class="btn btn-primary" href="/api/public/qr.svg?text=https%3A%2F%2Fllinktr.com%2F%40selin&dark=%2307090C&light=%23D6FF00&download=1">Vektörel SVG İndir</a>
    </section>
  </div>
</main>
${renderFooter()}
<script id="tools-bootstrap" type="application/json">${safeJson({ mode: "qr" })}</script>`;

  return renderBase({
    title: "Ücretsiz SVG QR Kod Stüdyosu — llinktr",
    canonicalUrl: `${baseUrl}/qr`,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/css/content-pages.css?v=2">`,
    body,
    scripts: `<script src="/static/js/tools.js" defer></script>`,
  });
}

export function renderShortenerToolsPage({ currentUser, csrfToken, baseUrl }) {
  const body = `${renderNavbar(currentUser)}
<main class="page-shell">
  ${renderSubnav("/kisaltici")}
  <section class="page-hero"><span class="badge badge-lime">llinktr Araçlar · %100 Ücretsiz</span><h1>Akıllı Link Kısaltıcı</h1><p>Uzun URL’lerini akılda kalıcı kısa bağlantılara dönüştür ve tıklama sayılarını gerçek zamanlı takip et.</p></section>
  <div class="two-col">
    <section class="studio-card" style="background:var(--surface); border:1px solid var(--border); border-radius:20px; padding:22px;">
      <h2 style="margin-top:0; font-size:1.12rem;">Yeni Kısa Link Oluştur</h2>
      <form id="shortener-form">
        <div class="field"><label for="sh-url">Hedef Uzun URL</label><input id="sh-url" class="input" type="url" required placeholder="https://www.trendyol.com/magaza/..."></div>
        <div class="field"><label for="sh-code">Özel Kısa Kod (İsteğe bağlı)</label><input id="sh-code" class="input" type="text" maxlength="24" placeholder="orn-kampanya2026"></div>
        <div class="field"><label for="sh-title">Not / Başlık (İsteğe bağlı)</label><input id="sh-title" class="input" type="text" maxlength="100" placeholder="Instagram Hikaye Linki"></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">Kısa Link Oluştur</button>
      </form>
      <div id="shortener-result" class="alert alert-info hidden" style="margin-top:16px; margin-bottom:0;"></div>
    </section>
    <section class="studio-card" style="background:var(--surface); border:1px solid var(--border); border-radius:20px; padding:22px;">
      <h2 style="margin-top:0; font-size:1.12rem;">Kısa Linklerim</h2>
      ${!currentUser ? `<p style="color:var(--text-muted); font-size:0.9rem;">Kısa linklerini kaydetmek ve tıklama istatistiklerini izlemek için <a href="/giris" style="color:var(--lime); font-weight:700;">giriş yap</a>.</p>` : ""}
      <div id="short-links-list" style="display:flex; flex-direction:column; gap:10px;"></div>
    </section>
  </div>
</main>
${renderFooter()}
<script id="tools-bootstrap" type="application/json">${safeJson({ csrf_token: csrfToken || "", mode: "shortener" })}</script>`;

  return renderBase({
    title: "Ücretsiz Link Kısaltıcı — llinktr",
    canonicalUrl: `${baseUrl}/kisaltici`,
    baseUrl,
    headExtra: `<link rel="stylesheet" href="/static/css/content-pages.css?v=2">`,
    body,
    scripts: `<script src="/static/js/tools.js" defer></script>`,
  });
}

export function renderAdminLoginPage({ baseUrl }) {
  const body = `${renderNavbar(null)}
<main class="auth-shell">
  <section class="auth-card">
    <span class="badge badge-lime" style="margin-bottom:10px;">Korumalı Süper Admin Kapısı (/admin31)</span>
    <h1>Admin31 Girişi</h1>
    <p class="auth-subtitle">llinktr.com yönetim konsoluna erişmek için yönetici hesabıyla giriş yapın.</p>
    <div id="admin31-alert" class="alert alert-error hidden"></div>
    <form id="admin31-login-form">
      <div class="field"><label for="a31-ident">Yönetici E-posta veya Kullanıcı Adı</label><input id="a31-ident" class="input" type="text" required placeholder="E-posta adresiniz veya kullanıcı adınız"></div>
      <div class="field"><label for="a31-pass">Yönetici Parolası</label><input id="a31-pass" class="input" type="password" required placeholder="••••••••"></div>
      <button type="submit" class="btn btn-primary" style="width:100%;">Admin31 Konsoluna Gir</button>
    </form>
  </section>
</main>`;

  return renderBase({
    title: "Admin31 Girişi — llinktr",
    baseUrl,
    seoRobots: "noindex, nofollow",
    body,
    scripts: `<script src="/static/js/admin31-login.js" defer></script>`,
  });
}

export function renderAdminConsolePage({ currentUser, csrfToken, activeNav, pageTitle, baseUrl }) {
  const navs = [
    ["overview", "/admin31", "Analiz &amp; Harita"],
    ["users", "/admin31/kullanicilar", "Kullanıcılar"],
    ["pages", "/admin31/sayfalar", "Bio-Link Sayfaları"],
    ["themes", "/admin31/temalar", "Tema Stüdyosu"],
    ["home", "/admin31/anasayfa", "Ana Sayfa CMS"],
    ["content", "/admin31/icerik", "Blog &amp; Yardım"],
    ["tools", "/admin31/araclar", "Kısa Link &amp; Formlar"],
    ["logs", "/admin31/loglar", "Denetim Kayıtları"],
  ]
    .map(
      ([k, href, label]) =>
        `<a class="admin-nav-link ${activeNav === k ? "active" : ""}" href="${href}">${label}</a>`
    )
    .join("");

  const body = `<div class="admin-shell">
  <aside class="admin-sidebar">
    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:4px 6px;"><a href="/admin31" class="brand"><img src="/static/assets/brand/logo.png" alt="llinktr" style="height:24px;"></a><span class="badge badge-lime">Admin31</span></div>
    <nav class="admin-nav" aria-label="Admin31 Alt Menüler">${navs}</nav>
    <div style="display:flex; flex-direction:column; gap:8px; border-top:1px solid var(--border); padding-top:12px;">
      <div style="font-size:0.78rem; color:var(--text-muted); padding:0 4px;">${esc(currentUser.email)}</div>
      <a class="btn btn-outline btn-sm" href="/">Vitrine Dön</a>
      <a class="btn btn-outline btn-sm" href="/panel">Üye Hub’ım</a>
      <button type="button" id="a31-logout-btn" class="btn btn-danger btn-sm">Güvenli Çıkış</button>
    </div>
  </aside>
  <main class="admin-main">
    <div class="admin-head"><div><span class="badge badge-lime">llinktr.com · Süper Admin31</span><h1>${esc(pageTitle)}</h1></div></div>
    <div id="admin31-root"></div>
  </main>
</div>
<script id="admin31-bootstrap" type="application/json">${safeJson({
    csrf_token: csrfToken,
    active_nav: activeNav,
    current_user_id: currentUser.id,
  })}</script>`;

  return renderBase({
    title: `${pageTitle} — Admin31 · llinktr`,
    baseUrl,
    seoRobots: "noindex, nofollow",
    headExtra: `<link rel="stylesheet" href="/static/css/admin31.css?v=6">`,
    body,
    scripts: `<script src="/static/js/admin31.js?v=7" defer></script>`,
  });
}

export function renderNotFoundPage({ slug, currentUser = null, baseUrl }) {
  const body = `${renderNavbar(currentUser)}
<main class="auth-shell">
  <div class="auth-card" style="text-align:center;">
    <h1>/@${esc(slug)} Bulunamadı</h1>
    <p class="auth-subtitle">Bu adres henüz alınmamış veya şu anda yayında değil. Dilersen hemen ücretsiz sahiplenebilirsin.</p>
    <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
      <a class="btn btn-primary" href="/kayit?slug=${encodeURIComponent(slug)}">Adresi Al</a>
      <a class="btn btn-outline" href="/">Ana Sayfa</a>
    </div>
  </div>
</main>`;

  return renderBase({
    title: "Sayfa Bulunamadı — llinktr",
    baseUrl,
    seoRobots: "noindex, nofollow",
    body,
  });
}

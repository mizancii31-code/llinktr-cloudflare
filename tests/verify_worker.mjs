/**
 * End-to-End verification suite for llinktr.com Cloudflare Worker + D1.
 * Tests SSR routes, static assets, SVG QR, auth + CSRF + IDOR, page/block CRUD,
 * 250 KB Data URL media upload, click tracking, and Admin31 console APIs.
 */

const BASE = process.env.BASE_URL || "http://127.0.0.1:8787";

class CookieJar {
  constructor() {
    this.map = new Map();
  }
  capture(res) {
    const rawList = typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : (res.headers.get("set-cookie") ? [res.headers.get("set-cookie")] : []);
    for (const raw of rawList) {
      const nv = String(raw).split(";")[0];
      const idx = nv.indexOf("=");
      if (idx <= 0) continue;
      const k = nv.slice(0, idx).trim();
      const v = nv.slice(idx + 1).trim();
      if (!v) this.map.delete(k);
      else this.map.set(k, v);
    }
  }
  header() {
    return Array.from(this.map.entries()).map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function req(path, { method = "GET", jar = null, csrf = "", body = null, rawHeaders = {} } = {}) {
  const headers = { ...rawHeaders };
  if (jar && jar.header()) headers["Cookie"] = jar.header();
  if (csrf) headers["X-CSRF-Token"] = csrf;
  let finalBody = body;
  if (body && !(body instanceof FormData) && typeof body === "object") {
    headers["Content-Type"] = "application/json";
    finalBody = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: finalBody,
    redirect: "manual",
  });
  if (jar) jar.capture(res);
  return res;
}

async function run() {
  console.log(`Testing llinktr-cloudflare against ${BASE}...`);

  // 1. Health & SSR pages
  const ssrChecks = [
    ["/health", 200, '"status":"ok"'],
    ["/", 200, "sektor-vitrin"],
    ["/", 200, "Sektörel Örnek Profiller"],
    ["/@llinktr", 200, "c9Wg6Cb_YlU"],
    ["/@selin", 200, "logo-selin-butik.jpg"],
    ["/@selin", 200, "fQc0hJfkYUQ"],
    ["/@kaan-dev", 200, "logo-kaan-dev.jpg"],
    ["/@kaan-dev", 200, "DHjqpvDnNGE"],
    ["/@roastlab", 200, "logo-roastlab.jpg"],
    ["/@roastlab", 200, "ll-leaflet-map"],
    ["/@mera-sofra", 200, "logo-mera-sofra.jpg"],
    ["/@mera-sofra", 200, "Mera Sofra &amp; Bistro"],
    ["/hakkimizda", 200, "llinktr.com"],
    ["/blog", 200, "blog-card"],
    ["/yardim", 200, "?v=8"],
    ["/iletisim", 200, "contact-topic-bar"],
    ["/qr", 200, "qr-preview-img"],
    ["/kisaltici", 200, "shortener-form"],
    ["/robots.txt", 200, "Sitemap:"],
    ["/sitemap.xml", 200, "<urlset"],
    ["/@llinktr/qr.svg", 200, "<svg"],
    ["/static/assets/logos/phone.png", 200, ""],
    ["/static/assets/logos/location.svg", 200, "<svg"],
    ["/static/assets/images/logo-mera-sofra.jpg", 200, ""],
    ["/static/assets/themes/bg-marble.jpg", 200, ""],
  ];

  for (const [path, expectedStatus, needle] of ssrChecks) {
    const res = await req(path);
    assert(res.status === expectedStatus, `${path} status=${res.status}, expected=${expectedStatus}`);
    if (needle) {
      const text = await res.text();
      assert(text.includes(needle), `${path} missing expected content: ${needle}`);
      if (path.startsWith("/@")) {
        assert(!text.includes("M7lc1UVf-VE") && !text.includes("aqz-KE-bpKQ"), `${path} still contains legacy test video ID!`);
      }
    } else {
      await res.arrayBuffer();
    }
    console.log(`  [PASS] GET ${path} (${res.status})`);
  }

  // 2. Register user + Auth + CSRF enforcement
  const jarUser = new CookieJar();
  const suffix = Math.random().toString(36).slice(2, 8);
  const regRes = await req("/api/auth/register", {
    method: "POST",
    jar: jarUser,
    body: {
      username: `cfuser_${suffix}`,
      email: `cfuser_${suffix}@example.com`,
      full_name: "CF Test Kullanıcı",
      initial_slug: `cfpage-${suffix}`,
      password: "Password!123",
    },
  });
  assert(regRes.status === 200, `register status=${regRes.status}`);
  const regData = await regRes.json();
  const userCsrf = regData.csrf_token;
  assert(Boolean(userCsrf), "Missing csrf_token after register");
  console.log(`  [PASS] POST /api/auth/register -> user & CSRF cookie active`);

  // Verify CSRF rejection when missing header
  const noCsrfRes = await req("/api/pages", {
    method: "POST",
    jar: jarUser,
    body: { slug: `nocsrf-${suffix}`, title: "No CSRF" },
  });
  assert(noCsrfRes.status === 403, `Missing CSRF expected 403, got ${noCsrfRes.status}`);
  console.log(`  [PASS] Missing X-CSRF-Token rejected with 403`);

  // 3. Page CRUD & IDOR protection
  const listRes = await req("/api/pages", { jar: jarUser, csrf: userCsrf });
  assert(listRes.status === 200, "GET /api/pages failed");
  const listData = await listRes.json();
  assert(listData.pages.length === 1, `Expected 1 initial page, got ${listData.pages.length}`);
  const pageId = listData.pages[0].id;

  // IDOR check: user cannot read Admin's page id=1 (owned by llinktr/selin)
  const idorRes = await req("/api/pages/1", { jar: jarUser, csrf: userCsrf });
  assert(idorRes.status === 404, `IDOR check expected 404, got ${idorRes.status}`);
  console.log(`  [PASS] IDOR GET /api/pages/1 blocked with 404`);

  // Appearance PATCH regression check: header_style & bg_effect
  const patchStyleRes = await req(`/api/pages/${pageId}`, {
    method: "PATCH",
    jar: jarUser,
    csrf: userCsrf,
    body: { header_style: "fade_banner", bg_effect: "rain" },
  });
  assert(patchStyleRes.status === 200, `PATCH header_style/bg_effect expected 200, got ${patchStyleRes.status}`);
  const patchStyleJson = await patchStyleRes.json();
  assert(patchStyleJson.page?.header_style === "fade_banner", "header_style did not persist");
  assert(patchStyleJson.page?.bg_effect === "rain", "bg_effect did not persist");
  console.log(`  [PASS] PATCH /api/pages/${pageId} header_style=fade_banner & bg_effect=rain (200)`);

  // 4. Create Multi-Pin Map Block, Empty Divider, Update & Delete Block
  const addDivRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "divider",
      title: "",
      subtitle: "",
      url: "",
      size: "full",
      config: { line_style: "gradient", thickness: 3, color: "#D6FF00" },
    },
  });
  assert(addDivRes.status === 201, `divider create status=${addDivRes.status}`);
  const divBlock = (await addDivRes.json()).block;
  assert(divBlock.title === "", `divider empty title mutated to '${divBlock.title}'`);

  const addBtnRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "button",
      title: "Kampanya Linki",
      subtitle: "Yeni sezon",
      url: "https://llinktr.com/kampanya",
      size: "full",
      config: { highlight: true, badge: "Yeni" },
    },
  });
  assert(addBtnRes.status === 201, `button create status=${addBtnRes.status}`);
  const btnBlock = (await addBtnRes.json()).block;

  const dupRes = await req(`/api/pages/${pageId}/blocks/${btnBlock.id}/duplicate`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
  });
  assert(dupRes.status === 201 || dupRes.status === 200, `duplicate block expected 201/200, got ${dupRes.status}`);

  const noneDivRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "divider",
      title: "",
      size: "full",
      config: { line_style: "none", thickness: 2 },
    },
  });
  assert(noneDivRes.status === 201, `invisible spacer divider expected 201, got ${noneDivRes.status}`);

  // Click tracking via /r/:id (302) + social-click
  const redirRes = await req(`/r/${btnBlock.id}`);
  assert(redirRes.status === 302, `/r/${btnBlock.id} expected 302, got ${redirRes.status}`);
  assert(redirRes.headers.get("location") === "https://llinktr.com/kampanya", "Unexpected redirect location");

  const scRes = await req(`/api/public/pages/${pageId}/social-click`, { method: "POST" });
  assert(scRes.status === 200, "social-click failed");
  console.log(`  [PASS] Block CRUD + duplicate + /r/:id (302) + social-click tracked`);

  // 5. Media Upload (<=250 KB Data URL support in D1 + oversize >250 KB reject)
  const validPngB64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
  const validPngBytes = Buffer.from(validPngB64, "base64");
  const formOk = new FormData();
  formOk.append("file", new Blob([validPngBytes], { type: "image/png" }), "tiny.png");
  const upOkRes = await req("/api/media/upload", { method: "POST", jar: jarUser, csrf: userCsrf, body: formOk });
  assert(upOkRes.status === 200, `upload valid tiny PNG status=${upOkRes.status}`);
  const upOkJson = await upOkRes.json();
  assert(String(upOkJson.url || "").startsWith("data:image/png;base64,"), "Expected Data URL from upload");

  // Oversized > 250 KB raw file must be rejected with 400 (browser shrinks larger images to <=250 KB before sending)
  const bigBytes = new Uint8Array(260 * 1024);
  bigBytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
  const formBig = new FormData();
  formBig.append("file", new Blob([bigBytes], { type: "image/png" }), "big.png");
  const upBigRes = await req("/api/media/upload", { method: "POST", jar: jarUser, csrf: userCsrf, body: formBig });
  assert(upBigRes.status === 400, `oversize >250 KB upload expected 400, got ${upBigRes.status}`);
  console.log(`  [PASS] Media Upload (<=250 KB Data URL stored in D1, >250 KB raw rejected with 400)`);

  // 6. Admin31 Login & Analytics API
  const jarAdmin = new CookieJar();
  const aLoginRes = await req("/api/admin31/login", {
    method: "POST",
    jar: jarAdmin,
    body: {
      identifier: process.env.ADMIN_IDENT || "mizancii31@gmail.com",
      password: process.env.ADMIN_PASSWORD || "admin3131",
    },
  });
  assert(aLoginRes.status === 200, `admin31 login status=${aLoginRes.status}`);
  const aLoginJson = await aLoginRes.json();
  const adminCsrf = aLoginJson.csrf_token;

  const aStatsRes = await req("/api/admin31/analytics?preset=7d", { jar: jarAdmin, csrf: adminCsrf });
  assert(aStatsRes.status === 200, `admin31 analytics status=${aStatsRes.status}`);
  const aStats = await aStatsRes.json();
  assert(Number(aStats.kpis?.total_pages || 0) >= 5, "Expected >= 5 total pages in analytics");
  console.log(`  [PASS] Admin31 login + analytics API (total_pages=${aStats.kpis.total_pages}, total_clicks=${aStats.kpis.total_clicks})`);

  // 7. Public Floating Controls (Report + Bottom-Right Scroll) & Post-Signup Email/Gmail Change
  const pubHtmlRes = await req("/@llinktr");
  assert(pubHtmlRes.status === 200, "GET /@llinktr failed");
  const pubHtml = await pubHtmlRes.text();
  for (const marker of ['id="pub-scroll-up"', 'id="pub-scroll-down"', 'id="pub-report-open"', "Bu linki ihbar et"]) {
    assert(pubHtml.includes(marker), `Public profile /@llinktr missing marker: ${marker}`);
  }
  console.log(`  [PASS] /@llinktr floating bottom-right scroll & bottom-left report UI rendered`);

  const reportRes = await req("/api/public/report-page", {
    method: "POST",
    body: {
      slug: `cfpage-${suffix}`,
      reason: "Spam / Yanıltıcı İçerik",
      details: "Otomatik güvenlik ihbar testi.",
      reporter_email: `ihbar_${suffix}@gmail.com`,
    },
  });
  assert(reportRes.status === 200, `POST /api/public/report-page status=${reportRes.status}`);
  console.log(`  [PASS] POST /api/public/report-page saved report (200)`);

  const badEmailRes = await req("/api/auth/profile", {
    method: "PATCH",
    jar: jarUser,
    csrf: userCsrf,
    body: { email: `cfuser_new_${suffix}@gmail.com` },
  });
  assert(badEmailRes.status === 400, `Email change without password expected 400, got ${badEmailRes.status}`);

  const newGmail = `cfuser_new_${suffix}@gmail.com`;
  const okEmailRes = await req("/api/auth/profile", {
    method: "PATCH",
    jar: jarUser,
    csrf: userCsrf,
    body: { email: newGmail, current_password: "Password!123" },
  });
  assert(okEmailRes.status === 200, `Email change with password expected 200, got ${okEmailRes.status}`);
  const okEmailJson = await okEmailRes.json();
  assert(okEmailJson.user?.email === newGmail, `Expected updated email ${newGmail}, got ${okEmailJson.user?.email}`);

  const loginNewEmailRes = await req("/api/auth/login", {
    method: "POST",
    jar: new CookieJar(),
    body: { identifier: newGmail, password: "Password!123" },
  });
  assert(loginNewEmailRes.status === 200, `Login with new Gmail expected 200, got ${loginNewEmailRes.status}`);
  console.log(`  [PASS] Self-service Gmail change + re-login verified`);

  const createdUserId = okEmailJson.user?.id || regData.user?.id;
  assert(Boolean(createdUserId), "Missing created user id in profile/register response");
  const adminGmail = `cfuser_admin_${suffix}@gmail.com`;
  const admEmailRes = await req(`/api/admin31/users/${createdUserId}`, {
    method: "PATCH",
    jar: jarAdmin,
    csrf: adminCsrf,
    body: { email: adminGmail },
  });
  assert(admEmailRes.status === 200, `Admin email update expected 200, got ${admEmailRes.status}`);
  console.log(`  [PASS] Admin31 user email/Gmail override verified (${adminGmail})`);

  // 8. Upgraded Multi-Line Description Block ("Açıklama & Başlık Kartı") + Theme/Font Override Propagation
  const emptyTextRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: { block_type: "text", title: "", subtitle: "", config: { align: "center", text_size: "md" } },
  });
  assert(emptyTextRes.status === 400, `Empty text block expected 400, got ${emptyTextRes.status}`);

  const multiTextRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "text",
      title: "Örnek İşletme",
      subtitle: "Çalışma Saatleri: 09:00 - 18:00\n\nMerkez Ofis: İstanbul\n\nİletişim: ornekmarka",
      config: { align: "center", text_size: "md" },
    },
  });
  assert(multiTextRes.status === 201, `Multi-line text block expected 201, got ${multiTextRes.status}`);
  const multiTextJson = await multiTextRes.json();
  assert(multiTextJson.block?.subtitle?.includes("\n"), "Line breaks lost in text block subtitle");

  const descOnlyRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "text",
      title: "",
      subtitle: "Sadece açıklama satırı (başlıksız)",
      config: { align: "left", text_size: "lg" },
    },
  });
  assert(descOnlyRes.status === 201, `Description-only text block expected 201, got ${descOnlyRes.status}: ${descOnlyRes.status !== 201 ? await descOnlyRes.text() : ""}`);

  // 9. New Features: Location social icon, Logo block, Instagram Embed/Image Showcase, No 'Beni yakından tanıyın', Contact without extra big phone icon
  const locRowRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "social_row",
      title: "",
      config: {
        style: "glass",
        size: "md",
        items: [
          { platform: "instagram", url: "https://instagram.com/ornek" },
          { platform: "location", url: "Kadıköy İstanbul" },
        ],
      },
    },
  });
  assert(locRowRes.status === 201, `social_row with location expected 201, got ${locRowRes.status}`);

  const logoBlockRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "logo",
      title: "Örnek Marka Logosu",
      subtitle: "Yetkili Satıcı",
      url: "https://example.com",
      config: { image_url: "/static/assets/images/avatar-selin.jpg", logo_size: "md", logo_shape: "circle", logo_fit: "cover", title_size: "lg" },
    },
  });
  assert(logoBlockRes.status === 201, `logo block expected 201, got ${logoBlockRes.status}`);

  const headBlockRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "header",
      title: "Öne Çıkan Koleksiyon",
      subtitle: "Yeni Sezon",
      config: { heading_size: "xl", align: "center", tone: "text", uppercase: false },
    },
  });
  assert(headBlockRes.status === 201, `header block expected 201, got ${headBlockRes.status}`);

  const igEmbedRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "social",
      title: "Instagram Vitrinim",
      url: "https://www.instagram.com/ornekmarka",
      config: {
        platform: "instagram",
        ig_preview_mode: "embed",
        ig_post_url: "https://www.instagram.com/p/Cx12345AbCd/",
      },
    },
  });
  assert(igEmbedRes.status === 201, `Instagram embed social block expected 201, got ${igEmbedRes.status}`);

  const igImgRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "social",
      title: "Instagram Görselli Link",
      url: "https://www.instagram.com/ornekmarka",
      config: {
        platform: "instagram",
        ig_preview_mode: "image",
        ig_image_url: "/static/assets/images/showcase-creator.jpg",
      },
    },
  });
  assert(igImgRes.status === 201, `Instagram image social block expected 201, got ${igImgRes.status}`);

  const contactRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "contact",
      title: "İletişim",
      config: { phone: "+905550001122", address: "Merkez Mah. No:1" },
    },
  });
  assert(contactRes.status === 201, `Contact block expected 201, got ${contactRes.status}`);

  const themeOvRes = await req(`/api/pages/${pageId}`, {
    method: "PATCH",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      is_published: true,
      card_bg_override: "#3B2B23",
      text_color: "#F3EDE6",
      font_pair: "editorial",
      button_radius: "pill",
    },
  });
  assert(themeOvRes.status === 200, `Theme/font override PATCH expected 200, got ${themeOvRes.status}`);

  const userPubRes = await req(`/@cfpage-${suffix}`);
  assert(userPubRes.status === 200, `Public /@cfpage-${suffix} status=${userPubRes.status}`);
  const userPubHtml = await userPubRes.text();
  assert(!userPubHtml.includes("Beni yakından tanıyın"), "Legacy 'Beni yakından tanıyın' subtitle still present!");
  assert(!userPubHtml.includes("bio-contact-icon"), "Redundant bio-contact-icon still rendered in contact block!");
  for (const needle of [
    "bio-text-card",
    "bio-text-align-center",
    "bio-text-body",
    "Örnek İşletme",
    "Sadece açıklama satırı (başlıksız)",
    "--bio-card: #3B2B23",
    "--bio-text: #F3EDE6",
    "--bio-muted: rgba(243, 237, 230, 0.84)",
    "Playfair Display",
    "bio-logo-block",
    "bio-logo-title-lg",
    "bio-head-size-xl",
    "bio-head-align-center",
    "bio-section-header-sub",
    "bio-divider-continuous",
    "bio-divider-none",
    "bio-ig-showcase-card",
    "https://www.instagram.com/p/Cx12345AbCd/embed/captioned/",
    "/static/assets/logos/location.svg",
  ]) {
    assert(userPubHtml.includes(needle), `Public page missing upgraded output: ${needle}`);
  }
  console.log(`  [PASS] Description card + Location icon + Logo block + Instagram embed/image + Contact & Theme verified`);

  // 10. Map Precision: !3d!4d Priority over Shifted @lat,lng, >160 Char URL Preservation, Real Geocoding, Manual Pin
  const longMapsUrl =
    "https://www.google.com/maps/place/Ornek+Magaza/@41.0200000,29.0100000,17z/data=!3m1!4b1!4m6!3m5!1s0x14cab9e7a7777c43:0x4c76cf3dcc8b330b!8m2!3d36.798451!4d36.519822!16s%2Fg%2F11c1234567";
  assert(longMapsUrl.length > 180, "Test URL must exceed old 160-char truncation cap");

  const mapRes1 = await req("/api/maps/resolve", {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: { query: longMapsUrl },
  });
  assert(mapRes1.status === 200, `/api/maps/resolve long URL status=${mapRes1.status}`);
  const mapJson1 = await mapRes1.json();
  assert(
    Math.abs(Number(mapJson1.location?.lat) - 36.798451) < 0.0001 && Math.abs(Number(mapJson1.location?.lng) - 36.519822) < 0.0001,
    `Expected exact !3d!4d pin (36.798451, 36.519822), got (${mapJson1.location?.lat}, ${mapJson1.location?.lng})`
  );

  const mapBlockRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "map",
      title: "Tam Pin Mağaza",
      config: {
        map_mode: "single",
        locations: [{ name: "Tam Pin Mağaza", query: longMapsUrl, color: "#EF4444" }],
      },
    },
  });
  assert(mapBlockRes.status === 201, `Map block create with long URL expected 201, got ${mapBlockRes.status}`);
  const mapBlockJson = await mapBlockRes.json();
  assert((mapBlockJson.block?.config?.query || "").length > 180, "Saved map query was truncated below 180 chars!");
  assert(
    Math.abs(Number(mapBlockJson.block?.config?.lat) - 36.798451) < 0.0001,
    `Saved map block used shifted viewport instead of !3d!4d: lat=${mapBlockJson.block?.config?.lat}`
  );

  const geoRes = await req("/api/maps/resolve", {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: { query: "Aktepe, Barbaros Caddesi, Hassa, Hatay" },
  });
  assert(geoRes.status === 200, `/api/maps/resolve geocode status=${geoRes.status}`);
  const geoJson = await geoRes.json();
  const gLat = Number(geoJson.location?.lat);
  const gLng = Number(geoJson.location?.lng);
  assert(
    geoJson.location?.source !== "city_preset" && gLat >= 36.68 && gLat <= 36.73 && gLng >= 36.45 && gLng <= 36.51,
    `Expected exact Aktepe Barbaros street coords (~36.704, 36.487) from real geocoder, got (${gLat}, ${gLng}) via ${geoJson.location?.source}`
  );

  const manualPinRes = await req(`/api/pages/${pageId}/blocks`, {
    method: "POST",
    jar: jarUser,
    csrf: userCsrf,
    body: {
      block_type: "map",
      title: "Manuel Pin Mağaza",
      config: {
        map_mode: "single",
        locations: [{ name: "Manuel Pin", query: "Hatay Merkez", color: "#3B82F6", pinned: true, lat: 36.799111, lng: 36.520222 }],
      },
    },
  });
  assert(manualPinRes.status === 201, `Manual pinned map expected 201, got ${manualPinRes.status}`);
  const manualJson = await manualPinRes.json();
  assert(
    Math.abs(Number(manualJson.block?.config?.lat) - 36.799111) < 0.0001 && Math.abs(Number(manualJson.block?.config?.lng) - 36.520222) < 0.0001,
    `Manual pin coordinates altered: (${manualJson.block?.config?.lat}, ${manualJson.block?.config?.lng})`
  );
  console.log(`  [PASS] Map precision (!3d!4d > @, >160 char URL, geocoder=${geoJson.location?.source} (${gLat}, ${gLng}), manual pin)`);

  console.log("ALL E2E CHECKS PASSED!");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

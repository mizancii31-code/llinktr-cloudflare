/**
 * Video (YouTube / Vimeo) & Map (Coordinates / Google Maps URL / Turkish City Presets)
 * parsers for Cloudflare Workers.
 */

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d{5,14}$/;
const COORD_PAIR_RE = /^\s*(-?\d{1,2}\.\d{3,10})\s*[,\s]\s*(-?\d{1,3}\.\d{3,10})\s*$/;
const MAPS_AT_COORD_RE = /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/;
const MAPS_EXACT_PIN_RE = /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/g;
const MAPS_EMBED_PIN_RE = /!2d(-?\d{1,3}\.\d+)!3d(-?\d{1,2}\.\d+)/g;
const HEX_PIN_RE = /^#[0-9a-fA-F]{6}$/;

const CITY_PRESETS = {
  "kadıköy": [40.9904, 29.0291],
  "kadikoy": [40.9904, 29.0291],
  "beşiktaş": [41.0422, 29.0067],
  "besiktas": [41.0422, 29.0067],
  "nişantaşı": [41.0493, 28.9942],
  "nisantasi": [41.0493, 28.9942],
  "taksim": [41.0369, 28.9851],
  "istanbul": [41.0082, 28.9784],
  "ankara": [39.9334, 32.8597],
  "izmir": [38.4237, 27.1428],
  "bursa": [40.1885, 29.0610],
  "antalya": [36.8969, 30.7133],
  "eskişehir": [39.7767, 30.5206],
  "eskisehir": [39.7767, 30.5206],
  "hassa": [36.7989, 36.5186],
  "aktepe": [36.7042, 36.4694],
  "hatay": [36.2023, 36.1613],
  "antakya": [36.2023, 36.1613],
  "iskenderun": [36.5872, 36.1735],
  "adana": [37.0000, 35.3213],
  "mersin": [36.8121, 34.6415],
  "gaziantep": [37.0662, 37.3833],
  "konya": [37.8746, 32.4932],
  "kayseri": [38.7312, 35.4787],
  "trabzon": [41.0015, 39.7178],
  "samsun": [41.2867, 36.3300],
  "diyarbakır": [37.9144, 40.2306],
  "diyarbakir": [37.9144, 40.2306],
  "muğla": [37.2153, 28.3636],
  "mugla": [37.2153, 28.3636],
  "bodrum": [37.0344, 27.4305],
  "çeşme": [38.3239, 26.3028],
  "cesme": [38.3239, 26.3028],
};

function validateCoords(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -85 || lat > 85 || lng < -180 || lng > 180) {
    throw new Error("Koordinat aralığı geçersiz.");
  }
  return [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
}

export function validatePinColor(raw, def = "#EF4444") {
  const v = String(raw || "").trim();
  return HEX_PIN_RE.test(v) ? v.toUpperCase() : def;
}

export function parseVideoEmbed(rawUrl) {
  let text = String(rawUrl || "").trim();
  if (!text) throw new Error("Video URL adresi boş olamaz.");
  if (!text.includes("://")) text = `https://${text}`;
  const lower = text.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
    throw new Error("Güvenlik nedeniyle bu video bağlantısı reddedildi.");
  }

  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    throw new Error("Geçerli bir YouTube veya Vimeo video bağlantısı girin.");
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  let videoId = "";

  if (["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) {
    if (host === "youtu.be") {
      videoId = parsed.pathname.replace(/^\/+/, "").split("/")[0];
    } else if (parsed.pathname === "/watch") {
      videoId = parsed.searchParams.get("v") || "";
    } else if (parsed.pathname.startsWith("/shorts/") || parsed.pathname.startsWith("/embed/") || parsed.pathname.startsWith("/live/")) {
      const segs = parsed.pathname.split("/").filter(Boolean);
      videoId = segs[1] || "";
    }
    if (!YT_ID_RE.test(videoId)) {
      throw new Error("Geçerli bir YouTube video linki girin (ör. https://www.youtube.com/watch?v=...).");
    }
    return {
      provider: "youtube",
      video_id: videoId,
      embed_url: `https://www.youtube.com/embed/${videoId}?rel=0&playsinline=1&modestbranding=1`,
      watch_url: `https://www.youtube.com/watch?v=${videoId}`,
    };
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const segs = parsed.pathname.split("/").filter(Boolean);
    videoId = host === "player.vimeo.com" && segs[0] === "video" ? (segs[1] || "") : (segs[segs.length - 1] || "");
    if (!VIMEO_ID_RE.test(videoId)) {
      throw new Error("Geçerli bir Vimeo video bağlantısı girin.");
    }
    return {
      provider: "vimeo",
      video_id: videoId,
      embed_url: `https://player.vimeo.com/video/${videoId}?playsinline=1`,
      watch_url: `https://vimeo.com/${videoId}`,
    };
  }

  throw new Error("Yalnızca YouTube ve Vimeo bağlantıları desteklenir.");
}

const ALLOWED_MAP_RESOLVE_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "g.co",
  "share.google",
  "maps.google.com",
  "www.google.com",
  "google.com",
  "www.google.com.tr",
  "google.com.tr",
  "consent.google.com",
  "maps.apple.com",
  "yandex.com.tr",
  "yandex.com",
  "www.openstreetmap.org",
  "openstreetmap.org",
]);

function isPublicHostname(host) {
  const h = String(host || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!h || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return false;
  if (h === "::1" || h.startsWith("fe80:") || h.startsWith("fc") || h.startsWith("fd")) return false;
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [, a, b] = ipv4.map(Number);
    if (a === 0 || a === 10 || a === 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
  }
  return true;
}

function tryValidateCoords(lat, lng) {
  try {
    return validateCoords(Number(lat), Number(lng));
  } catch {
    return null;
  }
}

export function extractCoordsFromTextOrUrl(rawText) {
  const text = String(rawText || "").trim();
  if (!text) return { coords: null, source: "", placeQuery: "" };

  const directM = text.match(COORD_PAIR_RE);
  if (directM) {
    const c = tryValidateCoords(directM[1], directM[2]);
    if (c) return { coords: c, source: "direct_coords", placeQuery: `${c[0]},${c[1]}` };
  }

  // 1. Google Maps exact pin (!3dLAT!4dLNG) - use LAST match in URL!
  let lastExact = null;
  for (const m of text.matchAll(MAPS_EXACT_PIN_RE)) {
    lastExact = m;
  }
  if (lastExact) {
    const c = tryValidateCoords(lastExact[1], lastExact[2]);
    if (c) return { coords: c, source: "exact_pin", placeQuery: "" };
  }

  // 2. Google Maps embed pin (!2dLNG!3dLAT)
  let lastEmbed = null;
  for (const m of text.matchAll(MAPS_EMBED_PIN_RE)) {
    lastEmbed = m;
  }
  if (lastEmbed) {
    const c = tryValidateCoords(lastEmbed[2], lastEmbed[1]);
    if (c) return { coords: c, source: "embed_pin", placeQuery: "" };
  }

  // 3. Explicit URL query params & OSM hash
  let parsedUrl = null;
  if (/^https?:\/\//i.test(text)) {
    try {
      parsedUrl = new URL(text);
    } catch {}
  }

  let extractedPlaceName = "";
  if (parsedUrl) {
    const hostLow = parsedUrl.hostname.toLowerCase();
    const isYandex = hostLow.includes("yandex.");
    for (const key of ["q", "query", "destination", "daddr", "sll", "center", "ll"]) {
      const val = parsedUrl.searchParams.get(key);
      if (!val) continue;
      const pm = val.match(COORD_PAIR_RE);
      if (pm) {
        const c = isYandex && key === "ll" ? tryValidateCoords(pm[2], pm[1]) : tryValidateCoords(pm[1], pm[2]);
        if (c) return { coords: c, source: "url_param", placeQuery: "" };
      }
      if ((key === "q" || key === "query") && !extractedPlaceName) {
        extractedPlaceName = val;
      }
    }
    const mlat = parsedUrl.searchParams.get("mlat");
    const mlon = parsedUrl.searchParams.get("mlon");
    if (mlat && mlon) {
      const c = tryValidateCoords(mlat, mlon);
      if (c) return { coords: c, source: "osm_param", placeQuery: "" };
    }
    const hashM = (parsedUrl.hash || "").match(/^#map=\d+\/(-?\d{1,2}\.\d+)\/(-?\d{1,3}\.\d+)/);
    if (hashM) {
      const c = tryValidateCoords(hashM[1], hashM[2]);
      if (c) return { coords: c, source: "osm_hash", placeQuery: "" };
    }
    const placeSeg = parsedUrl.pathname.match(/\/maps\/place\/([^/]+)/i);
    if (placeSeg && !extractedPlaceName) {
      try {
        extractedPlaceName = decodeURIComponent(placeSeg[1].replace(/\+/g, " "));
      } catch {
        extractedPlaceName = placeSeg[1].replace(/\+/g, " ");
      }
    }
  }

  // 4. Shifted viewport (@LAT,LNG) - fallback only
  const atM = text.match(MAPS_AT_COORD_RE);
  if (atM) {
    const c = tryValidateCoords(atM[1], atM[2]);
    if (c) return { coords: c, source: "viewport_at", placeQuery: extractedPlaceName };
  }

  return { coords: null, source: "", placeQuery: extractedPlaceName };
}

export async function resolveDeepMapUrl(rawUrl) {
  let current = String(rawUrl || "").trim();
  let parsed;
  try {
    parsed = new URL(current);
  } catch {
    return { resolvedUrl: current, exactCoords: null, placeName: "" };
  }
  const initHost = parsed.hostname.toLowerCase();
  if (!["http:", "https:"].includes(parsed.protocol) || !ALLOWED_MAP_RESOLVE_HOSTS.has(initHost) || !isPublicHostname(initHost)) {
    return { resolvedUrl: current, exactCoords: null, placeName: "" };
  }

  let bodySnippet = "";
  for (let hop = 0; hop < 8; hop++) {
    try {
      const uCur = new URL(current);
      if (!["http:", "https:"].includes(uCur.protocol) || !isPublicHostname(uCur.hostname)) {
        break;
      }
      if (uCur.hostname.toLowerCase() === "consent.google.com") {
        const cont = uCur.searchParams.get("continue");
        if (cont) {
          current = cont;
          continue;
        }
      }
      const resp = await fetch(current, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(4500),
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
          "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8",
        },
      });
      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get("location");
        try { await resp.body?.cancel(); } catch {}
        if (!loc) break;
        const nextUrl = new URL(loc, current);
        if (!["http:", "https:"].includes(nextUrl.protocol) || !isPublicHostname(nextUrl.hostname)) {
          break;
        }
        current = nextUrl.toString();
        continue;
      }
      const ctype = (resp.headers.get("content-type") || "").toLowerCase();
      if (ctype.includes("text/html")) {
        const rawHtml = await resp.text();
        bodySnippet = rawHtml.slice(0, 280000);
      } else {
        try { await resp.body?.cancel(); } catch {}
      }
      break;
    } catch {
      break;
    }
  }

  const fromUrl = extractCoordsFromTextOrUrl(current);
  let exactCoords = fromUrl.coords && fromUrl.source !== "viewport_at" ? fromUrl.coords : null;
  let placeName = fromUrl.placeQuery || "";

  if (bodySnippet) {
    // Check og:image / staticmap center pin or embedded !3d!4d inside HTML
    if (!exactCoords) {
      let lastPin = null;
      for (const m of bodySnippet.matchAll(MAPS_EXACT_PIN_RE)) {
        lastPin = m;
      }
      if (lastPin) {
        exactCoords = tryValidateCoords(lastPin[1], lastPin[2]);
      }
    }
    if (!exactCoords) {
      const staticM = bodySnippet.match(/maps\.google\.com\/maps\/api\/staticmap[^"']*?(?:center|markers)=[^"'&]*?(-?\d{1,2}\.\d+)(?:%2C|,)(-?\d{1,3}\.\d+)/i);
      if (staticM) {
        exactCoords = tryValidateCoords(staticM[1], staticM[2]);
      }
    }
    if (!exactCoords) {
      const canonM = bodySnippet.match(/https?:\/\/(?:www\.)?google\.com\/maps\/place\/[^"'\s<>]+/);
      if (canonM) {
        const cRes = extractCoordsFromTextOrUrl(canonM[0]);
        if (cRes.coords) exactCoords = cRes.coords;
        if (!placeName && cRes.placeQuery) placeName = cRes.placeQuery;
      }
    }
    if (!exactCoords && fromUrl.coords) {
      exactCoords = fromUrl.coords;
    }
  } else if (!exactCoords && fromUrl.coords) {
    exactCoords = fromUrl.coords;
  }

  return { resolvedUrl: current, exactCoords, placeName };
}

export async function resolveShortMapUrl(shortUrl) {
  const res = await resolveDeepMapUrl(shortUrl);
  return res.resolvedUrl;
}

async function fetchNominatim(query, countryFilter = "tr") {
  try {
    const qs = new URLSearchParams({
      format: "jsonv2",
      limit: "1",
      q: query,
      "accept-language": "tr",
    });
    if (countryFilter) qs.set("countrycodes", countryFilter);
    const resp = await fetch(`https://nominatim.openstreetmap.org/search?${qs.toString()}`, {
      signal: AbortSignal.timeout(4500),
      headers: {
        "User-Agent": "llinktr.com/1.0 (+https://llinktr-com.llinktr-cloudflare.workers.dev)",
        "Accept": "application/json",
      },
    });
    if (!resp.ok) return null;
    const rows = await resp.json();
    if (Array.isArray(rows) && rows[0] && rows[0].lat && rows[0].lon) {
      return tryValidateCoords(rows[0].lat, rows[0].lon);
    }
  } catch {}
  return null;
}

async function fetchPhoton(query) {
  try {
    const resp = await fetch(`https://photon.komoot.io/api/?limit=1&q=${encodeURIComponent(query)}`, {
      signal: AbortSignal.timeout(4500),
      headers: { "Accept": "application/json", "User-Agent": "llinktr.com/1.0" },
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const feat = data && Array.isArray(data.features) ? data.features[0] : null;
    const coords = feat && feat.geometry && Array.isArray(feat.geometry.coordinates) ? feat.geometry.coordinates : null;
    if (coords && coords.length >= 2) {
      return tryValidateCoords(coords[1], coords[0]);
    }
  } catch {}
  return null;
}

async function fetchArcgis(query, countryFilter = "TUR") {
  try {
    const qs = new URLSearchParams({
      f: "json",
      maxLocations: "1",
      SingleLine: query,
    });
    if (countryFilter) qs.set("countryCode", countryFilter);
    const resp = await fetch(`https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?${qs.toString()}`, {
      signal: AbortSignal.timeout(4000),
      headers: { "Accept": "application/json", "User-Agent": "llinktr.com/1.0" },
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const cand = data && Array.isArray(data.candidates) ? data.candidates[0] : null;
    if (cand && Number(cand.score || 0) >= 70 && cand.location && cand.location.y != null && cand.location.x != null) {
      return tryValidateCoords(cand.location.y, cand.location.x);
    }
  } catch {}
  return null;
}

export async function geocodeAddress(rawQuery) {
  const q = String(rawQuery || "").trim();
  if (!q || q.length < 2) return null;

  // 1. ArcGIS World Geocoder (fastest & handles exact Turkish street + building numbers)
  const arcTr = await fetchArcgis(q, "TUR");
  if (arcTr) return { coords: arcTr, source: "arcgis_tr" };

  // Strip Turkish building/door suffixes (no:127, D:144, daire 5, kat 2)
  const simplified = q
    .replace(/\b(?:no|d|daire|kat|apt|blok)\s*[:.]?\s*\d+[a-z0-9/-]*/gi, " ")
    .replace(/\b\d{5}\b/g, " ")
    .replace(/[,/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (simplified && simplified !== q) {
    const arcClean = await fetchArcgis(simplified, "TUR");
    if (arcClean) return { coords: arcClean, source: "arcgis_tr_clean" };
  }

  // 2. Photon (Komoot OpenStreetMap geocoder)
  const ph = await fetchPhoton(simplified || q);
  if (ph) return { coords: ph, source: "photon" };

  // 3. Nominatim TR / Global
  const nTr = await fetchNominatim(q, "tr") || (simplified && simplified !== q ? await fetchNominatim(simplified, "tr") : null);
  if (nTr) return { coords: nTr, source: "nominatim_tr" };

  const arcGlobal = await fetchArcgis(simplified || q, "");
  if (arcGlobal) return { coords: arcGlobal, source: "arcgis_global" };

  const nGl = await fetchNominatim(simplified || q, "");
  if (nGl) return { coords: nGl, source: "nominatim_global" };

  return null;
}

function buildMapResult(lat, lng, label, rawQuery, preservedExternalUrl, source) {
  const queryText = preservedExternalUrl ? `${lat},${lng}` : rawQuery;
  const encoded = encodeURIComponent(queryText);
  const coordQ = encodeURIComponent(`${lat},${lng}`);
  const externalUrl = preservedExternalUrl || `https://www.google.com/maps/search/?api=1&query=${encoded || coordQ}`;
  return {
    lat,
    lng,
    label,
    query: rawQuery,
    source,
    embed_url: `https://maps.google.com/maps?q=${coordQ}&t=&z=16&ie=UTF8&iwloc=&output=embed`,
    external_url: externalUrl,
  };
}

export async function resolveMapLocation(rawLocation, opts = {}) {
  const text = String(rawLocation || "").trim();
  if (!text) throw new Error("Konum, koordinat (enlem,boylam), Google Haritalar linki veya adres girin.");
  const lowered = text.toLowerCase();
  if (lowered.startsWith("javascript:") || lowered.startsWith("data:") || lowered.startsWith("vbscript:")) {
    throw new Error("Güvenlik nedeniyle bu harita adresi reddedildi.");
  }

  const isUrl = /^https?:\/\//i.test(text);
  const safeExternalUrl = isUrl ? text.slice(0, 600) : "";

  // Honor explicit manual map pin drag
  if (opts.pinned === true && opts.lat != null && opts.lng != null) {
    const manualC = tryValidateCoords(opts.lat, opts.lng);
    if (manualC) {
      return buildMapResult(manualC[0], manualC[1], String(opts.label || text).slice(0, 80), text.slice(0, 600), safeExternalUrl, "manual_pin");
    }
  }

  const firstPass = extractCoordsFromTextOrUrl(text);
  // If we immediately got an exact coordinate (direct input, !3d!4d pin, !2d!3d embed, explicit param, OSM hash) — done!
  if (firstPass.coords && firstPass.source !== "viewport_at") {
    return buildMapResult(firstPass.coords[0], firstPass.coords[1], firstPass.placeQuery || text.slice(0, 80), text.slice(0, 600), safeExternalUrl, firstPass.source);
  }

  // Deep URL resolution (handles short links AND long Google URLs that only had shifted @lat,lng viewport)
  let searchName = firstPass.placeQuery || (isUrl ? "" : text);
  let fallbackViewportCoords = firstPass.coords;
  let resolvedExternal = safeExternalUrl;

  if (isUrl) {
    const deep = await resolveDeepMapUrl(text);
    if (deep.resolvedUrl && /^https?:\/\//i.test(deep.resolvedUrl)) {
      resolvedExternal = resolvedExternal || deep.resolvedUrl.slice(0, 600);
    }
    if (deep.exactCoords) {
      // Distinguish exact pin vs viewport if deep.resolvedUrl itself had !3d!4d
      const deepCheck = extractCoordsFromTextOrUrl(deep.resolvedUrl);
      const exactSrc = deepCheck.source && deepCheck.source !== "viewport_at" ? deepCheck.source : "resolved_url";
      if (!searchName && deep.placeName) searchName = deep.placeName;
      return buildMapResult(deep.exactCoords[0], deep.exactCoords[1], searchName || text.slice(0, 80), text.slice(0, 600), resolvedExternal, exactSrc);
    }
    if (!searchName && deep.placeName) searchName = deep.placeName;
    if (!fallbackViewportCoords) {
      const deepFallback = extractCoordsFromTextOrUrl(deep.resolvedUrl);
      if (deepFallback.coords) fallbackViewportCoords = deepFallback.coords;
    }
  }

  // Real address geocoder (when address or place name is available and no exact pin was found)
  if (searchName && !COORD_PAIR_RE.test(searchName)) {
    const geo = await geocodeAddress(searchName);
    if (geo && geo.coords) {
      return buildMapResult(geo.coords[0], geo.coords[1], searchName.slice(0, 80), text.slice(0, 600), resolvedExternal, geo.source);
    }
  }

  if (fallbackViewportCoords) {
    return buildMapResult(fallbackViewportCoords[0], fallbackViewportCoords[1], searchName || text.slice(0, 80), text.slice(0, 600), resolvedExternal, "viewport_at");
  }

  // City preset fallback only if offline geocoders couldn't match
  const qLow = (searchName || text).toLowerCase();
  for (const [key, coords] of Object.entries(CITY_PRESETS)) {
    if (qLow.includes(key)) {
      return buildMapResult(coords[0], coords[1], searchName || text.slice(0, 80), text.slice(0, 600), resolvedExternal, "city_preset");
    }
  }

  return buildMapResult(41.0082, 28.9784, searchName || text.slice(0, 80), text.slice(0, 600), resolvedExternal, "default_fallback");
}

export async function resolveMapLocations(rawLocations, fallbackTitle = "Mağaza Konumu") {
  const resolved = [];
  for (let i = 0; i < Math.min(rawLocations.length, 12); i++) {
    const item = rawLocations[i];
    if (!item || typeof item !== "object") continue;
    const rawQ = String(item.query || item.url || "").trim();
    if (!rawQ) continue;
    const locRes = await resolveMapLocation(rawQ, {
      pinned: Boolean(item.pinned),
      lat: item.lat,
      lng: item.lng,
      label: item.name,
    });
    resolved.push({
      name: String(item.name || locRes.label || `${fallbackTitle} #${i + 1}`).trim().slice(0, 80),
      query: rawQ.slice(0, 600),
      lat: locRes.lat,
      lng: locRes.lng,
      pinned: Boolean(item.pinned),
      color: validatePinColor(item.color, "#EF4444"),
      external_url: locRes.external_url,
      embed_url: locRes.embed_url,
    });
  }
  if (!resolved.length) throw new Error("En az 1 geçerli mağaza konumu eklemelisiniz.");
  return resolved;
}

export function parseMapEmbed(rawLocation) {
  const text = String(rawLocation || "").trim();
  if (!text) throw new Error("Konum, koordinat (enlem,boylam), Google Haritalar linki veya adres girin.");
  const lowered = text.toLowerCase();
  if (lowered.startsWith("javascript:") || lowered.startsWith("data:") || lowered.startsWith("vbscript:")) {
    throw new Error("Güvenlik nedeniyle bu harita adresi reddedildi.");
  }
  const ex = extractCoordsFromTextOrUrl(text);
  let lat = ex.coords ? ex.coords[0] : null;
  let lng = ex.coords ? ex.coords[1] : null;
  const queryVal = ex.coords ? `${ex.coords[0]},${ex.coords[1]}` : (ex.placeQuery || text);
  if (lat === null || lng === null) {
    const qLow = queryVal.toLowerCase();
    for (const [key, coords] of Object.entries(CITY_PRESETS)) {
      if (qLow.includes(key)) {
        [lat, lng] = coords;
        break;
      }
    }
    if (lat === null || lng === null) [lat, lng] = [41.0082, 28.9784];
  }
  const encoded = encodeURIComponent(queryVal);
  const safeExt = /^https?:\/\//i.test(text) ? text.slice(0, 600) : `https://www.google.com/maps/search/?api=1&query=${encoded}`;
  return {
    lat,
    lng,
    label: ex.placeQuery || text.slice(0, 80),
    query: text.slice(0, 600),
    embed_url: `https://maps.google.com/maps?q=${lat},${lng}&t=&z=16&ie=UTF8&iwloc=&output=embed`,
    external_url: safeExt,
  };
}

export function parseMapLocations(rawLocations, fallbackTitle = "Mağaza Konumu") {
  const resolved = [];
  for (let i = 0; i < Math.min(rawLocations.length, 12); i++) {
    const item = rawLocations[i];
    if (!item || typeof item !== "object") continue;
    const rawQ = String(item.query || item.url || "").trim();
    if (!rawQ) continue;
    const parsed = parseMapEmbed(rawQ);
    resolved.push({
      name: String(item.name || parsed.label || `${fallbackTitle} #${i + 1}`).trim().slice(0, 80),
      query: rawQ.slice(0, 600),
      lat: parsed.lat,
      lng: parsed.lng,
      color: validatePinColor(item.color, "#EF4444"),
      external_url: parsed.external_url,
      embed_url: parsed.embed_url,
    });
  }
  if (!resolved.length) throw new Error("En az 1 geçerli mağaza konumu eklemelisiniz.");
  return resolved;
}

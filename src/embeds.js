/**
 * Video (YouTube / Vimeo) & Map (Coordinates / Google Maps URL / Turkish City Presets)
 * parsers for Cloudflare Workers.
 */

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d{5,14}$/;
const COORD_PAIR_RE = /^\s*(-?\d{1,2}\.\d{3,10})\s*,\s*(-?\d{1,3}\.\d{3,10})\s*$/;
const MAPS_AT_COORD_RE = /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/;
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

const ALLOWED_SHORT_MAP_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "g.co"]);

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

export async function resolveShortMapUrl(shortUrl) {
  let current = String(shortUrl || "").trim();
  let parsed;
  try {
    parsed = new URL(current);
  } catch {
    return current;
  }
  const initHost = parsed.hostname.toLowerCase();
  if (!["http:", "https:"].includes(parsed.protocol) || !ALLOWED_SHORT_MAP_HOSTS.has(initHost) || !isPublicHostname(initHost)) {
    return current;
  }
  for (let hop = 0; hop < 4; hop++) {
    try {
      const resp = await fetch(current, {
        method: "HEAD",
        redirect: "manual",
        headers: { "User-Agent": "llinktr-map-resolver/1.0" },
      });
      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get("location");
        if (!loc) break;
        const nextUrl = new URL(loc, current);
        if (!["http:", "https:"].includes(nextUrl.protocol) || !isPublicHostname(nextUrl.hostname)) {
          return current;
        }
        current = nextUrl.toString();
        continue;
      }
      break;
    } catch {
      break;
    }
  }
  return current;
}

export function parseMapEmbed(rawLocation) {
  const text = String(rawLocation || "").trim();
  if (!text) throw new Error("Konum, koordinat (enlem,boylam), Google Haritalar linki veya adres girin.");
  const lowered = text.toLowerCase();
  if (lowered.startsWith("javascript:") || lowered.startsWith("data:") || lowered.startsWith("vbscript:")) {
    throw new Error("Güvenlik nedeniyle bu harita adresi reddedildi.");
  }

  let lat = null;
  let lng = null;
  let queryVal = text;
  let label = text;

  const coordM = text.match(COORD_PAIR_RE);
  if (coordM) {
    [lat, lng] = validateCoords(Number(coordM[1]), Number(coordM[2]));
    queryVal = `${lat},${lng}`;
    label = `${lat}, ${lng}`;
  } else if (/^https?:\/\//i.test(text)) {
    const atM = text.match(MAPS_AT_COORD_RE);
    if (atM) {
      [lat, lng] = validateCoords(Number(atM[1]), Number(atM[2]));
      queryVal = `${lat},${lng}`;
    } else {
      try {
        const u = new URL(text);
        const q = u.searchParams.get("q") || u.searchParams.get("query") || "";
        const qM = q.match(COORD_PAIR_RE);
        if (qM) {
          [lat, lng] = validateCoords(Number(qM[1]), Number(qM[2]));
          queryVal = `${lat},${lng}`;
        } else if (q) {
          queryVal = q;
        }
      } catch {}
    }
  }

  if (lat === null || lng === null) {
    const qLow = queryVal.toLowerCase();
    for (const [key, coords] of Object.entries(CITY_PRESETS)) {
      if (qLow.includes(key)) {
        [lat, lng] = coords;
        break;
      }
    }
    if (lat === null || lng === null) {
      [lat, lng] = [41.0082, 28.9784];
    }
  }

  const encoded = encodeURIComponent(queryVal);
  return {
    lat,
    lng,
    label,
    query: queryVal,
    embed_url: `https://maps.google.com/maps?q=${encoded}&t=&z=15&ie=UTF8&iwloc=&output=embed`,
    external_url: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
  };
}

export function parseMapLocations(rawLocations, fallbackTitle = "Mağaza Konumu") {
  const resolved = [];
  for (let i = 0; i < Math.min(rawLocations.length, 12); i++) {
    const item = rawLocations[i];
    if (!item || typeof item !== "object") continue;
    const rawQ = String(item.query || item.url || "").trim();
    if (!rawQ) continue;
    let parsed;
    if (item.lat != null && item.lng != null && item.external_url && item.embed_url) {
      try {
        const [latV, lngV] = validateCoords(Number(item.lat), Number(item.lng));
        parsed = {
          lat: latV,
          lng: lngV,
          label: item.name || rawQ,
          external_url: String(item.external_url),
          embed_url: String(item.embed_url),
        };
      } catch {
        parsed = parseMapEmbed(rawQ);
      }
    } else {
      parsed = parseMapEmbed(rawQ);
    }
    resolved.push({
      name: String(item.name || parsed.label || `${fallbackTitle} #${i + 1}`).trim().slice(0, 80),
      query: rawQ.slice(0, 160),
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

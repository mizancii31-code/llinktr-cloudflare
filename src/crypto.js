/**
 * Pure Web Crypto security, HMAC session cookies, PBKDF2-SHA512 hashing,
 * and strict input/URL/CSS sanitization for Cloudflare Workers.
 */

const te = new TextEncoder();
const td = new TextDecoder();

export const SESSION_COOKIE_NAME = "llinktr_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export const RESERVED_SLUGS = new Set([
  "api", "static", "admin", "admin31", "panel", "builder", "giris", "kayit", "cikis",
  "blog", "yardim", "iletisim", "hakkimizda", "kvkk", "gizlilik", "kosullar",
  "kisaltici", "qr", "r", "s", "robots.txt", "sitemap.xml", "health", "media",
]);

function toHex(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

function fromHex(hex) {
  const clean = String(hex || "").trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function toB64Url(bytes) {
  const arr = bytes instanceof Uint8Array
    ? bytes
    : bytes instanceof ArrayBuffer
      ? new Uint8Array(bytes)
      : te.encode(String(bytes));
  let bin = "";
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromB64Url(str) {
  let b64 = String(str).replace(/-/g, "+").replace(/_/g, "/");
  const pad = (4 - (b64.length % 4)) % 4;
  if (pad) b64 += "=".repeat(pad);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function timingSafeEqual(aBytes, bBytes) {
  if (!aBytes || !bBytes || aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) diff |= aBytes[i] ^ bBytes[i];
  return diff === 0;
}

export function randomHex(byteLen = 16) {
  const b = new Uint8Array(byteLen);
  crypto.getRandomValues(b);
  return toHex(b);
}

export async function hashPassword(password) {
  if (typeof password !== "string" || password.length < 6) {
    throw new Error("Parola en az 6 karakter olmalıdır.");
  }
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const key = await crypto.subtle.importKey("raw", te.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-512" },
    key,
    512
  );
  return { hash: toHex(bits), salt: toHex(saltBytes) };
}

export async function verifyPassword(password, expectedHashHex, saltHex) {
  if (!password || !expectedHashHex || !saltHex) return false;
  try {
    const saltBytes = fromHex(saltHex);
    const key = await crypto.subtle.importKey("raw", te.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-512" },
      key,
      512
    );
    return timingSafeEqual(new Uint8Array(bits), fromHex(expectedHashHex));
  } catch {
    return false;
  }
}

async function importHmacKey(secret) {
  const raw = te.encode(String(secret || "llinktr-cf-default-secret-change-in-production-32b"));
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createSessionToken(userId, role, secret) {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    uid: Number(userId),
    role: String(role || "user"),
    csrf: randomHex(20),
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const body = toB64Url(JSON.stringify(payload));
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, te.encode(body));
  return { token: `${body}.${toB64Url(sig)}`, session: payload };
}

export async function verifySessionToken(token, secret) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  try {
    const key = await importHmacKey(secret);
    const ok = await crypto.subtle.verify("HMAC", key, fromB64Url(parts[1]), te.encode(parts[0]));
    if (!ok) return null;
    const payload = JSON.parse(td.decode(fromB64Url(parts[0])));
    if (!payload || !payload.uid || Number(payload.exp) < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(request) {
  const raw = request.headers.get("cookie") || "";
  const out = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export function makeSessionCookieHeader(token, request, clear = false) {
  const url = new URL(request.url);
  const isHttps = url.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  const secureFlag = isHttps ? "; Secure" : "";
  if (clear) {
    return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`;
  }
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secureFlag}`;
}

export async function clientIpHash(request, secret) {
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "127.0.0.1";
  const ua = (request.headers.get("user-agent") || "").slice(0, 60);
  const dig = await crypto.subtle.digest("SHA-256", te.encode(`${ip}|${ua}|${secret || "llinktr"}`));
  return toHex(dig).slice(0, 24);
}

export function verifySameOrigin(request) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  if (origin) {
    try {
      return new URL(origin).host === url.host;
    } catch {
      return false;
    }
  }
  if (referer) {
    try {
      return new URL(referer).host === url.host;
    } catch {
      return false;
    }
  }
  return true;
}

export function normalizeSlug(raw) {
  const clean = String(raw || "").trim().toLowerCase().replace(/^@+/, "");
  if (!/^[a-z0-9](?:[a-z0-9_-]{1,38}[a-z0-9])?$/.test(clean)) {
    throw new Error("Sayfa adresi 3-40 karakter olmalı ve yalnızca küçük harf, rakam, '-' veya '_' içermelidir.");
  }
  if (RESERVED_SLUGS.has(clean)) {
    throw new Error(`'${clean}' sistem tarafından ayrılmış bir adrestir.`);
  }
  return clean;
}

export function normalizeUsername(raw) {
  const clean = String(raw || "").trim().toLowerCase().replace(/^@+/, "");
  if (!/^[a-z0-9_]{3,28}$/.test(clean)) {
    throw new Error("Kullanıcı adı 3-28 karakter olmalı ve yalnızca harf, rakam, '_' içermelidir.");
  }
  return clean;
}

export function normalizeEmail(raw) {
  const clean = String(raw || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) || clean.length > 120) {
    throw new Error("Geçerli bir e-posta adresi girin.");
  }
  return clean;
}

export function normalizeShortCode(raw) {
  const clean = String(raw || "").trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,24}$/.test(clean)) {
    throw new Error("Kısa kod 3-24 karakter (harf, rakam, '-', '_') olmalıdır.");
  }
  return clean;
}

export function validateSafeUrl(raw, { allowEmpty = false } = {}) {
  const val = String(raw || "").trim();
  if (!val) {
    if (allowEmpty) return "";
    throw new Error("Bağlantı adresi boş olamaz.");
  }
  const low = val.toLowerCase().replace(/\s+/g, "");
  if (low.startsWith("javascript:") || low.startsWith("data:") || low.startsWith("vbscript:") || low.startsWith("file:")) {
    throw new Error("Güvenlik nedeniyle bu URL şemasına izin verilmiyor.");
  }
  if (val.startsWith("/")) return val;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(val)) {
    return val;
  }
  return `https://${val}`;
}

export function validateAssetOrImageUrl(raw, { allowEmpty = true } = {}) {
  const val = String(raw || "").trim();
  if (!val) {
    if (allowEmpty) return "";
    throw new Error("Görsel adresi boş olamaz.");
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(val)) {
    if (val.length > 920000) {
      throw new Error("Yüklenen görsel boyutu çok büyük (maks. 650 KB sıkıştırılmış).");
    }
    return val;
  }
  if (val.startsWith("/static/") || val.startsWith("/media/")) return val;
  if (/^https?:\/\//i.test(val)) return val;
  throw new Error("Yalnızca /static/, /media/, https:// URL veya sıkıştırılmış görsel yüklemeleri kabul edilir.");
}

export function validateHexColor(raw, { allowEmpty = true } = {}) {
  const val = String(raw || "").trim();
  if (!val) {
    if (allowEmpty) return "";
    throw new Error("Renk kodu boş olamaz.");
  }
  if (/^#[0-9a-fA-F]{6}$/.test(val)) return val.toUpperCase();
  throw new Error("Geçerli bir 6 haneli HEX renk kodu girin (ör. #D6FF00).");
}

export function sanitizeCustomCss(raw) {
  let css = String(raw || "").slice(0, 2500);
  css = css.replace(/<\/?\s*style[^>]*>/gi, "");
  css = css.replace(/<\/?\s*script[^>]*>/gi, "");
  css = css.replace(/@import[^;\n]+;?/gi, "");
  css = css.replace(/expression\s*\([^)]*\)/gi, "");
  css = css.replace(/javascript\s*:/gi, "");
  css = css.replace(/url\s*\(\s*['"]?\s*javascript:[^)]*\)/gi, "");
  return css.trim();
}

export function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function utcNowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}
